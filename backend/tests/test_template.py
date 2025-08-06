import os
import sys

from fastapi.testclient import TestClient

# Ensure the main application is in the path for import
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
from backend.database.database import Base, engine
from main import app

Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)


def register_and_login_user():
    res1 = client.post(
        "/api/register",
        json={"name": "loginuser", "email": "hello@email.com", "password": "12345678"},
    )
    # print("Register Response:", res1.status_code, res1.json())
    user_id = res1.json()["user"]["id"]
    response = client.post(
        "/api/login", json={"email": "hello@email.com", "password": "12345678"}
    )
    assert response.status_code == 200
    assert "access_token" in response.json()
    token = response.json()["access_token"]
    return user_id, {"Authorization": f"Bearer {token}"}


def test_create_game_template_and_load():
    user_id, headers = register_and_login_user()

    # 1. Create Room
    room_payload = {
        "name": "Math Room",
        "description": "Math level 6",
        "category": "Math",
        "level": "6",
        "time_limit": 60,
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
            files={"file": ("1.png", f, "image/png")},
        )
    assert bg_resp.status_code == 200
    background_id = bg_resp.json()["background_id"]
    image_path = bg_resp.json()["image_path"]

    client.post(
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
    )

    # 3. Add Puzzle
    puzzle_payload = {
        "room_id": room_id,
        "type": "multiple_choice",
        "question": "What is 3 x 4?",
        "options": [{"text": "7"}, {"text": "12"}, {"text": "9"}],
        "answer": "12",
    }
    puzzle_resp = client.post("/api/puzzles", json=puzzle_payload, headers=headers)
    assert puzzle_resp.status_code == 200

    # 4. Create Template
    template_payload = {
        "room_id": room_id,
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
                            "options": ["7", "12", "9"],
                        },
                    }
                ],
            }
        ],
    }
    template_resp = client.post(
        "/api/game-templates", json=template_payload, headers=headers
    )
    print("ERROR RESPONSE:", template_resp.status_code, template_resp.json())
    assert template_resp.status_code == 200
    template = template_resp.json()

    assert template["name"] == "Math Basics Template"
    template_id = template["id"]

    list_resp = client.get("/api/game-templates", headers=headers)
    assert list_resp.status_code == 200
    templates = list_resp.json()

    assert isinstance(templates, list)
    assert any(t["name"] == "Math Basics Template" for t in templates)

    # 1. Get the created template object from the list
    template = next(t for t in templates if t["name"] == "Math Basics Template")

    # 2. Validate template metadata
    assert template["category"] == "Math"
    assert template["level"] == "Difficult"
    assert "backgrounds" in template
    assert len(template["backgrounds"]) == 1

    # 3. Validate background
    bg = template["backgrounds"][0]
    assert bg["scene_name"] == "Math Scene"
    assert bg["image_path"] == image_path
    assert len(bg["hotspots"]) == 1

    # 4. Validate hotspot
    hs = bg["hotspots"][0]
    assert hs["x"] == 0.1
    assert hs["y"] == 0.2
    assert hs["width"] == 0.3
    assert hs["height"] == 0.4
    assert hs["type"] == "puzzle"
    assert "puzzle" in hs

    # 5. Validate puzzle
    pz = hs["puzzle"]
    assert pz["question"] == "What is 3 x 4?"
    assert pz["answer"] == "12"
    assert pz["type"] == "multiple_choice"
    assert pz["options"] == ["7", "12", "9"]

    load_resp = client.post(f"/api/game-templates/{template_id}/load", headers=headers)
    assert load_resp.status_code == 200
    room = load_resp.json()
    print("Room Data:", room)
    assert room["name"].startswith("Math Basics Template")
    assert room["description"] == "Room copied from template 1"
    assert room["category"] == "Math"
    assert room["level"] == "Difficult"
    assert room["is_active"] is True

    # 7. Validate creator details
    assert "creator" in room
    assert room["creator"]["email"] == "hello@email.com"
    assert room["creator"]["id"] == user_id

    # 8. Check structure and types
    assert isinstance(room["id"], int)
    assert isinstance(room["created_at"], str)
    assert room["room_code"] is None


def test_delete_game_template():
    user_id, headers = register_and_login_user()

    # 1. Create Room
    room_payload = {
        "name": "Math Room",
        "description": "Math level 6",
        "category": "Math",
        "level": "6",
        "time_limit": 60,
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
            files={"file": ("1.png", f, "image/png")},
        )
    assert bg_resp.status_code == 200
    background_id = bg_resp.json()["background_id"]
    image_path = bg_resp.json()["image_path"]

    client.post(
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
    )

    # 3. Add Puzzle
    puzzle_payload = {
        "room_id": room_id,
        "type": "multiple_choice",
        "question": "What is 3 x 4?",
        "options": [{"text": "7"}, {"text": "12"}, {"text": "9"}],
        "answer": "12",
    }
    puzzle_resp = client.post("/api/puzzles", json=puzzle_payload, headers=headers)
    assert puzzle_resp.status_code == 200

    # 4. Create Template
    template_payload = {
        "room_id": room_id,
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
                            "options": ["7", "12", "9"],
                        },
                    }
                ],
            }
        ],
    }
    template_resp = client.post(
        "/api/game-templates", json=template_payload, headers=headers
    )
    assert template_resp.status_code == 200
    template_id = template_resp.json()["id"]

    # Validate template deletion
    delete_resp = client.delete(f"/api/game-templates/{template_id}", headers=headers)
    assert delete_resp.status_code == 200
    assert delete_resp.json()["message"] == "Game template deleted successfully"

    list_resp = client.get("/api/game-templates", headers=headers)
    assert list_resp.status_code == 200
    templates = list_resp.json()
    assert not any(t["id"] == template_id for t in templates)
