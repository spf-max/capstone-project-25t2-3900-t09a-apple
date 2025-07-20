import pytest
from fastapi.testclient import TestClient
import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
from main import app
from backend.database.database import Base, engine
import uuid

client = TestClient(app)

# Reset the test database
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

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

def create_test_room():
    token = register_and_login_user()
    # Create room with authentication
    response = client.post("/api/room", json={
        "name": "Test Room",
        "description": "Room for puzzle tests",
        "category": "Math",
        "level": "Easy"
    }, headers=token)
    assert response.status_code == 200, response.text
    return response.json()["id"]

def create_background(room_id):
    headers = register_and_login_user()
    room_id = create_test_room()
    with open("backend/tests/assets/1.png", "rb") as f:
        bg_resp = client.post(
            f"/api/room/{room_id}/background",
            headers=headers,
            data={"scene_name": "Math Scene"},
            files={"file": ("1.png", f, "image/png")}
        )
    assert bg_resp.status_code == 200
    return bg_resp.json()["background_id"]

def create_test_hotspot():
    room_id = create_test_room()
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
    print(data)
    assert data["detail"] == "Batch created"
    assert data["count"] == 1
    response = client.get(f"/api/background/{background_id}/hotspots")
    assert response.status_code == 200
    hotspots = response.json()
    assert len(hotspots) == 1
    hotspot_id = hotspots[0]["id"]
    return hotspot_id

# Valid text puzzle test
def test_create_text_puzzle():
    room_id = create_test_room()
    hotspot_id = create_test_hotspot()
    response = client.post("/api/puzzles/", json={
        "type": "text",
        "question": "What is your name?",
        "answer": "Alice",
        "room_id": room_id,
        "hotspot_id": hotspot_id
    })
    assert response.status_code == 200
    data = response.json()
    assert data["type"] == "text"
    assert data["question"] == "What is your name?"
    assert data["answer"] == "Alice"
    assert data["room_id"] == room_id

# Valid multiple choice puzzle test
def test_create_valid_mcq_puzzle():
    room_id = create_test_room()
    hotspot_id = create_test_hotspot()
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
    
def test_invalid_mcq_answer_not_in_options():
    room_id = create_test_room()
    hotspot_id = create_test_hotspot()
    response = client.post("/api/puzzles/", json={
        "type": "multiple_choice",
        "question": "Pick one",
        "options": 
            [{"text": "A"}, {"text": "B"}, {"text": "C"}],
        "answer": "D",
        "room_id": room_id,
        "hotspot_id": hotspot_id
    })
    assert response.status_code == 400
    assert "Answer must be one of the options" in response.json()["detail"]

def test_invalid_mcq_missing_options():
    room_id = create_test_room()
    hotspot_id = create_test_hotspot()
    response = client.post("/api/puzzles/", json={
        "type": "multiple_choice",
        "question": "Choose one",
        "answer": "A",
        "room_id": room_id,
        "hotspot_id": hotspot_id
    })
    assert response.status_code == 400
    assert "Options must be provided" in response.json()["detail"]
    
def test_create_true_false_puzzle():
    room_id = create_test_room()
    hotspot_id = create_test_hotspot()
    response = client.post("api/puzzles/", json={
        "type": "true_false",
        "question": "The Earth is round?",
        "options": [
            {"text": "True"},
            {"text": "False"}
        ],
        "answer": "True",
        "room_id": room_id,
        "hotspot_id": hotspot_id
    })
    assert response.status_code == 200
    assert response.json()["answer"] == "True"
    
def test_invalid_puzzle_type():
    room_id = create_test_room()
    hotspot_id = create_test_hotspot()
    response = client.post("/api/puzzles/", json={
        "type": "image_choice",  # not allowed
        "question": "Pick the image",
        "answer": "img_1",
        "room_id": room_id,
        "hotspot_id": hotspot_id
    })
    assert response.status_code == 400
    assert "Invalid puzzle type" in response.json()["detail"]
    
def test_get_puzzle_by_id():
    room_id = create_test_room()
    hotspot_id = create_test_hotspot()
    create_res = client.post("/api/puzzles/", json={
        "type": "text",
        "question": "Say 'hi'",
        "answer": "hi",
        "room_id": room_id,
        "hotspot_id": hotspot_id
    })
    pid = create_res.json()["id"]

    get_res = client.get(f"/api/puzzles/{pid}")
    assert get_res.status_code == 200
    assert get_res.json()["question"] == "Say 'hi'"
    assert get_res.json()["answer"] == "hi"

def test_update_puzzle_question():
    room_id = create_test_room()
    hotspot_id = create_test_hotspot()
    create_res = client.post("/api/puzzles/", json={
        "type": "text",
        "question": "Old Q",
        "answer": "Old A",
        "room_id": room_id,
        "hotspot_id": hotspot_id
    })
    pid = create_res.json()["id"]

    update_res = client.put(f"/api/puzzles/{pid}", json={
        "question": "New Q",
        "answer": "New A"
    })
    assert update_res.status_code == 200
    assert update_res.json()["question"] == "New Q"
    assert update_res.json()["answer"] == "New A"
    
def test_delete_puzzle():
    room_id = create_test_room()
    hotspot_id = create_test_hotspot()
    create_res = client.post("/api/puzzles/", json={
        "type": "text",
        "question": "To delete",
        "answer": "gone",
        "room_id": room_id,
        "hotspot_id": hotspot_id
    })
    pid = create_res.json()["id"]

    del_res = client.delete(f"/api/puzzles/{pid}")
    assert del_res.status_code == 200

    get_res = client.get(f"/api/puzzles/{pid}")
    assert get_res.status_code == 404
    
def test_update_puzzle_to_MCQ():
    room_id = create_test_room()
    hotspot_id = create_test_hotspot()
    create_res = client.post("/api/puzzles/", json={
        "type": "text",
        "question": "Convert me",
        "answer": "text answer",
        "room_id": room_id,
        "hotspot_id": hotspot_id
    })
    pid = create_res.json()["id"]

    update_res = client.put(f"/api/puzzles/{pid}", json={
        "type": "multiple_choice",
        "question": "New MCQ Q",
        "options": [
            {"text": "A"},
            {"text": "B"},
            {"text": "C"}
        ],
        "answer": "A"
    })
    assert update_res.status_code == 200
    assert update_res.json()["type"] == "multiple_choice"
    assert update_res.json()["question"] == "New MCQ Q"
    assert update_res.json()["answer"] == "A"
    
def test_update_puzzle_to_MCQ_without_options():
    room_id = create_test_room()
    hotspot_id = create_test_hotspot()
    create_res = client.post("/api/puzzles/", json={
        "type": "text",
        "question": "Convert me",
        "answer": "text answer",
        "room_id": room_id,
        "hotspot_id": hotspot_id
    })
    pid = create_res.json()["id"]

    update_res = client.put(f"/api/puzzles/{pid}", json={
        "type": "multiple_choice",
        "question": "New MCQ Q",
        "answer": "A"
    })
    assert update_res.status_code == 400
    assert "Options must be provided" in update_res.json()["detail"]

def test_options_id():
    room_id = create_test_room()
    hotspot_id = create_test_hotspot()
    response = client.post("/api/puzzles/", json={
        "type": "true_false",
        "question": "The Earth is round?",
        "options": [
            {"text": "True"},
            {"text": "False"}
        ],
        "answer": "True",
        "room_id": room_id,
        "hotspot_id": hotspot_id
    })
    
    assert response.status_code == 200, response.json()
    data = response.json()

    option_ids_before = [opt["id"] for opt in data["options"]]
    assert len(option_ids_before) == 2
    for oid in option_ids_before:
        uuid.UUID(oid)

    update_response = client.put(f"/api/puzzles/{data['id']}", json={
        "options": [
            {"text": "A"},
            {"text": "B"},
            {"text": "C"}
        ],
        "answer": "C"
    })
    
    assert update_response.status_code == 200, update_response.json()
    updated_data = update_response.json()

    option_ids_after = [opt["id"] for opt in updated_data["options"]]
    assert len(option_ids_after) == 3

    option_texts = [opt["text"] for opt in updated_data["options"]]
    assert "A" in option_texts and "B" in option_texts and "C" in option_texts
    assert set(option_ids_before).isdisjoint(set(option_ids_after))