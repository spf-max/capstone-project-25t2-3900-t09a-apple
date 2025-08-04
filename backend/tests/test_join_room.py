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

    # 2. 创建房间（不生成房间代码）
    response = client.post(
        "/api/room",
    response = client.post("/api/register", json={
        "name": "testuser",
        "email": "test@email.com",
        "password": "securepass123"
    })
    assert response.status_code == 200
    user_token = response.json()["access_token"]

    response = client.post("/api/room",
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
        # 生成分享代码
        response = client.post(
            f"/api/rooms/{room_id}/share-code",
            headers={"Authorization": f"Bearer {user_token}"},
        )
        room_code = response.json()["room_code"]

    # 3. 生成分享代码
    response = client.post(
        f"/api/rooms/{room_id}/share-code",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 200
    room_code = response.json()["room_code"]
    assert room_code is not None
    assert response.json()["message"] == "Share code generated successfully"

    # 4. 注册第二个用户来测试加入房间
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
    # 注册用户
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

    # 尝试加入不存在的房间
    response = client.post(
        "/api/rooms/join",
        headers={"Authorization": f"Bearer {user_token}"},
        json={"room_code": "9999"},
    )
    assert response.status_code == 404
    data = response.json()
    assert data["detail"] == "Room not found"


def test_join_room_already_joined():
    # 1. 注册用户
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

    # 2. 创建房间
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

    # 3. 生成分享代码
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

    # 5. 第二次加入同一房间
    response = client.post(
        "/api/rooms/join",
        headers={"Authorization": f"Bearer {user_token2}"},
        json={"room_code": room_code},
    )
    assert response.status_code == 400
    data = response.json()
    assert data["detail"] == "User has already joined this room"


def test_join_room_inactive_room():
    # 1. 注册用户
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

    # 2. 创建非活跃房间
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

    # 3. 尝试为非活跃房间生成分享代码
    response = client.post(
        f"/api/rooms/{room_id}/share-code",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "Cannot generate code for inactive room"


def test_join_room_unauthorized():
    # 尝试在没有认证的情况下加入房间
    response = client.post("/api/rooms/join", json={"room_code": "1234"})
    assert response.status_code == 401


# 🔄 新增测试：分享代码功能
def test_generate_share_code():
    # 1. 注册用户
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

    # 2. 创建房间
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

    # 3. 生成分享代码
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
    # 1. 注册用户并创建房间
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

    # 2. 先生成分享代码
    response = client.post(
        f"/api/rooms/{room_id}/share-code",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 200
    original_code = response.json()["room_code"]

    # 3. 获取分享代码
    response = client.get(
        f"/api/rooms/{room_id}/share-code",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["room_code"] == original_code
    assert data["message"] == "Share code retrieved successfully"


def test_unauthorized_share_code():
    # 1. 注册两个用户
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

    # 2. 用户1创建房间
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

    # 3. 用户2尝试生成分享代码（应该失败）
    response = client.post(
        f"/api/rooms/{room_id}/share-code",
        headers={"Authorization": f"Bearer {user2_token}"},
    )
    assert response.status_code == 404
    assert response.json()["detail"] == "Room not found or access denied"