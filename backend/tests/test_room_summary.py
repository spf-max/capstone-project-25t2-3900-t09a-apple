import os
import sys
from datetime import datetime, timedelta
from io import BytesIO

from fastapi.testclient import TestClient

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
from backend.database.database import (
    Base,
    RoomParticipation,
    SessionLocal,
    User,
    engine,
    get_db,
)
from main import app

client = TestClient(app)

Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)


def get_seconds_ago(minutes):
    return int(timedelta(minutes=minutes).total_seconds())


def patch_joined_time(user_email, room_id, minutes_ago, db):
    db = SessionLocal()
    user = db.query(User).filter(User.email == user_email).first()
    if not user:
        raise ValueError(f"No user found with email {user_email}")
    participation = (
        db.query(RoomParticipation).filter_by(user_id=user.id, room_id=room_id).first()
    )
    fake_time = datetime.utcnow() - timedelta(minutes=minutes_ago)
    participation.game_started_at = fake_time
    participation.joined_at = fake_time
    db.commit()
    db.close()


def get_auth_token(email, password):
    res = client.post("/api/login", json={"email": email, "password": password})
    return res.json()["access_token"]


def setup_educator_and_room(expected_participants=1):
    educator_email = "educator@test.com"
    educator_password = "educatorpass"

    # Register educator
    client.post(
        "/api/register",
        json={
            "name": "Educator",
            "email": educator_email,
            "password": educator_password,
        },
    )
    token = get_auth_token(educator_email, educator_password)

    # Create room
    room_res = client.post(
        "/api/room",
        json={
            "name": "Test Room",
            "description": "Achievement Test Room",
            "time_limit": 300,
            "category": "Test",
            "level": "Easy",
            "expected_participants": expected_participants,
            "backgrounds": [],
            "background_names": {},
            "hotspots_by_bg": {},
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    assert room_res.status_code == 200
    room_id = room_res.json()["id"]

    # Upload a background image
    fake_file = BytesIO(b"fake image")
    upload_res = client.post(
        f"/api/room/{room_id}/background",
        files={"file": ("test.jpg", fake_file, "image/jpeg")},
        data={"scene_name": "Test Scene"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert upload_res.status_code == 200
    background_id = upload_res.json()["background_id"]
    print("📸 Background upload response:", upload_res.status_code, upload_res.json())

    # Add 3 puzzles
    for i in range(3):
        res = client.post(
            "/api/puzzles",
            json={
                "room_id": room_id,
                "type": "multiple_choice",
                "question": f"Q{i + 1}?",
                "options": [{"text": "A"}, {"text": "B"}, {"text": "C"}, {"text": "D"}],
                "answer": "A",
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert res.status_code == 200

    # Add escape hotspot
    hotspot_res = client.post(
        "/api/hotspots/batch",
        json=[
            {
                "background_id": background_id,
                "x": 100,
                "y": 100,
                "width": 50,
                "height": 50,
                "type": "escape",
                "required_puzzles": 3,
                "escape_message": "You escaped!",
            }
        ],
        headers={"Authorization": f"Bearer {token}"},
    )
    assert hotspot_res.status_code == 200

    # Generate share code
    res = client.post(
        f"/api/rooms/{room_id}/share-code", headers={"Authorization": f"Bearer {token}"}
    )
    room_code = res.json()["room_code"]

    return token, room_id, room_code


def register_and_join(email, password, room_code):
    client.post(
        "/api/register",
        json={"name": email.split("@")[0], "email": email, "password": password},
    )
    token = get_auth_token(email, password)
    client.post(
        "/api/rooms/join",
        headers={"Authorization": f"Bearer {token}"},
        json={"room_code": room_code},
    )
    return token


def test_single_user_completes_room():
    next(get_db())
    _, room_id, room_code = setup_educator_and_room(expected_participants=1)

    student_email = "student1@test.com"
    student_token = register_and_join(student_email, "pass1", room_code)
    completion_time_seconds = get_seconds_ago(12)

    # Complete room
    client.put(
        f"/api/room-participation/{room_id}/progress",
        json={
            "attempts": 5,
            "puzzles_solved": 3,
            "is_finished": True,
            "completion_time_seconds": completion_time_seconds,
        },
        headers={"Authorization": f"Bearer {student_token}"},
    )

    summary = client.get(f"/api/rooms/{room_id}/summary").json()

    assert summary["completed_users"] == 1
    assert summary["expected_participants"] == 1
    assert summary["completion_percentage"] == 100.0
    assert summary["average_success_rate"] == 60.0
    # print("🕒 Time spent debug:", summary["average_time_spent"])
    assert summary["average_time_spent"] >= 720  # 12 minutes in seconds


def test_incomplete_user_not_in_summary():
    _, room_id, room_code = setup_educator_and_room(expected_participants=1)

    student_token = register_and_join("incomplete@test.com", "pass2", room_code)

    # Make progress but don't complete
    client.put(
        f"/api/room-participation/{room_id}/progress",
        json={"attempts": 4, "puzzles_solved": 2, "is_finished": False},
        headers={"Authorization": f"Bearer {student_token}"},
    )

    summary = client.get(f"/api/rooms/{room_id}/summary").json()

    assert summary["completed_users"] == 0
    assert summary["completion_percentage"] == 0.0
    assert summary["average_success_rate"] == 0.0
    assert summary["average_time_spent"] is None
    assert summary["expected_participants"] == 1


def test_mixed_completion_users():
    _, room_id, room_code = setup_educator_and_room(expected_participants=2)

    # Student A will finish
    token_a = register_and_join("studentA@test.com", "passA", room_code)
    client.put(
        f"/api/room-participation/{room_id}/progress",
        json={"attempts": 5, "puzzles_solved": 3, "is_finished": True},
        headers={"Authorization": f"Bearer {token_a}"},
    )

    # Student B will not finish
    token_b = register_and_join("studentB@test.com", "passB", room_code)
    client.put(
        f"/api/room-participation/{room_id}/progress",
        json={"attempts": 3, "puzzles_solved": 1, "is_finished": False},
        headers={"Authorization": f"Bearer {token_b}"},
    )

    summary = client.get(f"/api/rooms/{room_id}/summary").json()

    assert summary["completed_users"] == 1
    assert summary["expected_participants"] == 2
    assert summary["completion_percentage"] == 50.0
    assert summary["average_success_rate"] == 60.0
    assert summary["average_time_spent"] is not None
