import os
import sys

from fastapi.testclient import TestClient

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
import uuid

from backend.database.database import Base, engine
from main import app

client = TestClient(app)

# Reset the test database
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)


def create_test_room():
    # First register a user with a unique email
    user_id = str(uuid.uuid4())
    response = client.post(
        "/api/register",
        json={
            "name": f"testuser_{user_id[:8]}",
            "email": f"testuser_{user_id[:8]}@example.com",
            "password": "testpass123",
        },
    )
    assert response.status_code == 200, response.text
    token = response.json()["access_token"]

    # Create room with authentication
    response = client.post(
        "/api/room",
        json={
            "name": "Test Room",
            "description": "Room for puzzle tests",
            "category": "Math",
            "level": "Easy",
            "time_limit": 60,
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200, response.text
    return response.json()["id"]


# Valid text puzzle test
def test_create_text_puzzle():
    room_id = create_test_room()
    response = client.post(
        "/api/puzzles/",
        json={
            "type": "text",
            "question": "What is your name?",
            "answer": "Alice",
            "room_id": room_id,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["type"] == "text"
    assert data["question"] == "What is your name?"
    assert data["answer"] == "Alice"
    assert data["room_id"] == room_id


# Valid multiple choice puzzle test
def test_create_valid_mcq_puzzle():
    room_id = create_test_room()
    response = client.post(
        "/api/puzzles/",
        json={
            "type": "multiple_choice",
            "question": "What is the capital of France?",
            "options": [{"text": "Paris"}, {"text": "London"}, {"text": "Rome"}],
            "answer": "Paris",
            "room_id": room_id,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["type"] == "multiple_choice"
    assert data["answer"] == "Paris"


def test_invalid_mcq_answer_not_in_options():
    room_id = create_test_room()
    response = client.post(
        "/api/puzzles/",
        json={
            "type": "multiple_choice",
            "question": "Pick one",
            "options": [{"text": "A"}, {"text": "B"}, {"text": "C"}],
            "answer": "D",
            "room_id": room_id,
        },
    )
    assert response.status_code == 400
    assert "Answer must be one of the options" in response.json()["detail"]


def test_invalid_mcq_missing_options():
    room_id = create_test_room()
    response = client.post(
        "/api/puzzles/",
        json={
            "type": "multiple_choice",
            "question": "Choose one",
            "answer": "A",
            "room_id": room_id,
        },
    )
    assert response.status_code == 400
    assert "Options must be provided" in response.json()["detail"]


def test_create_true_false_puzzle():
    room_id = create_test_room()
    response = client.post(
        "api/puzzles/",
        json={
            "type": "true_false",
            "question": "The Earth is round?",
            "options": [{"text": "True"}, {"text": "False"}],
            "answer": "True",
            "room_id": room_id,
        },
    )
    assert response.status_code == 200
    assert response.json()["answer"] == "True"


def test_invalid_puzzle_type():
    room_id = create_test_room()
    response = client.post(
        "/api/puzzles/",
        json={
            "type": "image_choice",  # not allowed
            "question": "Pick the image",
            "answer": "img_1",
            "room_id": room_id,
        },
    )
    assert response.status_code == 400
    assert "Invalid puzzle type" in response.json()["detail"]


def test_get_puzzle_by_id():
    room_id = create_test_room()
    create_res = client.post(
        "/api/puzzles/",
        json={
            "type": "text",
            "question": "Say 'hi'",
            "answer": "hi",
            "room_id": room_id,
        },
    )
    pid = create_res.json()["id"]

    get_res = client.get(f"/api/puzzles/{pid}")
    assert get_res.status_code == 200
    assert get_res.json()["question"] == "Say 'hi'"
    assert get_res.json()["answer"] == "hi"


def test_update_puzzle_question():
    room_id = create_test_room()
    create_res = client.post(
        "/api/puzzles/",
        json={
            "type": "text",
            "question": "Old Q",
            "answer": "Old A",
            "room_id": room_id,
        },
    )
    pid = create_res.json()["id"]

    update_res = client.put(
        f"/api/puzzles/{pid}", json={"question": "New Q", "answer": "New A"}
    )
    assert update_res.status_code == 200
    assert update_res.json()["question"] == "New Q"
    assert update_res.json()["answer"] == "New A"


def test_delete_puzzle():
    room_id = create_test_room()
    create_res = client.post(
        "/api/puzzles/",
        json={
            "type": "text",
            "question": "To delete",
            "answer": "gone",
            "room_id": room_id,
        },
    )
    pid = create_res.json()["id"]

    del_res = client.delete(f"/api/puzzles/{pid}")
    assert del_res.status_code == 200

    get_res = client.get(f"/api/puzzles/{pid}")
    assert get_res.status_code == 404


def test_update_puzzle_to_MCQ():
    room_id = create_test_room()
    create_res = client.post(
        "/api/puzzles/",
        json={
            "type": "text",
            "question": "Convert me",
            "answer": "text answer",
            "room_id": room_id,
        },
    )
    pid = create_res.json()["id"]

    update_res = client.put(
        f"/api/puzzles/{pid}",
        json={
            "type": "multiple_choice",
            "question": "New MCQ Q",
            "options": [{"text": "A"}, {"text": "B"}, {"text": "C"}],
            "answer": "A",
        },
    )
    assert update_res.status_code == 200
    assert update_res.json()["type"] == "multiple_choice"
    assert update_res.json()["question"] == "New MCQ Q"
    assert update_res.json()["answer"] == "A"


def test_update_puzzle_to_MCQ_without_options():
    room_id = create_test_room()
    create_res = client.post(
        "/api/puzzles/",
        json={
            "type": "text",
            "question": "Convert me",
            "answer": "text answer",
            "room_id": room_id,
        },
    )
    pid = create_res.json()["id"]

    update_res = client.put(
        f"/api/puzzles/{pid}",
        json={"type": "multiple_choice", "question": "New MCQ Q", "answer": "A"},
    )
    assert update_res.status_code == 400
    assert "Options must be provided" in update_res.json()["detail"]


def test_options_id():
    room_id = create_test_room()
    response = client.post(
        "/api/puzzles/",
        json={
            "type": "true_false",
            "question": "The Earth is round?",
            "options": [{"text": "True"}, {"text": "False"}],
            "answer": "True",
            "room_id": room_id,
        },
    )

    assert response.status_code == 200, response.json()
    data = response.json()

    option_ids_before = [opt["id"] for opt in data["options"]]
    assert len(option_ids_before) == 2
    for oid in option_ids_before:
        uuid.UUID(oid)

    update_response = client.put(
        f"/api/puzzles/{data['id']}",
        json={"options": [{"text": "A"}, {"text": "B"}, {"text": "C"}], "answer": "C"},
    )

    assert update_response.status_code == 200, update_response.json()
    updated_data = update_response.json()

    option_ids_after = [opt["id"] for opt in updated_data["options"]]
    assert len(option_ids_after) == 3

    option_texts = [opt["text"] for opt in updated_data["options"]]
    assert "A" in option_texts and "B" in option_texts and "C" in option_texts
    assert set(option_ids_before).isdisjoint(set(option_ids_after))
