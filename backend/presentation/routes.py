from backend.database.database import Clue, Interaction, get_db, Room, Puzzle, Task, User, Background, Hotspot, PreviewSession, AnonymousGameSession
from fastapi import APIRouter, Depends, HTTPException, Body, status, UploadFile, File, Form, Path
from sqlalchemy.orm import Session, joinedload
from backend.application.service import HealthcheckResponse, RoomService, TaskResponse, TaskCreate, TaskService, UserRoomService, UserService, get_current_user_id, get_room_service, get_user_room_service, get_user_service, get_current_user, validate_puzzle_type, get_game_template_service
from backend.application.achievement_service import AchievementService, get_achievement_service
from pydantic import BaseModel, EmailStr
from backend.application.schemas import ClueCreate, ClueOut, ClueUpdate, HotspotUpdate, InteractionCreate, InteractionOut, InteractionUpdate, RoomCodeJoin, ShareCodeResponse, UserCreate, UserResponse, UserLogin, UserOutput, UserUpdate, PasswordChange, UserAchievementsOut, GameResultOut
from backend.application.schemas import RoomCreate, RoomResponse, RoomUpdate
from backend.application.schemas import HotspotBase, HotspotCreate, HotspotOut
from backend.application.schemas import PuzzleCreate, PuzzleOut, PuzzleUpdate, OptionCreate
from backend.application.schemas import GameTemplateCreate, GameTemplateOut
from backend.application.schemas import ParticipationProgressUpdate, RoomSummaryOut
import os
import shutil
import uuid
from backend.application.schemas import PasswordResetConfirm, PasswordResetRequest
from backend.database.database import Room, Puzzle, RoomParticipation
from typing import Optional, List, Dict
from backend.application.service import send_password_reset_email, verify_reset_token
from datetime import datetime
from backend.application.service import GameTemplateService
from backend.persistence.repository import RoomParticipationRepository


router = APIRouter()

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str

class RoomCreate(BaseModel):
    name: str
    description: Optional[str] = None
    time_limit: int 
    category: str
    level: str
    is_active: Optional[bool] = True
    expected_participants: Optional[int] = 25
    backgrounds: Optional[List[str]] = []
    background_names: Optional[dict] = {}
    hotspots_by_bg: Optional[dict] = {}


class RoomUpdate(BaseModel):
    name: Optional[str]
    description: Optional[str]
    time_limit: int 
    category: Optional[str]
    level: Optional[str]
    is_active: Optional[bool]

# API endpoint for user registration
@router.post("/register")
def register_user(
    user: UserCreate = Body(...), #forces to receive a JSON object
    db: Session = Depends(get_db),
    service: UserService = Depends(get_user_service)
):
    try:
        result = service.register_user(db, user)
        return {"access_token": result["access_token"], "token_type": "bearer", "user": result["user"]}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/protected")
def get_protected_route(current_user: str = Depends(get_current_user)):
    return {"message": f"Hello {current_user}"}

# API endpoint for user login
@router.post("/login")
def login_user(
    user: UserLogin = Body(...),
    db: Session = Depends(get_db),
    service: UserService = Depends(get_user_service)
):
    result = service.authenticate_user(db, user.email, user.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {
        "access_token": result["access_token"],
        "token_type": "bearer",
        "user": {
            "id": result["user"].id,
            "email": result["user"].email,
            "name": result["user"].name
        }
    }

# API endpoint for health check, no functionality, just to check if the server is running
@router.get("/healthcheck", response_model=HealthcheckResponse)
def healthcheck():
    return {"status": "ok"}

# Also no functionality, just to check if the server is running
@router.post("/tasks", response_model=TaskResponse)
def create_task(task: TaskCreate, db: Session = Depends(get_db)):
    service = TaskService(db)
    service.create_task(task)

# API endpoint to get user profile
@router.get("/users/profile", response_model=UserOutput)
def get_user_profile(
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
    service: UserService = Depends(get_user_service)
):
    return service.get_profile(db, current_user)

# API endpoint to update user profile
@router.put("/users/profile", response_model=UserOutput)
def update_user_profile(
    profile_data: UserUpdate = Body(...),
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
    service: UserService = Depends(get_user_service)
):
    return service.update_profile(db, current_user, profile_data)

# API endpoint to change user password
@router.put("/users/change-password")
def change_password(
    password_data: PasswordChange = Body(...),
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
    service: UserService = Depends(get_user_service)
):
    return service.change_password(db, current_user, password_data)

@router.post("/room", response_model=RoomResponse)
def create_room(
    room: RoomCreate = Body(...),
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id),
    service: RoomService = Depends(get_room_service)
):
    print("🔥 Received RoomCreate payload:", room.model_dump(), flush=True)
    try:
        # Create the basic room first
        new_room = service.create_room(
            name=room.name,
            description=room.description,
            time_limit=room.time_limit, 
            category=room.category,
            level=room.level,
            creator_id=current_user_id,
            is_active=room.is_active,
            expected_participants=room.expected_participants
        )
        
        # Process backgrounds and hotspots if provided
        if room.backgrounds and len(room.backgrounds) > 0:
            # First pass: Create all backgrounds and store mapping
            background_id_mapping = {}  # scene_index -> background_id
            created_backgrounds = []
            
            for index, bg_url in enumerate(room.backgrounds):
                # Convert server URL back to file path for storage
                if bg_url.startswith('http://localhost:8000/uploads/backgrounds/'):
                    # Extract filename from server URL and create full file path
                    filename = bg_url.split('/')[-1]
                    image_path = f"backend/uploads/backgrounds/{filename}"
                else:
                    # Legacy blob URL or other format - store as-is for backward compatibility
                    image_path = bg_url
                
                # Create background record
                background = Background(
                    room_id=new_room.id,
                    image_path=image_path,
                    scene_name=room.background_names.get(str(index), f"Scene {index + 1}")
                )
                db.add(background)
                db.flush()  # Get the background ID
                
                # Store mapping from scene index to background ID
                background_id_mapping[str(index)] = background.id
                created_backgrounds.append((index, background))
            
            # Second pass: Create hotspots with correct target_room_id mapping
            for index, background in created_backgrounds:
                hotspots = room.hotspots_by_bg.get(str(index), [])
                for hotspot_data in hotspots:
                    # Convert targetScene index to actual background_id
                    target_room_id = None
                    if hotspot_data.get('targetScene'):
                        target_scene_index = hotspot_data.get('targetScene')
                        if target_scene_index in background_id_mapping:
                            target_room_id = background_id_mapping[target_scene_index]
                    
                    # Debug logging for escape hotspots
                    if hotspot_data.get('type') == 'escape':
                        print(f"  - Raw data: {hotspot_data}")
                        print(f"  - Required puzzles: {hotspot_data.get('requiredPuzzles')}")
                        print(f"  - Escape message: {hotspot_data.get('escapeMessage')}")
                    
                    hotspot = Hotspot(
                        background_id=background.id,
                        x=hotspot_data.get('x', 0),
                        y=hotspot_data.get('y', 0),
                        width=hotspot_data.get('width', 10),
                        height=hotspot_data.get('height', 10),
                        target_room_id=target_room_id,
                        type=hotspot_data.get('type', 'interactive'),
                        tooltip=hotspot_data.get('tooltip'),
                        puzzle_id=hotspot_data.get('puzzle_id'),
                        clue_id=hotspot_data.get('clue_id'),
                        interaction_id=hotspot_data.get('interaction_id'),
                        required_puzzles=hotspot_data.get('requiredPuzzles') if hotspot_data.get('type') == 'escape' else None,
                        escape_message=hotspot_data.get('escapeMessage') if hotspot_data.get('type') == 'escape' else None
                    )
                    db.add(hotspot)
            
            db.commit()
        
        return new_room
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        # Log the actual error for debugging
        import traceback
        print(f"Error creating room: {str(e)}")
        print("Traceback:")
        traceback.print_exc()
        
        # Return the actual error message for debugging
        raise HTTPException(status_code=500, detail=f"Failed to create room: {str(e)}")

# Still need debug and modify
@router.get("/rooms", response_model=List[RoomResponse])
def list_rooms(db: Session = Depends(get_db)):
    return db.query(Room).all()



@router.put("/room/{room_id}", response_model=RoomResponse)
def update_room(
    room_id: int,
    room_data: RoomCreate = Body(...),  # Use RoomCreate instead of RoomUpdate to handle backgrounds and hotspots
    db: Session = Depends(get_db)
):
    print(f"🔥 Updating room {room_id} with payload:", room_data.model_dump(), flush=True)
    
    # Check if room exists
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(404, "Room not found")

    try:
        # Update basic room fields
        room.name = room_data.name
        room.description = room_data.description or ""
        room.is_active = room_data.is_active
        room.category = room_data.category
        room.level = room_data.level
        room.time_limit = room_data.time_limit
        room.expected_participants = room_data.expected_participants

        # Handle backgrounds and hotspots updates if provided
        if room_data.backgrounds and len(room_data.backgrounds) > 0:
            print(f"🔧 Updating backgrounds for room {room_id}: {room_data.backgrounds}", flush=True)
            
            # Remove existing backgrounds, hotspots, puzzles, clues, and interactions
            existing_backgrounds = db.query(Background).filter(Background.room_id == room_id).all()
            for bg in existing_backgrounds:
                # Remove hotspots associated with this background
                db.query(Hotspot).filter(Hotspot.background_id == bg.id).delete()
                db.delete(bg)
            
            # Remove existing puzzles, clues, and interactions for this room
            db.query(Puzzle).filter(Puzzle.room_id == room_id).delete()
            db.query(Clue).filter(Clue.room_id == room_id).delete()
            db.query(Interaction).filter(Interaction.room_id == room_id).delete()
            
            # Create new backgrounds and store mapping
            background_id_mapping = {}  # scene_index -> background_id
            created_backgrounds = []
            
            for index, bg_url in enumerate(room_data.backgrounds):
                # Convert server URL back to file path for storage
                if bg_url.startswith('http://localhost:8000/uploads/backgrounds/'):
                    filename = bg_url.split('/')[-1]
                    image_path = f"backend/uploads/backgrounds/{filename}"
                else:
                    image_path = bg_url
                
                # Create background record
                background = Background(
                    room_id=room_id,
                    image_path=image_path,
                    scene_name=room_data.background_names.get(str(index), f"Scene {index + 1}")
                )
                db.add(background)
                db.flush()  # Get the background ID
                
                # Store mapping from scene index to background ID
                background_id_mapping[str(index)] = background.id
                created_backgrounds.append((index, background))
            
            # Create hotspots with correct target_room_id mapping
            for index, background in created_backgrounds:
                hotspots = room_data.hotspots_by_bg.get(str(index), [])
                for hotspot_data in hotspots:
                    # Convert targetScene index to actual background_id
                    target_room_id = None
                    if hotspot_data.get('targetScene'):
                        target_scene_index = hotspot_data.get('targetScene')
                        if target_scene_index in background_id_mapping:
                            target_room_id = background_id_mapping[target_scene_index]
                    
                    hotspot = Hotspot(
                        background_id=background.id,
                        x=hotspot_data.get('x', 0),
                        y=hotspot_data.get('y', 0),
                        width=hotspot_data.get('width', 10),
                        height=hotspot_data.get('height', 10),
                        target_room_id=target_room_id,
                        type=hotspot_data.get('type', 'interactive'),
                        tooltip=hotspot_data.get('tooltip'),
                        puzzle_id=hotspot_data.get('puzzle_id'),
                        clue_id=hotspot_data.get('clue_id'),
                        interaction_id=hotspot_data.get('interaction_id'),
                        required_puzzles=hotspot_data.get('requiredPuzzles') if hotspot_data.get('type') == 'escape' else None,
                        escape_message=hotspot_data.get('escapeMessage') if hotspot_data.get('type') == 'escape' else None
                    )
                    db.add(hotspot)
        
        db.commit()
        db.refresh(room)
        print(f"✅ Successfully updated room {room_id}", flush=True)
        return room
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error updating room {room_id}: {str(e)}", flush=True)
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to update room: {str(e)}")

@router.delete("/room/{room_id}", status_code=status.HTTP_200_OK)
def delete_room(
    room_id: int,
    db: Session = Depends(get_db),
):
    room = db.query(Room).filter(Room.id == room_id).first()

    if room is None:
        raise HTTPException(404, "Room is not found")

    db.delete(room)
    db.commit()
    return {"detail": "Room is deleted successfully"}

@router.post("/rooms/{room_id}/share-code", response_model=ShareCodeResponse)
def generate_share_code(
    room_id: int,
    current_user_id: int = Depends(get_current_user_id),
    service: RoomService = Depends(get_room_service)
):
    return service.generate_share_code(room_id, current_user_id)

@router.get("/rooms/{room_id}/share-code", response_model=ShareCodeResponse)
def get_share_code(
    room_id: int,
    current_user_id: int = Depends(get_current_user_id),
    service: RoomService = Depends(get_room_service)
):
    return service.get_share_code(room_id, current_user_id)

@router.get("/rooms/validate/{room_code}")
def validate_room_code(
    room_code: str,
    service: RoomService = Depends(get_room_service)
):
    try:
        # Use the real service layer validation
        validation_result = service.validate_room_code(room_code)
        
        # Convert to dictionary format expected by frontend
        response = {
            "valid": validation_result["valid"],
            "message": validation_result["message"],
            "room": None
        }
        
        if validation_result["room"] and validation_result["valid"]:
            room = validation_result["room"]
            response["room"] = {
                "id": room.id,
                "name": room.name,
                "description": room.description,
                "category": room.category,
                "level": room.level,
                "is_active": room.is_active,
                "room_code": room.room_code,
                "creator_id": room.creator_id,
                "created_at": room.created_at.isoformat() if room.created_at else None,
                "creator": {
                    "id": room.creator.id,
                    "email": room.creator.email
                } if room.creator else None
            }
        
        return response
        
    except Exception as e:
        return {
            "valid": False,
            "message": f"Error: {str(e)}",
            "room": None
        }

@router.post("/rooms/join")
def join_room_with_code(
    join_data: RoomCodeJoin = Body(...),
    current_user_id: int = Depends(get_current_user_id),
    service: UserRoomService = Depends(get_user_room_service)
):
    result = service.join_room_by_code(current_user_id, join_data.room_code)
    
    return {
        "message": result["message"],
        "room": {
            "id": result["room"].id,
            "name": result["room"].name,
            "description": result["room"].description,
            "category": result["room"].category,
            "level": result["room"].level,
            "room_code": result["room"].room_code
        },
        "participation": {
            "id": result["participation"].id,
            "joined_at": result["participation"].joined_at,
            "is_active": result["participation"].is_active
        }
    }

@router.post("/rooms/{room_id}/anonymous-session")
def create_anonymous_game_session(
    room_id: int,
    session_data: dict = Body(...),
    db: Session = Depends(get_db)
):
    """Create an anonymous game session for students without authentication"""
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    
    # Create a unique session identifier
    session_id = str(uuid.uuid4())
    
    # Create database record for the anonymous session
    anonymous_session = AnonymousGameSession(
        session_id=session_id,
        room_id=room_id,
        student_name=session_data.get("student_name"),
        started_at=datetime.utcnow()  # Mark game as started now
    )
    
    db.add(anonymous_session)
    db.commit()
    db.refresh(anonymous_session)
    
    return {
        "session_id": session_id,
        "room_id": room_id,
        "room_name": room.name,
        "created_at": anonymous_session.created_at.isoformat(),
    }

@router.get("/anonymous-sessions/{session_id}/results")
def get_anonymous_game_results(
    session_id: str,
    db: Session = Depends(get_db)
):
    """Get game results for an anonymous session"""
    # Find the anonymous session
    session = db.query(AnonymousGameSession).filter(
        AnonymousGameSession.session_id == session_id
    ).first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Anonymous session not found")
    
    # Get room and required puzzle info (same logic as repository.py)
    room = db.query(Room).filter(Room.id == session.room_id).first()
    puzzle_count = db.query(Puzzle).filter(Puzzle.room_id == session.room_id).count()
    
    # Find escape hotspot and get required_puzzles value
    escape_hotspot = (
        db.query(Hotspot)
        .join(Background, Hotspot.background_id == Background.id)
        .filter(Background.room_id == session.room_id, Hotspot.type == "escape")
        .first()
    )
    
    # Use required_puzzles if set, otherwise fall back to total puzzle count
    total_puzzles = (
        escape_hotspot.required_puzzles
        if escape_hotspot and escape_hotspot.required_puzzles
        else puzzle_count
    )
    
    # If game is not finished yet, return current progress (which might be 0)
    if not session.is_finished:
        return {
            "session_id": session_id,
            "completion_time": 0,
            "puzzles_solved": session.puzzles_solved,
            "total_puzzles": total_puzzles,
            "success_rate": 0,
            "total_attempts": session.total_attempts,
            "score": 0,
            "achievements_earned": []
        }
    
    # Return actual game data
    return {
        "session_id": session_id,
        "completion_time": session.completion_time_seconds or 0,
        "puzzles_solved": session.puzzles_solved,
        "total_puzzles": total_puzzles,
        "success_rate": round(session.success_rate, 1),
        "total_attempts": session.total_attempts,
        "score": 1500,  # Could calculate based on performance
        "achievements_earned": [
            {
                "id": "first_escape",
                "title": "First Escape",
                "description": "Complete your first escape room",
                "icon": "Trophy",
                "earned": session.is_finished,
                "rarity": "common",
                "points": 100
            }
        ] if session.is_finished else []
    }

@router.put("/anonymous-sessions/{session_id}/progress")
def update_anonymous_game_progress(
    session_id: str,
    progress_data: dict = Body(...),
    db: Session = Depends(get_db)
):
    """Update progress for an anonymous game session"""
    # Find the anonymous session
    session = db.query(AnonymousGameSession).filter(
        AnonymousGameSession.session_id == session_id
    ).first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Anonymous session not found")
    
    # Update progress data
    old_puzzles_solved = session.puzzles_solved
    old_total_attempts = session.total_attempts
    
    session.puzzles_solved = progress_data.get("puzzles_solved", session.puzzles_solved)
    session.total_attempts = progress_data.get("total_attempts", session.total_attempts)
    
    
    # If the game is finished, calculate completion data
    if progress_data.get("is_finished"):
        session.completed_at = datetime.utcnow()
        session.is_finished = True
        
        # Calculate completion time if provided
        if progress_data.get("completion_time_seconds"):
            session.completion_time_seconds = progress_data["completion_time_seconds"]
        elif session.started_at:
            # Calculate from start time if not provided
            duration = (session.completed_at - session.started_at).total_seconds()
            session.completion_time_seconds = int(duration)
        
        # Calculate success rate = puzzles solved / total attempts * 100
        if session.total_attempts > 0:
            calculated_rate = (session.puzzles_solved / session.total_attempts) * 100
            session.success_rate = calculated_rate
        else:
            session.success_rate = 0
    
    db.commit()
    db.refresh(session)
    
    return {
        "message": "Progress updated successfully",
        "session_id": session_id,
        "puzzles_solved": session.puzzles_solved,
        "total_attempts": session.total_attempts,
        "is_finished": session.is_finished,
        "completion_time_seconds": session.completion_time_seconds
    }

# API endpoint to get a summary of a room's stats
@router.get("/rooms/{room_id}/summary", response_model=RoomSummaryOut)
def get_room_summary(
    room_id: int,
    db: Session = Depends(get_db),
):
    try:
        room = db.query(Room).filter_by(id=room_id).first()

        if not room:
            raise HTTPException(status_code=404, detail="Room not found")

        # Get authenticated user participations (excluding room creator)
        participations = db.query(RoomParticipation).filter(
            RoomParticipation.room_id == room_id,
            RoomParticipation.completed_at != None,
            RoomParticipation.user_id != room.creator_id
        ).all()

        # Only count authenticated users for summary statistics
        # Anonymous users are for testing/casual play and shouldn't affect educator statistics
        completed_count = len(participations)
        

        # Calculate success rates (only authenticated users)
        total_success_rate = sum(p.success_rate * 100 if p.success_rate <= 1 else p.success_rate for p in participations)

        # Calculate time spent (only authenticated users)
        # Use stored completion_time_seconds for accurate game time, fallback to timestamp calculation
        total_time_spent = 0
        for p in participations:
            if p.completion_time_seconds is not None:
                # Use accurate completion time from frontend
                total_time_spent += p.completion_time_seconds
            elif p.joined_at and p.completed_at:
                # Fallback to timestamp calculation
                start_time = p.game_started_at or p.joined_at
                total_time_spent += (p.completed_at - start_time).total_seconds()

        avg_success_rate = total_success_rate / completed_count if completed_count > 0 else 0.0
        avg_time_spent = total_time_spent / completed_count if completed_count > 0 else None

        completion_pct = None
        if room.expected_participants and room.expected_participants > 0:
            completion_pct = round((completed_count / room.expected_participants) * 100, 2)

        return RoomSummaryOut(
            room_id=room.id,
            completed_users=completed_count,
            average_success_rate=round(avg_success_rate, 2),  # Already in percentage format
            expected_participants=room.expected_participants,
            completion_percentage=completion_pct,
            average_time_spent=round(avg_time_spent, 2) if avg_time_spent is not None else None
        )
    except Exception as e:
        print(f"❌ [SUMMARY ERROR] Room {room_id}: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

# API endpoint to update the stats of a student completed a room
@router.put("/room-participation/{room_id}/progress")
def update_progess(
    room_id: int,
    data: ParticipationProgressUpdate = Body(...),
    db: Session = Depends(get_db),
    user_email: str = Depends(get_current_user),
    service: UserRoomService = Depends(get_user_service)
):
    user = service.repo.get_user_by_email(db, user_email)
    repo = RoomParticipationRepository(db)
    updated = repo.update_participation_progress(
        user_id=user.id,
        room_id=room_id,
        attempts=data.attempts,
        puzzles_solved=data.puzzles_solved,
        is_finished=data.is_finished,
        completion_time_seconds=data.completion_time_seconds
    )
    
    # Direct Speed Runner achievement check when game is finished
    if data.is_finished and data.completion_time_seconds is not None:
        from backend.application.achievement_service import get_achievement_service
        achievement_service = get_achievement_service(db)
        
        # Check and award Speed Runner achievement
        if data.completion_time_seconds < 300:  # Less than 5 minutes
            achievement_service.award_achievement(user, 'speed_runner')
    
    return {
        "message": "Progress updated successfully",
        "score": updated.score,
        "success_rate": updated.success_rate,
        "completed_at": updated.completed_at,
        "level": updated.user.level,
        "total_attempts": updated.total_attempts,
        "puzzles_solved": updated.puzzles_solved
    }

# ==========================================================
# BACKGROUND ROUTES
# ==========================================================

UPLOAD_FOLDER = "backend/uploads/backgrounds"
PUZZLE_UPLOAD_FOLDER = "backend/uploads/puzzles"
CLUE_UPLOAD_FOLDER = "backend/uploads/clues"
INTERACTION_UPLOAD_FOLDER = "backend/uploads/interactions"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(PUZZLE_UPLOAD_FOLDER, exist_ok=True)
os.makedirs(CLUE_UPLOAD_FOLDER, exist_ok=True)
os.makedirs(INTERACTION_UPLOAD_FOLDER, exist_ok=True)

@router.post("/upload/background")
def upload_background_temp(
    file: UploadFile = File(...),
):
    """Upload background image and return URL - for game editor use before room creation"""
    
    # Generate unique filename
    file_extension = os.path.splitext(file.filename)[1] if file.filename else '.jpg'
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = os.path.join(UPLOAD_FOLDER, unique_filename)
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Return the URL that can be accessed via static files
    image_url = f"http://localhost:8000/uploads/backgrounds/{unique_filename}"
    return {"image_url": image_url, "file_path": file_path}

@router.post("/upload/puzzle-image")
def upload_puzzle_image(
    file: UploadFile = File(...),
):
    """Upload puzzle image and return URL - for game editor use before room creation"""
    
    # Generate unique filename
    file_extension = os.path.splitext(file.filename)[1] if file.filename else '.jpg'
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = os.path.join(PUZZLE_UPLOAD_FOLDER, unique_filename)
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Return the URL that can be accessed via static files
    image_url = f"http://localhost:8000/uploads/puzzles/{unique_filename}"
    return {"image_url": image_url, "file_path": file_path}

@router.post("/upload/clue-image")
def upload_clue_image(
    file: UploadFile = File(...),
):
    """Upload clue image and return URL - for game editor use before room creation"""
    
    # Generate unique filename
    file_extension = os.path.splitext(file.filename)[1] if file.filename else '.jpg'
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = os.path.join(CLUE_UPLOAD_FOLDER, unique_filename)
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Return the URL that can be accessed via static files
    image_url = f"http://localhost:8000/uploads/clues/{unique_filename}"
    return {"image_url": image_url, "file_path": file_path}

@router.post("/upload/interaction-image")
def upload_interaction_image(
    file: UploadFile = File(...),
):
    """Upload interaction image and return URL - for game editor use before room creation"""
    
    # Generate unique filename
    file_extension = os.path.splitext(file.filename)[1] if file.filename else '.jpg'
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = os.path.join(INTERACTION_UPLOAD_FOLDER, unique_filename)
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Return the URL that can be accessed via static files
    image_url = f"http://localhost:8000/uploads/interactions/{unique_filename}"
    return {"image_url": image_url, "file_path": file_path}

@router.post("/room/{room_id}/background")
def upload_background(
    room_id: int,
    scene_name: str = Form("Scene"),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")


    path = os.path.join(UPLOAD_FOLDER, file.filename)
    with open(path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    background = Background(room_id=room_id, scene_name=scene_name, image_path=path)
    db.add(background)
    db.commit()
    db.refresh(background)
    return {"detail": "Uploaded", "background_id": background.id, "image_path": background.image_path}

@router.delete("/backgrounds/{background_id}")
def delete_background(background_id: int = Path(..., gt=0), db: Session = Depends(get_db)):
    background = db.query(Background).filter(Background.id == background_id).first()
    if not background:
        raise HTTPException(status_code=404, detail=f"Background {background_id} not found")

    # Optionally delete the file from disk if it exists
    if os.path.exists(background.image_path):
        try:
            os.remove(background.image_path)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to delete image file: {e}")

    db.delete(background)
    db.commit()

    return {"detail": f"Background {background_id} deleted successfully"}

# ==========================================================
# HOTSPOT ROUTES
# ==========================================================

# class HotspotCreate(BaseModel):
#     background_id: int
#     x: float
#     y: float
#     width: float
#     height: float
#     target_room_id: Optional[int] = None

@router.post("/hotspots/batch")
def create_hotspots(hotspots: List[HotspotCreate], db: Session = Depends(get_db)):

     # Validate target_room_id if provided
    for h in hotspots:
        if h.target_room_id is not None:
            exists = db.query(Background).filter(Background.id == h.target_room_id).first()
            if not exists:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid target_room_id: {h.target_room_id}"
                )
    

    hotspot_objs = [Hotspot(**h.model_dump()) for h in hotspots]
    db.add_all(hotspot_objs)
    db.commit()
    return {"detail": "Batch created", "count": len(hotspot_objs)}

@router.put("/hotspots/{hotspot_id}", response_model=HotspotOut)
def update_hotspot(hotspot_id: int, hotspot_data: HotspotUpdate, db: Session = Depends(get_db)):
    hotspot = db.query(Hotspot).filter(Hotspot.id == hotspot_id).first()
    if not hotspot:
        raise HTTPException(status_code=404, detail="Hotspot not found")

    for key, value in hotspot_data.dict(exclude_unset=True).items():
        setattr(hotspot, key, value)

    db.commit()
    db.refresh(hotspot)
    return hotspot

@router.delete("/hotspots/{hotspot_id}")
def delete_hotspot(hotspot_id: int, db: Session = Depends(get_db)):
    hotspot = db.query(Hotspot).filter(Hotspot.id == hotspot_id).first()
    if not hotspot:
        raise HTTPException(status_code=404, detail="Hotspot not found")

    db.delete(hotspot)
    db.commit()
    return {"detail": f"Hotspot {hotspot_id} deleted"}

@router.get("/background/{background_id}/hotspots")
def get_hotspots(background_id: int, db: Session = Depends(get_db)):
    background = db.query(Background).filter(Background.id == background_id).first()
    if not background:
        raise HTTPException(status_code=404, detail=f"Background {background_id} not found")
    # return db.query(Hotspot).filter(Hotspot.background_id == background_id).all()
    hotspots = db.query(Hotspot).filter(Hotspot.background_id == background_id).all()
    return [
        {
            "id": h.id,
            "x": h.x,
            "y": h.y,
            "width": h.width,
            "height": h.height,
            "type": h.type,
            "target_room_id": h.target_room_id,
        }
        for h in hotspots
    ]

@router.get("/room/{room_id}/navigation")
def get_room_navigation(room_id: int, db: Session = Depends(get_db)):
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail=f"Room {room_id} not found")

    backgrounds = db.query(Background).filter(Background.room_id == room_id).all()
    if not backgrounds:
        raise HTTPException(status_code=404, detail=f"No backgrounds found for room {room_id}")

    navigation = []
    for bg in backgrounds:
        hotspots = db.query(Hotspot).filter(Hotspot.background_id == bg.id).all()
        navigation.append({
            "scene": bg.scene_name,
            "background_id": bg.id,
            "hotspots": [
                {"x": h.x, "y": h.y, "width": h.width, "height": h.height, "target_room_id": h.target_room_id}
                for h in hotspots
            ]
        })
    return navigation

# Puzzle-hotspot relationship removed - puzzles are now handled via frontend data

@router.post("/puzzles", response_model=PuzzleOut)
def create_puzzle(
    puzzle: PuzzleCreate = Body(...),
    db: Session = Depends(get_db)
):
    options_with_ids = None
    if puzzle.options is not None:
        parsed_options = [
            opt if isinstance(opt, OptionCreate) else OptionCreate(**opt)
            for opt in puzzle.options
        ]
        options_with_ids = Puzzle.assign_options_id([opt.model_dump() for opt in parsed_options])

    puzzle.options = options_with_ids
    validate_puzzle_type(puzzle.type, puzzle.options, puzzle.answer)
    new_puzzle = Puzzle(**puzzle.model_dump())
    db.add(new_puzzle)
    db.commit()
    db.refresh(new_puzzle)
    return new_puzzle

@router.get("/puzzles/{puzzle_id}", response_model=PuzzleOut)
def get_puzzle(
    puzzle_id: int,
    db: Session = Depends(get_db)
):
    puzzle = db.query(Puzzle).filter(Puzzle.id == puzzle_id).first()
    if not puzzle:
        raise HTTPException(status_code=404, detail="Puzzle not found")
    return puzzle

@router.put("/puzzles/{puzzle_id}", response_model=PuzzleOut)
def update_puzzle(puzzle_id: int, update_data: PuzzleUpdate, db: Session = Depends(get_db)):
    puzzle = db.query(Puzzle).filter(Puzzle.id == puzzle_id).first()
    if not puzzle:
        raise HTTPException(status_code=404, detail="Puzzle not found")

    update_data = update_data.model_dump(exclude_unset=True)

    # If updating type or options, re-validate
    new_type = update_data.get("type", puzzle.type)
    new_options = update_data.get("options", puzzle.options)
    new_answer = update_data.get("answer", puzzle.answer)
    validate_puzzle_type(new_type, new_options, new_answer)

    for field, value in update_data.items():
        if field == "options" and value is not None:
            value = Puzzle.assign_options_id(value)
        setattr(puzzle, field, value)

    db.commit()
    db.refresh(puzzle)
    return puzzle

@router.delete("/puzzles/{puzzle_id}")
def delete_puzzle(puzzle_id: int, db: Session = Depends(get_db)):
    puzzle = db.query(Puzzle).filter(Puzzle.id == puzzle_id).first()
    if not puzzle:
        raise HTTPException(status_code=404, detail="Puzzle not found")

    db.delete(puzzle)
    db.commit()
    return {"detail": f"Puzzle {puzzle_id} deleted successfully"}

#Clue Routes
@router.post("/clues", response_model=ClueOut)
def create_clue(
    clue: ClueCreate = Body(...),
    db: Session = Depends(get_db)
):
    new_clue = Clue(**clue.model_dump())
    db.add(new_clue)
    db.commit()
    db.refresh(new_clue)
    return new_clue

@router.get("/clues/{clue_id}", response_model=ClueOut)
def get_clue(
    clue_id: int,
    db: Session = Depends(get_db)
):
    clue = db.query(Clue).filter(Clue.id == clue_id).first()
    if not clue:
        raise HTTPException(status_code=404, detail="Clue not found")
    return clue

@router.put("/clues/{clue_id}", response_model=ClueOut)
def update_clue(
    clue_id: int,
    update_data: ClueUpdate,
    db: Session = Depends(get_db)
):
    clue = db.query(Clue).filter(Clue.id == clue_id).first()
    if not clue:
        raise HTTPException(status_code=404, detail="Clue not found")
    
    update_data = update_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(clue, field, value)

    db.commit()
    db.refresh(clue)
    return clue        

@router.delete("/clues/{clue_id}")
def delete_clue(clue_id: int, db: Session = Depends(get_db)):
    clue = db.query(Clue).filter(Clue.id == clue_id).first()
    if not clue:
        raise HTTPException(status_code=404, detail="Clue not found")

    db.delete(clue)
    db.commit()
    return {"detail": f"Clue {clue_id} deleted successfully"}

#Interaction Routes
@router.post("/interactions", response_model=InteractionOut)
def create_interaction(
    interaction: InteractionCreate = Body(...),
    db: Session = Depends(get_db)
):
    new_interaction = Interaction(**interaction.model_dump())
    db.add(new_interaction)
    db.commit()
    db.refresh(new_interaction)
    return new_interaction

@router.get("/interactions/{interaction_id}", response_model=InteractionOut)
def get_interaction(
    interaction_id: int,
    db: Session = Depends(get_db)
):
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return interaction

@router.put("/interactions/{interaction_id}", response_model=InteractionOut)
def update_interaction(interaction_id: int, update_data: InteractionUpdate, db: Session = Depends(get_db)):
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")

    update_data = update_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(interaction, field, value)

    db.commit()
    db.refresh(interaction)
    return interaction

@router.delete("/interactions/{interaction_id}")
def delete_interaction(interaction_id: int, db: Session = Depends(get_db)):
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")

    db.delete(interaction)
    db.commit()
    return {"detail": f"Interaction {interaction_id} deleted successfully"}

@router.post("/game-templates", response_model=GameTemplateOut)
def create_game_template(
    data: GameTemplateCreate,
    db: Session = Depends(get_db),
    user_email: str = Depends(get_current_user),
    service: UserService = Depends(get_user_service)
):
    user = service.repo.get_user_by_email(db, user_email)
    game_template_service = GameTemplateService(service.repo)
    return game_template_service.save_game_template(data, user.id, db)

@router.get("/game-templates", response_model=List[GameTemplateOut])
def list_game_template(
    db: Session = Depends(get_db),
    user_email: str = Depends(get_current_user),
    service: UserService = Depends(get_user_service)
):
    user = service.repo.get_user_by_email(db, user_email)
    game_template_service = GameTemplateService(service.repo)
    return game_template_service.list_game_templates(user.id, db)

@router.get("/game-templates/{template_id}", response_model=GameTemplateOut)
def get_game_template(
    template_id: int,
    db: Session = Depends(get_db),
    user_email: str = Depends(get_current_user),
    service: UserService = Depends(get_user_service)
):
    user = service.repo.get_user_by_email(db, user_email)
    game_template_service = GameTemplateService(service.repo)
    return game_template_service.get_game_template_by_id(template_id, user.id, db)

@router.post("/game-templates/{template_id}/load", response_model=RoomResponse)
def load_template_as_room(
    template_id: int,
    db: Session = Depends(get_db),
    user_email: str = Depends(get_current_user),
    service: UserService = Depends(get_user_service)
):
    user = service.repo.get_user_by_email(db, user_email)
    game_template_service = GameTemplateService(service.repo)
    return game_template_service.load_template_into_room(template_id, user.id, db)

@router.delete("/game-templates/{template_id}", status_code=status.HTTP_200_OK)
def delete_game_template(
    template_id: int,
    db: Session = Depends(get_db),
    user_email: str = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service),
    template_service: GameTemplateService = Depends(get_game_template_service),
):
    user = user_service.repo.get_user_by_email(db, user_email)
    return template_service.delete_game_template(template_id, user.id, db)
    
# ==========================================================
# PREVIEW ROUTES
# ==========================================================
@router.post("/preview/{room_id}")
def create_preview_session(room_id: int, db: Session = Depends(get_db)):
    print("🔍 Looking for Room ID:", room_id)
    # check room exists
    room = db.query(Room).filter(Room.id == room_id).first()
    print("💡 Room query result:", room)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    preview = PreviewSession(room_id=room_id)
    db.add(preview)
    db.commit()
    db.refresh(preview)
    return {"preview_id": preview.id, "room_id": room_id}


@router.get("/preview/{preview_id}")
def get_preview_data(preview_id: int, db: Session = Depends(get_db)):
    preview = db.query(PreviewSession).filter(PreviewSession.id == preview_id).first()
    if not preview:
        raise HTTPException(status_code=404, detail="Preview session not found")

    # Fetch backgrounds and hotspots for the room
    backgrounds = db.query(Background).filter(Background.room_id == preview.room_id).all()

    scene_data = []
    for bg in backgrounds:
        preview = db.query(PreviewSession).filter(PreviewSession.id == preview_id).first()
    if not preview:
        raise HTTPException(status_code=404, detail=f"Preview session {preview_id} not found")

    room = db.query(Room).filter(Room.id == preview.room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail=f"Room for preview {preview_id} not found")

    backgrounds = db.query(Background).filter(Background.room_id == preview.room_id).all()
    if not backgrounds:
        raise HTTPException(status_code=404, detail="No backgrounds found for preview")

    scene_data = []
    for bg in backgrounds:
        hotspots = db.query(Hotspot).filter(Hotspot.background_id == bg.id).all()
        scene_data.append({
            "scene": bg.scene_name,
            "image_path": bg.image_path,
            "hotspots": [
                {
                    "id": h.id,
                    "x": h.x, 
                    "y": h.y, 
                    "width": h.width, 
                    "height": h.height, 
                    "target_room_id": h.target_room_id,
                    "type": h.type,
                    "tooltip": h.tooltip,
                    "puzzle_id": h.puzzle_id,
                    "clue_id": h.clue_id,
                    "interaction_id": h.interaction_id,
                    "required_puzzles": h.required_puzzles,
                    "escape_message": h.escape_message
                }
                for h in hotspots
            ]
        })

    puzzles = db.query(Puzzle).filter(Puzzle.room_id == preview.room_id).all()
    clues = db.query(Clue).filter(Clue.room_id == preview.room_id).all()
    interactions = db.query(Interaction).filter(Interaction.room_id == preview.room_id).all()

    return {
        "room_id": preview.room_id,
        "preview_id": preview.id,
        "scenes": scene_data,
        "puzzles": [p.to_dict() for p in puzzles],
        "clues": [c.to_dict() for c in clues],
        "interactions": [i.to_dict() for i in interactions]
    }

@router.get("/room/{room_id}/game-data")
def get_room_game_data(room_id: int, db: Session = Depends(get_db)):
    """Get complete game data for a room including backgrounds, hotspots, and puzzles"""
    
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail=f"Room {room_id} not found")
    
    if not room.is_active:
        raise HTTPException(status_code=403, detail="Room is not active")
    
    # Fetch backgrounds and hotspots
    backgrounds = db.query(Background).filter(Background.room_id == room_id).all()
    
    scenes = []
    total_hotspots = 0
    for bg in backgrounds:
        hotspots = db.query(Hotspot).filter(Hotspot.background_id == bg.id).all()
        total_hotspots += len(hotspots)
        
        scenes.append({
            "scene": bg.scene_name,
            "background_id": bg.id,
            "image_path": f"http://localhost:8000/uploads/{bg.image_path.replace('backend/uploads/', '')}",
            "hotspots": [
                {
                    "id": h.id,
                    "x": h.x, 
                    "y": h.y, 
                    "width": h.width, 
                    "height": h.height, 
                    "target_room_id": h.target_room_id,
                    "type": h.type,
                    "tooltip": h.tooltip,
                    "puzzle_id": h.puzzle_id,
                    "clue_id": h.clue_id,
                    "interaction_id": h.interaction_id,
                    "required_puzzles": h.required_puzzles,
                    "escape_message": h.escape_message
                }
                for h in hotspots
            ]
        })
    
    # Fetch puzzles and convert to dict format
    puzzles = db.query(Puzzle).filter(Puzzle.room_id == room_id).all()
    clues = db.query(Clue).filter(Clue.room_id == room_id).all()
    interactions = db.query(Interaction).filter(Interaction.room_id == room_id).all()

    result = {
        "room_id": room.id,
        "room_name": room.name,
        "room_code": room.room_code,
        "category": room.category,
        "level": room.level,
        "description": room.description,
        "time_limit": room.time_limit,
        "scenes": scenes,
        "puzzles": [p.to_dict() for p in puzzles],
        "clues": [c.to_dict() for c in clues],
        "interactions": [i.to_dict() for i in interactions]
    }
    
    return result

@router.post("/request-password-reset")
def request_password_reset(data: PasswordResetRequest, db: Session = Depends(get_db), service: UserService = Depends(get_user_service)):
    user = service.repo.get_user_by_email(db, data.email)
    if not user:
        raise HTTPException(status_code=404, detail="Email not found")
    send_password_reset_email(data.email)
    return {"message": "Password reset email sent."}

@router.post("/reset-password")
def reset_password(data: PasswordResetConfirm, db: Session = Depends(get_db), service: UserService = Depends(get_user_service)):
    email = verify_reset_token(data.token)
    if not email:
        raise HTTPException(status_code=400, detail="Invalid or expired token")

    updated_user = service.repo.update_user_password(db, email, data.new_password)
    if not updated_user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "Password updated successfully."}

# Achievement system API endpoints
@router.get("/users/achievements", response_model=UserAchievementsOut)
def get_user_achievements(
    current_user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Get user's achievements and level progress"""
    user = db.query(User).filter(User.id == current_user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    achievement_service = get_achievement_service(db)
    return achievement_service.get_user_achievements(user)

@router.get("/users/{user_id}/game-result/{participation_id}")
def get_game_result(
    user_id: int,
    participation_id: int,
    current_user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
    # Optional query parameters for current session data
    session_puzzles_solved: int = None,
    session_attempts: int = None,
    session_completion_time: int = None
):
    """Get game completion results with achievements"""
    # Verify user access (either own results or teacher accessing student results)
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    participation = db.query(RoomParticipation).filter(
        RoomParticipation.id == participation_id,
        RoomParticipation.user_id == user_id
    ).first()
    
    if not participation:
        raise HTTPException(status_code=404, detail="Participation record not found")
    
    if not participation.completed_at:
        raise HTTPException(status_code=400, detail="Game not completed yet")
    
    # Use stored completion time if available, otherwise calculate from timestamps
    completion_time = 0
    if participation.completion_time_seconds is not None:
        # Use the accurate completion time stored from frontend
        completion_time = participation.completion_time_seconds
    elif participation.completed_at:
        # Fallback: calculate from timestamps
        start_time = participation.game_started_at or participation.joined_at
        if start_time:
            completion_time = int((participation.completed_at - start_time).total_seconds())
    
    # Get actual required puzzles count for this room (same logic as repository.py)
    room = db.query(Room).filter(Room.id == participation.room_id).first()
    puzzle_count = db.query(Puzzle).filter(Puzzle.room_id == participation.room_id).count()
    
    # Find escape hotspot and get required_puzzles value
    escape_hotspot = (
        db.query(Hotspot)
        .join(Background, Hotspot.background_id == Background.id)
        .filter(Background.room_id == participation.room_id, Hotspot.type == "escape")
        .first()
    )
    
    # Use required_puzzles if set, otherwise fall back to total puzzle count
    total_puzzles_count = (
        escape_hotspot.required_puzzles
        if escape_hotspot and escape_hotspot.required_puzzles
        else puzzle_count
    )
    
    # Get newly earned achievements
    achievement_service = get_achievement_service(db)
    newly_earned_achievements = achievement_service.get_game_result_achievements(user, participation)
    
    # Use session data if provided (from current game), otherwise fall back to participation data
    display_puzzles_solved = session_puzzles_solved if session_puzzles_solved is not None else (participation.puzzles_solved or 0)
    display_attempts = session_attempts if session_attempts is not None else (participation.total_attempts or 0)
    display_completion_time = session_completion_time if session_completion_time is not None else completion_time
    
    # Calculate success rate for current session
    if display_attempts > 0:
        display_success_rate = (display_puzzles_solved / display_attempts) * 100
    else:
        display_success_rate = 0.0
    
    return GameResultOut(
        completion_time=display_completion_time,
        puzzles_solved=display_puzzles_solved,  # Current session puzzles
        total_puzzles=total_puzzles_count,
        attempts=display_attempts,  # Current session attempts
        score=participation.score or 0,
        success_rate=display_success_rate,  # Current session success rate
        achievements_earned=newly_earned_achievements
    )

@router.post("/users/{user_id}/award-achievement/{achievement_id}")
def award_achievement_to_user(
    user_id: int,
    achievement_id: str,
    current_user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Award a specific achievement to a user"""
    # For now, only allow users to award achievements to themselves
    # In the future, could add admin permissions
    if user_id != current_user_id:
        raise HTTPException(status_code=403, detail="Can only award achievements to yourself")
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    from backend.application.achievement_service import get_achievement_service
    achievement_service = get_achievement_service(db)
    
    newly_awarded = achievement_service.award_achievement(user, achievement_id)
    
    return {
        "message": f"Achievement {achievement_id} processed",
        "newly_awarded": newly_awarded,
        "achievement_id": achievement_id
    }

@router.get("/users/participation/{room_id}")
def get_user_participation(
    room_id: int,
    current_user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Get user's participation record for a specific room"""
    participation = db.query(RoomParticipation).filter(
        RoomParticipation.user_id == current_user_id,
        RoomParticipation.room_id == room_id
    ).first()
    
    if not participation:
        raise HTTPException(status_code=404, detail="Participation record not found")
    
    return {
        "id": participation.id,
        "room_id": participation.room_id,
        "user_id": participation.user_id,
        "joined_at": participation.joined_at,
        "completed_at": participation.completed_at,
        "is_active": participation.is_active,
        "total_attempts": participation.total_attempts or 0,
        "puzzles_solved": participation.puzzles_solved or 0,
        "success_rate": participation.success_rate or 0.0,
        "score": participation.score or 0
    }
