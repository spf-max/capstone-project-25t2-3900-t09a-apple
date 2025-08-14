import os
import sys

from fastapi.testclient import TestClient

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from backend.database.database import Base, engine
from main import app

Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)


def test_join_room_success():
    response = client.post(
        "/api/register",
        json={
            "name": "testuser",
            "email": "test@email.com",
            "password": "securepass123",
        },
    )
    assert response.status_code == 200
    user_token = response.json()["access_token"]

    response = client.post(
        "/api/room",
        headers={"Authorization": f"Bearer {user_token}"},
        json={
            "name": "Test Room",
            "description": "Test Description",
            "category": "Math",
            "level": "Easy",
            "time_limit": 60,
        },
    )
    assert response.status_code == 200
    room_id = response.json()["id"]
    if response.status_code == 200:
        room_id = response.json()["id"]
        response = client.post(
            f"/api/rooms/{room_id}/share-code",
            headers={"Authorization": f"Bearer {user_token}"},
        )
        room_code = response.json()["room_code"]

    # 3. Generate share code
    response = client.post(
        f"/api/rooms/{room_id}/share-code",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 200
    room_code = response.json()["room_code"]
    assert room_code is not None
    assert response.json()["message"] == "Share code generated successfully"

    # 4. Register second user to test joining room
    response = client.post(
        "/api/register",
        json={
            "name": "student",
            "email": "student@email.com",
            "password": "studentpass123",
        },
    )
    assert response.status_code == 200
    student_token = response.json()["access_token"]

    response = client.post(
        "/api/rooms/join",
        headers={"Authorization": f"Bearer {student_token}"},
        json={"room_code": room_code},
    )
    assert response.status_code == 200
    data = response.json()
    assert "participation" in data
    assert "room" in data
    assert data["message"] == "Successfully joined room"
    assert data["participation"]["is_active"]


def test_join_room_invalid_code():
    # Register user
    response = client.post(
        "/api/register",
        json={
            "name": "testuser2",
            "email": "test2@email.com",
            "password": "securepass123",
        },
    )
    assert response.status_code == 200
    user_token = response.json()["access_token"]

    # Try to join non-existent room
    response = client.post(
        "/api/rooms/join",
        headers={"Authorization": f"Bearer {user_token}"},
        json={"room_code": "9999"},
    )
    assert response.status_code == 404
    data = response.json()
    assert data["detail"] == "Room not found"


def test_join_room_already_joined():
    # 1. Register user
    response = client.post(
        "/api/register",
        json={
            "name": "testuser3",
            "email": "test3@email.com",
            "password": "securepass123",
        },
    )
    assert response.status_code == 200
    user_token = response.json()["access_token"]

    # 2. Create room
    response = client.post(
        "/api/room",
        headers={"Authorization": f"Bearer {user_token}"},
        json={
            "name": "Test Room 2",
            "description": "Test Description",
            "category": "Science",
            "level": "Medium",
            "time_limit": 60,
        },
    )
    assert response.status_code == 200
    room_id = response.json()["id"]

    # 3. Generate share code
    response = client.post(
        f"/api/rooms/{room_id}/share-code",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 200
    room_code = response.json()["room_code"]

    # 4. Register another user to join the room
    response = client.post(
        "/api/register",
        json={
            "name": "testuser4",
            "email": "test4@email.com",
            "password": "securepass123",
        },
    )
    assert response.status_code == 200
    user_token2 = response.json()["access_token"]

    response = client.post(
        "/api/rooms/join",
        headers={"Authorization": f"Bearer {user_token2}"},
        json={"room_code": room_code},
    )
    assert response.status_code == 200

    # 5. Join same room for the second time
    response = client.post(
        "/api/rooms/join",
        headers={"Authorization": f"Bearer {user_token2}"},
        json={"room_code": room_code},
    )
    assert response.status_code == 400
    data = response.json()
    assert data["detail"] == "User has already joined this room"


def test_join_room_inactive_room():
    # 1. Register user
    response = client.post(
        "/api/register",
        json={
            "name": "testuser4",
            "email": "test4@email.com",
            "password": "securepass123",
        },
    )
    assert response.status_code == 200
    user_token = response.json()["access_token"]

    # 2. Create inactive room
    response = client.post(
        "/api/room",
        headers={"Authorization": f"Bearer {user_token}"},
        json={
            "name": "Test Room 3",
            "description": "Test Description",
            "category": "History",
            "level": "Hard",
            "time_limit": 60,
            "is_active": False,
        },
    )
    assert response.status_code == 200
    room_id = response.json()["id"]

    # 3. Try to generate share code for inactive room
    response = client.post(
        f"/api/rooms/{room_id}/share-code",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "Cannot generate code for inactive room"


def test_join_room_unauthorized():
    # Try to join room without authentication
    response = client.post("/api/rooms/join", json={"room_code": "1234"})
    assert response.status_code == 401


# 🔄 New test: Share code functionality
def test_generate_share_code():
    # 1. Register user
    response = client.post(
        "/api/register",
        json={
            "name": "creator",
            "email": "creator@email.com",
            "password": "creatorpass123",
        },
    )
    assert response.status_code == 200
    user_token = response.json()["access_token"]

    # 2. Create room
    response = client.post(
        "/api/room",
        headers={"Authorization": f"Bearer {user_token}"},
        json={
            "name": "Share Test Room",
            "description": "Test Description",
            "category": "Math",
            "level": "Easy",
            "time_limit": 60,
        },
    )
    assert response.status_code == 200
    room_id = response.json()["id"]

    # 3. Generate share code
    response = client.post(
        f"/api/rooms/{room_id}/share-code",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "room_code" in data
    assert data["message"] == "Share code generated successfully"
    assert data["room_id"] == room_id
    assert len(data["room_code"]) == 4


def test_get_share_code():
    # 1. Register user and create room
    response = client.post(
        "/api/register",
        json={
            "name": "creator2",
            "email": "creator2@email.com",
            "password": "creatorpass123",
        },
    )
    assert response.status_code == 200
    user_token = response.json()["access_token"]

    response = client.post(
        "/api/room",
        headers={"Authorization": f"Bearer {user_token}"},
        json={
            "name": "Get Code Test Room",
            "description": "Test Description",
            "category": "Science",
            "level": "Medium",
            "time_limit": 60,
        },
    )
    assert response.status_code == 200
    room_id = response.json()["id"]

    # 2. First generate share code
    response = client.post(
        f"/api/rooms/{room_id}/share-code",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 200
    original_code = response.json()["room_code"]

    # 3. Get share code
    response = client.get(
        f"/api/rooms/{room_id}/share-code",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["room_code"] == original_code
    assert data["message"] == "Share code retrieved successfully"


def test_unauthorized_share_code():
    # 1. Register two users
    response = client.post(
        "/api/register",
        json={
            "name": "creator3",
            "email": "creator3@email.com",
            "password": "creatorpass123",
        },
    )
    user1_token = response.json()["access_token"]

    response = client.post(
        "/api/register",
        json={
            "name": "other_user",
            "email": "other@email.com",
            "password": "otherpass123",
        },
    )
    user2_token = response.json()["access_token"]

    # 2. User 1 creates room
    response = client.post(
        "/api/room",
        headers={"Authorization": f"Bearer {user1_token}"},
        json={
            "name": "Private Room",
            "description": "Test Description",
            "category": "Math",
            "level": "Easy",
            "time_limit": 60,
        },
    )
    room_id = response.json()["id"]

    # 3. User 2 tries to generate share code (should fail)
    response = client.post(
        f"/api/rooms/{room_id}/share-code",
        headers={"Authorization": f"Bearer {user2_token}"},
    )
    assert response.status_code == 404
    assert response.json()["detail"] == "Room not found or access denied"
