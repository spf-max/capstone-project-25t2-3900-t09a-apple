import pytest
from fastapi.testclient import TestClient
import sys
import os

# Ensure the main application is in the path for import
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from main import app
from backend.database.database import Base, engine

Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)

def test_join_room_success():
    response = client.post("/api/register", json={
        "name": "testuser",
        "email": "test@email.com",
        "password": "securepass123"
    })
    assert response.status_code == 200
    user_token = response.json()["access_token"]

    from backend.database.database import SessionLocal, Room, User
    db = SessionLocal()

    user = db.query(User).filter(User.email == "test@email.com").first()

    test_room = Room(
        name="Test Room",
        description="Test Description",
        category="Math",
        level="Easy",
        creator_id=user.id,
        room_code="1234",
        is_active=True
    )
    db.add(test_room)
    db.commit()
    room_code = test_room.room_code
    db.close()

    response = client.post("/api/register", json={
        "name": "student",
        "email": "student@email.com",
        "password": "studentpass123"
    })
    assert response.status_code == 200
    student_token = response.json()["access_token"]

    response = client.post("/api/rooms/join",
        headers={"Authorization": f"Bearer {student_token}"},
        json={"room_code": room_code}
    )
    assert response.status_code == 200
    data = response.json()
    assert "participation" in data
    assert "room" in data
    assert data["message"] == "Successfully joined room"
    assert data["participation"]["is_active"] == True

def test_join_room_invalid_code():
    response = client.post("/api/register", json={
        "name": "testuser2",
        "email": "test2@email.com",
        "password": "securepass123"
    })
    assert response.status_code == 200
    user_token = response.json()["access_token"]

    response = client.post("/api/rooms/join",
        headers={"Authorization": f"Bearer {user_token}"},
        json={"room_code": "9999"}
    )
    assert response.status_code == 404
    data = response.json()
    assert data["detail"] == "Room not found"

def test_join_room_already_joined():
    response = client.post("/api/register", json={
        "name": "testuser3",
        "email": "test3@email.com",
        "password": "securepass123"
    })
    assert response.status_code == 200
    user_token = response.json()["access_token"]

    from backend.database.database import SessionLocal, Room, User
    db = SessionLocal()

    user = db.query(User).filter(User.email == "test3@email.com").first()

    test_room = Room(
        name="Test Room 2",
        description="Test Description",
        category="Science",
        level="Medium",
        creator_id=user.id,
        room_code="5678",
        is_active=True
    )
    db.add(test_room)
    db.commit()
    room_code = test_room.room_code
    db.close()

    response = client.post("/api/rooms/join",
        headers={"Authorization": f"Bearer {user_token}"},
        json={"room_code": room_code}
    )
    assert response.status_code == 200

    response = client.post("/api/rooms/join",
        headers={"Authorization": f"Bearer {user_token}"},
        json={"room_code": room_code}
    )
    assert response.status_code == 400
    data = response.json()
    assert data["detail"] == "User has already joined this room"

def test_join_room_inactive_room():
    response = client.post("/api/register", json={
        "name": "testuser4",
        "email": "test4@email.com",
        "password": "securepass123"
    })
    assert response.status_code == 200
    user_token = response.json()["access_token"]

    from backend.database.database import SessionLocal, Room, User
    db = SessionLocal()

    user = db.query(User).filter(User.email == "test4@email.com").first()

    test_room = Room(
        name="Test Room 3",
        description="Test Description",
        category="History",
        level="Hard",
        creator_id=user.id,
        room_code="9012",
        is_active=False
    )
    db.add(test_room)
    db.commit()
    room_code = test_room.room_code
    db.close()

    # 3. 注册第二个用户
    response = client.post("/api/register", json={
        "name": "student2",
        "email": "student2@email.com",
        "password": "studentpass123"
    })
    assert response.status_code == 200
    student_token = response.json()["access_token"]

    response = client.post("/api/rooms/join",
        headers={"Authorization": f"Bearer {student_token}"},
        json={"room_code": room_code}
    )
    assert response.status_code == 400
    data = response.json()
    assert data["detail"] == "Room is not active"

def test_join_room_unauthorized():
    response = client.post("/api/rooms/join",
        json={"room_code": "1234"}
    )
    assert response.status_code == 401