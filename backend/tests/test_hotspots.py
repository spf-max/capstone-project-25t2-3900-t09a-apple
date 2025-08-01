import os
import sys
from io import BytesIO

from fastapi.testclient import TestClient

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
from main import app

client = TestClient(app)


def get_auth_token(email, password):
    res = client.post("/api/login", json={"email": email, "password": password})
    return res.json()["access_token"]


def setup_room_and_background():
    # Register educator
    educator_email = "educator@test.com"
    educator_password = "educatorpass"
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
            "name": "Hotspot Room",
            "description": "Room for hotspot testing",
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
    upload = client.post(
        f"/api/room/{room_id}/background",
        files={"file": ("bg1.jpg", fake_file, "image/jpeg")},
        data={"scene_name": "Scene A"},
        headers={"Authorization": f"Bearer {token}"},
    )
    background_id = upload.json()["background_id"]

    return room_id, background_id, token


def test_create_hotspots_success():
    room_id, background_id, token = setup_room_and_background()

    response = client.post(
        "/api/hotspots/batch",
        json=[
            {
                "background_id": background_id,
                "x": 0.1,
                "y": 0.2,
                "width": 0.3,
                "height": 0.4,
                "target_room_id": room_id,
            }
        ],
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    assert response.json()["count"] == 1


def test_get_background_hotspots_success():
    room_id, background_id, token = setup_room_and_background()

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
            }
        ],
        headers={"Authorization": f"Bearer {token}"},
    )

    response = client.get(f"/api/background/{background_id}/hotspots")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
    assert len(response.json()) == 1


def test_room_navigation_success():
    room_id, background_id, token = setup_room_and_background()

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
            }
        ],
        headers={"Authorization": f"Bearer {token}"},
    )

    response = client.get(f"/api/room/{room_id}/navigation")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
