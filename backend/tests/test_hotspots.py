import pytest
from fastapi.testclient import TestClient
import sys
import os
from sqlalchemy import text

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
from main import app
from backend.database.database import Base, engine, SessionLocal

Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)

def register_and_login_user():
    client.post("/api/register", json={
        "name": "loginuser",
        "email": "hello@email.com",
        "password": "12345678"
    })
    response = client.post("/api/login", json={
        "email": "hello@email.com",
        "password": "12345678"
    })
    assert response.status_code == 200
    assert "access_token" in response.json()
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def create_room():
    headers = register_and_login_user()
    # 1. Create Room
    room_payload = {
        "name": "Math Room",
        "description": "Math level 6",
        "category": "Math",
        "level": "6"
    }
    room_resp = client.post("/api/room", json=room_payload, headers=headers)
    assert room_resp.status_code == 200
    room_id = room_resp.json()["id"]
    return room_id
    
def create_background(room_id):
    headers = register_and_login_user()
    # 2. Add Background
    with open("backend/tests/assets/1.png", "rb") as f:
        bg_resp = client.post(
            f"/api/room/{room_id}/background",
            headers=headers,
            data={"scene_name": "Math Scene"},
            files={"file": ("1.png", f, "image/png")}
        )
    assert bg_resp.status_code == 200
    return bg_resp.json()["background_id"]

def test_create_hotspots_success():
    room_id = create_room()
    background_id = create_background(room_id)
    response = client.post("/api/hotspots/batch", json=[
        {
            "background_id": background_id,
            "x": 0.1,
            "y": 0.2,
            "width": 0.3,
            "height": 0.4,
            "type": "interactive",
            "target_room_id": room_id
        }
    ])
    assert response.status_code == 200
    data = response.json()
    assert data["detail"] == "Batch created"
    assert data["count"] == 1

def test_create_hotspots_invalid_target_room():
    response = client.post("/api/hotspots/batch", json=[
        {
            "background_id": 1,
            "x": 0.1,
            "y": 0.2,
            "width": 0.3,
            "height": 0.4,
            "target_room_id": 999
        }
    ])
    assert response.status_code == 400
    assert "Invalid target_room_id" in response.json()["detail"]

def test_get_background_hotspots_success():
    room_id = create_room()
    background_id = create_background(room_id)
    response = client.get(f"/api/background/{background_id}/hotspots")
    assert response.status_code == 200
    assert isinstance(response.json(), list)

def test_get_background_hotspots_not_found():
    response = client.get("/api/background/999/hotspots")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()

def test_room_navigation_success():
    response = client.get("/api/room/1/navigation")
    assert response.status_code == 200
    nav = response.json()
    assert isinstance(nav, list)
    assert "scene" in nav[0]
    assert "hotspots" in nav[0]

def test_room_navigation_not_found():
    response = client.get("/api/room/999/navigation")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()

def test_create_hotspot_with_puzzle():
    room_id = create_room()
    background_id = create_background(room_id)
    response = client.post("/api/hotspots/batch", json=[
        {
            "background_id": background_id,
            "x": 0.1,
            "y": 0.2,
            "width": 0.3,
            "height": 0.4,
            "target_room_id": room_id,
            "type": "interactive"
        }
    ])
    assert response.status_code == 200
    data = response.json()
    print("Response JSON:", data)
    assert data["detail"] == "Batch created"
    assert data["count"] == 1

    response = client.get(f"/api/background/{background_id}/hotspots")
    assert response.status_code == 200
    hotspots = response.json()
    assert len(hotspots) == 1
    hotspot_id = hotspots[0]["id"]
    print("Hotspot ID:", hotspot_id)
    
    response = client.post("/api/puzzles/", json={
        "type": "multiple_choice",
        "question": "What is the capital of France?",
        "options": [
            {"text": "Paris"},
            {"text": "London"},
            {"text": "Rome"}
        ],
        "answer": "Paris",
        "room_id": room_id,
        "hotspot_id": hotspot_id
    })
    assert response.status_code == 200
    data = response.json()
    assert data["type"] == "multiple_choice"
    assert data["answer"] == "Paris"
    puzzle_id = data["id"]
    
    puzzle_lookup_resp = client.get(f"/api/hotspots/{hotspot_id}/puzzle")
    assert puzzle_lookup_resp.status_code == 200
    puzzle_data = puzzle_lookup_resp.json()
    assert puzzle_data["id"] == puzzle_id
    assert puzzle_data["question"] == "What is the capital of France?"
    
    