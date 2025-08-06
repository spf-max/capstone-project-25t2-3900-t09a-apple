import os
import sys
from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from backend.database.database import Base, SessionLocal, engine
from main import app

# Reset DB schema
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)


@pytest.fixture
def setup_preview_data():
    # Register user
    client.post(
        "/api/register",
        json={"name": "Edu", "email": "test@example.com", "password": "edupass"},
    )

    # Get token
    login_res = client.post(
        "/api/login", json={"email": "test@example.com", "password": "edupass"}
    )
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Create room
    room_res = client.post(
        "/api/room",
        json={
            "name": "Preview Room",
            "description": "A testable room.",
            "time_limit": 300,
            "category": "escape",
            "level": "easy",
            "expected_participants": 1,
            "backgrounds": [],
            "background_names": {},
            "hotspots_by_bg": {},
        },
        headers=headers,
    )
    room_id = room_res.json()["id"]

    # Upload background
    file = BytesIO(b"dummy image")
    bg_res = client.post(
        f"/api/room/{room_id}/background",
        files={"file": ("sample.jpg", file, "image/jpeg")},
        data={"scene_name": "Scene 1"},
        headers=headers,
    )
    background_id = bg_res.json()["background_id"]

    # Add hotspot
    client.post(
        "/api/hotspots/batch",
        json=[
            {
                "background_id": background_id,
                "x": 0.1,
                "y": 0.2,
                "width": 0.3,
                "height": 0.4,
                "type": "interactive",
            }
        ],
        headers=headers,
    )

    return room_id


def test_create_preview_session_success(setup_preview_data):
    room_id = setup_preview_data
    response = client.post(f"/api/preview/{room_id}")
    assert response.status_code == 200
    data = response.json()
    assert "preview_id" in data
    assert data["room_id"] == room_id


def test_create_preview_session_invalid_room():
    response = client.post("/api/preview/999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Room not found"


def test_get_preview_session_success(setup_preview_data):
    room_id = setup_preview_data
    create_response = client.post(f"/api/preview/{room_id}")
    preview_id = create_response.json()["preview_id"]

    get_response = client.get(f"/api/preview/{preview_id}")
    assert get_response.status_code == 200
    data = get_response.json()
    assert data["room_id"] == 1
    assert data["preview_id"] == preview_id
    assert isinstance(data["scenes"], list)
    assert len(data["scenes"]) > 0
    assert "hotspots" in data["scenes"][0]


def test_preview_error_no_preview_session():
    response = client.get("/api/preview/999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Preview session not found"


def test_preview_error_room_not_found():
    db = SessionLocal()
    db.execute(text("INSERT INTO preview_sessions (id, room_id) VALUES (999, 999)"))
    db.commit()
    db.close()

    response = client.get("/api/preview/999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Room for preview 999 not found"


# def test_preview_error_no_backgrounds():
#     db = SessionLocal()
#     db.execute(text("INSERT INTO rooms (id, name, description, category, level, is_active) VALUES (2, 'Empty Room', 'No bg', 'escape', 'easy', 1)"))
#     db.execute(text("INSERT INTO preview_sessions (id, room_id) VALUES (2, 2)"))
#     db.commit()
#     db.close()

#     response = client.get("/api/preview/2")
#     assert response.status_code == 404
#     assert response.json()["detail"] == "No backgrounds found for preview"
