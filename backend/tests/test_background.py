import os
import sys
from io import BytesIO

from fastapi.testclient import TestClient
from sqlalchemy import text

# Ensure import paths are correct
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from backend.database.database import Base, SessionLocal, engine
from main import app

# Recreate tables
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)


def get_auth_token(email, password):
    res = client.post("/api/login", json={"email": email, "password": password})
    return res.json()["access_token"]


def setup_module(module):
    db = SessionLocal()
    db.execute(text("DELETE FROM backgrounds"))
    db.execute(text("DELETE FROM rooms"))
    db.execute(text("DELETE FROM users"))
    db.execute(
        text(
            """
        INSERT INTO users (id, name, email, password)
        VALUES (1, 'Test User', 'test@example.com', 'fakehashedpassword')
    """
        )
    )
    db.execute(
        text(
            """
        INSERT INTO rooms (id, name, description, category, level, is_active, creator_id)
        VALUES (1, 'Upload Room', 'Room desc', 'theme', 'easy', 1, 1)
    """
        )
    )
    db.execute(
        text(
            """
        INSERT INTO backgrounds (id, room_id, image_path, scene_name)
        VALUES (1, 1, 'uploads/backgrounds/to_delete.jpg', 'Delete Me')
    """
        )
    )
    db.commit()
    db.close()

    # Create dummy file for deletion
    os.makedirs("uploads/backgrounds", exist_ok=True)
    with open("uploads/backgrounds/to_delete.jpg", "wb") as f:
        f.write(b"dummy image data")


def test_upload_background_success():
    # Step 1: Register educator
    client.post(
        "/api/register",
        json={
            "name": "Test Educator",
            "email": "educator@test.com",
            "password": "testpass",
        },
    )
    token = get_auth_token("educator@test.com", "testpass")

    # Step 2: Create a room
    room_res = client.post(
        "/api/room",
        json={
            "name": "Background Upload Room",
            "description": "Test Room for Background Upload",
            "time_limit": 300,
            "category": "Test",
            "level": "Easy",
            "expected_participants": 1,
            "backgrounds": [],
            "background_names": {},
            "hotspots_by_bg": {},
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    assert room_res.status_code == 200
    room_res.json()["id"]

    fake_file = BytesIO(b"fake image")
    response = client.post(
        "/api/room/1/background",
        files={"file": ("test.jpg", fake_file, "image/jpeg")},
        data={"scene_name": "Scene Preview"},
    )
    assert response.status_code == 200
    body = response.json()
    assert "background_id" in body
    assert body["detail"] == "Uploaded"


def test_upload_background_invalid_room():
    fake_file = BytesIO(b"fake image")
    response = client.post(
        "/api/room/999/background",
        files={"file": ("test.jpg", fake_file, "image/jpeg")},
        data={"scene_name": "Scene Invalid"},
    )
    assert response.status_code == 404
    assert "Room not found" in response.json()["detail"]


def test_delete_background_success():
    # Setup: Create a room first
    educator_email = "educator@test.com"
    educator_password = "educatorpass"
    client.post(
        "/api/register",
        json={"name": "Edu", "email": educator_email, "password": educator_password},
    )
    token = get_auth_token(educator_email, educator_password)

    room_res = client.post(
        "/api/room",
        json={
            "name": "Room for deletion test",
            "description": "testing",
            "time_limit": 300,
            "category": "test",
            "level": "Easy",
            "expected_participants": 1,
            "backgrounds": [],
            "background_names": {},
            "hotspots_by_bg": {},
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    room_id = room_res.json()["id"]

    # Upload background
    fake_file = BytesIO(b"fake image")
    upload_res = client.post(
        f"/api/room/{room_id}/background",
        files={"file": ("to_delete.jpg", fake_file, "image/jpeg")},
        data={"scene_name": "ToDelete"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert upload_res.status_code == 200
    background_id = upload_res.json()["background_id"]
    image_path = upload_res.json()["image_path"]

    # Resolve full path safely
    full_image_path = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "../../", image_path)
    )
    assert os.path.exists(full_image_path)

    # Delete background
    del_res = client.delete(f"/api/backgrounds/{background_id}")
    assert del_res.status_code == 200
    assert "deleted successfully" in del_res.json()["detail"].lower()

    # Confirm file deletion
    assert not os.path.exists(full_image_path)


def test_delete_background_not_found():
    response = client.delete("/api/backgrounds/999")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()
