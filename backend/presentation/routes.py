from fastapi import APIRouter, Depends, HTTPException, Body, status
from sqlalchemy.orm import Session
from backend.database.database import get_db
from backend.application.service import HealthcheckResponse, TaskResponse, TaskCreate, TaskService, UserService, get_user_service, get_current_user, validate_puzzle_type
from pydantic import BaseModel, EmailStr
from backend.application.schemas import UserCreate, UserResponse, UserLogin, UserOutput, UserUpdate, PasswordChange
from backend.application.schemas import RoomCreate, RoomResponse, RoomUpdate
from backend.application.schemas import PuzzleCreate, PuzzleOut, PuzzleUpdate
from backend.database.database import Room, Puzzle
from typing import Optional, List

router = APIRouter()

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str

class RoomCreate(BaseModel):
    name: str
    description: Optional[str] = None
    category: str
    level: str
    is_active: Optional[bool] = True
    time_limit: int                             
    backgrounds: List[str]                      # >>> support multiple backgrounds
    hotspots_by_bg: dict[int, list[dict]]

class RoomResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    category: str
    level: str
    is_active: bool
    time_limit: int                             
    backgrounds: List[str]                      
    hotspots_by_bg: dict[int, list[dict]] 

class RoomUpdate(BaseModel):
    name: Optional[str]
    description: Optional[str]
    category: Optional[str]
    level: Optional[str]
    is_active: Optional[bool]
    time_limit: Optional[int]                   
    backgrounds: Optional[List[str]]            
    hotspots_by_bg: Optional[dict[int, list[dict]]]  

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

@router.post(
    "/room",
    response_model=RoomResponse,
    status_code=status.HTTP_201_CREATED,
    include_in_schema=False  
)
def create_room_alias(
    room: RoomCreate = Body(...),
    db: Session = Depends(get_db)
):
    """
    Alias endpoint: accept same payload as /rooms
    """
    # delegate to the real handler
    return create_room(room, db)

@router.post(
    "/rooms",
    response_model=RoomResponse,
    status_code=status.HTTP_201_CREATED
)
def create_room(
    room: RoomCreate = Body(...),  # use the local RoomCreate with all fields
    db: Session = Depends(get_db)
):
    """
    Create a new Room with time_limit, multiple backgrounds and hotspot configuration.
    """
    db_room = Room(
        name=room.name,
        description=room.description,
        category=room.category,
        level=room.level,
        is_active=room.is_active,
        time_limit=room.time_limit,            
        backgrounds=room.backgrounds,          
        hotspots_by_bg=room.hotspots_by_bg     
    )
    db.add(db_room)
    db.commit()
    db.refresh(db_room)
    return db_room


@router.get(
    "/rooms",
    response_model=List[RoomResponse]
)
def list_rooms(db: Session = Depends(get_db)):
    """
    Return all rooms, including time_limit, backgrounds and hotspots_by_bg.
    """
    return db.query(Room).all()


@router.get(
    "/rooms/{room_id}",
    response_model=RoomResponse
)
def get_room(
    room_id: int,
    db: Session = Depends(get_db)
):
    """
    Fetch a single Room by its ID.
    """
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return room


@router.put(
    "/rooms/{room_id}",
    response_model=RoomResponse
)
def update_room(
    room_id: int,
    room_data: RoomUpdate = Body(...),   
    db: Session = Depends(get_db)
):
    """
    Update provided fields of an existing Room.
    """
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    updates = room_data.dict(exclude_unset=True)
    for key, val in updates.items():
        setattr(room, key, val)
    db.commit()
    db.refresh(room)
    return room


@router.delete(
    "/rooms/{room_id}",
    status_code=status.HTTP_200_OK
)
def delete_room(
    room_id: int,
    db: Session = Depends(get_db)
):
    """
    Delete a Room by its ID.
    """
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    db.delete(room)
    db.commit()

    return {"detail": "Room deleted successfully"}
# Room endpoint 



@router.post("/puzzles", response_model=PuzzleOut)
def create_puzzle(
    puzzle: PuzzleCreate = Body(...),
    db: Session = Depends(get_db)
):  
    options_with_ids = None
    if puzzle.options is not None:
        options_with_ids = Puzzle.assign_options_id([opt.model_dump() for opt in puzzle.options])
    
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

