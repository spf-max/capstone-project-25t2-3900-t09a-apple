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

def test_create_game_template_flow():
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

    # 2. Add Background
    with open("backend/tests/assets/1.png", "rb") as f:
        bg_resp = client.post(
            f"/api/room/{room_id}/background",
            headers=headers,
            data={"scene_name": "Math Scene"},
            files={"file": ("1.png", f, "image/png")}
        )
    assert bg_resp.status_code == 200
    background_id = bg_resp.json()["background_id"]
    image_path = bg_resp.json()["image_path"]

    response = client.post("/api/hotspots/batch", json=[
        {
            "background_id": background_id,
            "x": 0.1,
            "y": 0.2,
            "width": 0.3,
            "height": 0.4,
            "target_room_id": room_id
        }
    ])
    
    # 3. Add Puzzle
    puzzle_payload = {
        "room_id": room_id,
        "type": "multiple_choice",
        "question": "What is 3 x 4?",
        "options": [{"text": "7"}, {"text": "12"}, {"text": "9"}],
        "answer": "12"
    }
    puzzle_resp = client.post("/api/puzzles", json=puzzle_payload, headers=headers)
    assert puzzle_resp.status_code == 200

    # 4. Create Template
    template_payload = {
        "name": "Math Basics Template",
        "category": "Math",
        "level": "Difficult",
        "backgrounds": [
            {
                "image_path": image_path,
                "scene_name": "Math Scene",
                "hotspots": [
                    {
                        "x": 0.1,
                        "y": 0.2,
                        "width": 0.3,
                        "height": 0.4,
                        "type": "puzzle",
                        "puzzle": {
                            "question": "What is 3 x 4?",
                            "answer": "12",
                            "type": "multiple_choice",
                            "options": ["7", "12", "9"]
                        }
                    }
                ]
            }
        ]
    }
    template_resp = client.post("/api/game-templates", json=template_payload, headers=headers)
    print("ERROR RESPONSE:", template_resp.status_code, template_resp.json())
    assert template_resp.status_code == 200
    template = template_resp.json()

    assert template["name"] == "Math Basics Template"
    
    list_resp = client.get("/api/game-templates", headers=headers)
    assert list_resp.status_code == 200
    templates = list_resp.json()
    
    assert isinstance(templates, list)
    assert any(t["name"] == "Math Basics Template" for t in templates)
    


    
    