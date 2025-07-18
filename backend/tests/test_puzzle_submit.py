import pytest
from fastapi.testclient import TestClient
import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from main import app
from backend.database.database import Base, engine

Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)

def test_submit_correct_answer():
    # Register user
    response = client.post("/api/register", json={
        "name": "student",
        "email": "student@test.com",
        "password": "password123"
    })
    assert response.status_code == 200
    token = response.json()["access_token"]

    # Create test data
    from backend.database.database import SessionLocal, Puzzle, User, Room
    db = SessionLocal()

    user = db.query(User).filter(User.email == "student@test.com").first()

    # Create test room
    test_room = Room(
        name="Test Room",
        description="Test Description",
        category="Math",
        level="Easy",
        creator_id=user.id,
        room_code=None,
        is_active=True
    )
    db.add(test_room)
    db.commit()

    # Create test puzzle
    test_puzzle = Puzzle(
        room_id=test_room.id,
        type="text",
        question="What is 2+2?",
        answer="4",
        options=None
    )
    db.add(test_puzzle)
    db.commit()
    puzzle_id = test_puzzle.id
    db.close()

    # Submit correct answer
    response = client.post(f"/api/puzzles/{puzzle_id}/submit",
        headers={"Authorization": f"Bearer {token}"},
        json={"answer": "4"}
    )

    assert response.status_code == 200
    data = response.json()
    assert data["correct"] == True
    assert data["attempts"] == 1
    assert data["message"] == "Correct! Well done!"
    assert data["is_solved"] == True

def test_submit_incorrect_answer():
    # Register user
    response = client.post("/api/register", json={
        "name": "student2",
        "email": "student2@test.com",
        "password": "password123"
    })
    assert response.status_code == 200
    token = response.json()["access_token"]

    # Create test data
    from backend.database.database import SessionLocal, Puzzle, User, Room
    db = SessionLocal()

    user = db.query(User).filter(User.email == "student2@test.com").first()

    test_room = Room(
        name="Test Room 2",
        description="Test Description",
        category="Math",
        level="Easy",
        creator_id=user.id,
        room_code=None,
        is_active=True
    )
    db.add(test_room)
    db.commit()

    test_puzzle = Puzzle(
        room_id=test_room.id,
        type="text",
        question="What is 3+3?",
        answer="6",
        options=None
    )
    db.add(test_puzzle)
    db.commit()
    puzzle_id = test_puzzle.id
    db.close()

    # Submit incorrect answer
    response = client.post(f"/api/puzzles/{puzzle_id}/submit",
        headers={"Authorization": f"Bearer {token}"},
        json={"answer": "5"}
    )

    assert response.status_code == 200
    data = response.json()
    assert data["correct"] == False
    assert data["attempts"] == 1
    assert data["message"] == "Incorrect, please try again."
    assert data["is_solved"] == False

def test_multiple_attempts():
    # Register user
    response = client.post("/api/register", json={
        "name": "student3",
        "email": "student3@test.com",
        "password": "password123"
    })
    assert response.status_code == 200
    token = response.json()["access_token"]

    # Create test data
    from backend.database.database import SessionLocal, Puzzle, User, Room
    db = SessionLocal()

    user = db.query(User).filter(User.email == "student3@test.com").first()

    test_room = Room(
        name="Test Room 3",
        description="Test Description",
        category="Math",
        level="Easy",
        creator_id=user.id,
        room_code=None,
        is_active=True
    )
    db.add(test_room)
    db.commit()

    test_puzzle = Puzzle(
        room_id=test_room.id,
        type="text",
        question="What is 5+5?",
        answer="10",
        options=None
    )
    db.add(test_puzzle)
    db.commit()
    puzzle_id = test_puzzle.id
    db.close()

    # First incorrect attempt
    response = client.post(f"/api/puzzles/{puzzle_id}/submit",
        headers={"Authorization": f"Bearer {token}"},
        json={"answer": "9"}
    )
    assert response.status_code == 200
    assert response.json()["attempts"] == 1
    assert response.json()["correct"] == False

    # Second incorrect attempt
    response = client.post(f"/api/puzzles/{puzzle_id}/submit",
        headers={"Authorization": f"Bearer {token}"},
        json={"answer": "11"}
    )
    assert response.status_code == 200
    assert response.json()["attempts"] == 2
    assert response.json()["correct"] == False

    # Third correct attempt
    response = client.post(f"/api/puzzles/{puzzle_id}/submit",
        headers={"Authorization": f"Bearer {token}"},
        json={"answer": "10"}
    )
    assert response.status_code == 200
    assert response.json()["attempts"] == 3
    assert response.json()["correct"] == True
    assert response.json()["is_solved"] == True

def test_already_solved():
    # Register user
    response = client.post("/api/register", json={
        "name": "student4",
        "email": "student4@test.com",
        "password": "password123"
    })
    assert response.status_code == 200
    token = response.json()["access_token"]

    # Create test data
    from backend.database.database import SessionLocal, Puzzle, User, Room
    db = SessionLocal()

    user = db.query(User).filter(User.email == "student4@test.com").first()

    test_room = Room(
        name="Test Room 4",
        description="Test Description",
        category="Math",
        level="Easy",
        creator_id=user.id,
        room_code=None,
        is_active=True
    )
    db.add(test_room)
    db.commit()

    test_puzzle = Puzzle(
        room_id=test_room.id,
        type="text",
        question="What is 7+3?",
        answer="10",
        options=None
    )
    db.add(test_puzzle)
    db.commit()
    puzzle_id = test_puzzle.id
    db.close()

    # First submission - correct
    response = client.post(f"/api/puzzles/{puzzle_id}/submit",
        headers={"Authorization": f"Bearer {token}"},
        json={"answer": "10"}
    )
    assert response.status_code == 200
    assert response.json()["correct"] == True

    # Second submission - should return already solved
    response = client.post(f"/api/puzzles/{puzzle_id}/submit",
        headers={"Authorization": f"Bearer {token}"},
        json={"answer": "10"}
    )
    assert response.status_code == 200
    assert response.json()["message"] == "Already solved!"
    assert response.json()["is_solved"] == True

def test_multiple_choice_puzzle():
    # Register user
    response = client.post("/api/register", json={
        "name": "student5",
        "email": "student5@test.com",
        "password": "password123"
    })
    assert response.status_code == 200
    token = response.json()["access_token"]

    # Create test data
    from backend.database.database import SessionLocal, Puzzle, User, Room
    db = SessionLocal()

    user = db.query(User).filter(User.email == "student5@test.com").first()

    test_room = Room(
        name="Test Room 5",
        description="Test Description",
        category="Geography",
        level="Easy",
        creator_id=user.id,
        room_code=None,
        is_active=True
    )
    db.add(test_room)
    db.commit()

    test_puzzle = Puzzle(
        room_id=test_room.id,
        type="multiple_choice",
        question="What is the capital of France?",
        answer="Paris",
        options=[
            {"text": "London", "id": "1"},
            {"text": "Paris", "id": "2"},
            {"text": "Berlin", "id": "3"}
        ]
    )
    db.add(test_puzzle)
    db.commit()
    puzzle_id = test_puzzle.id
    db.close()

    # Submit correct answer
    response = client.post(f"/api/puzzles/{puzzle_id}/submit",
        headers={"Authorization": f"Bearer {token}"},
        json={"answer": "Paris"}
    )
    assert response.status_code == 200
    assert response.json()["correct"] == True

def test_true_false_puzzle():
    # Register user
    response = client.post("/api/register", json={
        "name": "student6",
        "email": "student6@test.com",
        "password": "password123"
    })
    assert response.status_code == 200
    token = response.json()["access_token"]

    # Create test data
    from backend.database.database import SessionLocal, Puzzle, User, Room
    db = SessionLocal()

    user = db.query(User).filter(User.email == "student6@test.com").first()

    test_room = Room(
        name="Test Room 6",
        description="Test Description",
        category="Science",
        level="Easy",
        creator_id=user.id,
        room_code=None,
        is_active=True
    )
    db.add(test_room)
    db.commit()

    test_puzzle = Puzzle(
        room_id=test_room.id,
        type="true_false",
        question="The Earth is round.",
        answer="true",
        options=[
            {"text": "true", "id": "1"},
            {"text": "false", "id": "2"}
        ]
    )
    db.add(test_puzzle)
    db.commit()
    puzzle_id = test_puzzle.id
    db.close()

    # Submit correct answer (case insensitive)
    response = client.post(f"/api/puzzles/{puzzle_id}/submit",
        headers={"Authorization": f"Bearer {token}"},
        json={"answer": "True"}
    )
    assert response.status_code == 200
    assert response.json()["correct"] == True

def test_puzzle_not_found():
    # Register user
    response = client.post("/api/register", json={
        "name": "student7",
        "email": "student7@test.com",
        "password": "password123"
    })
    assert response.status_code == 200
    token = response.json()["access_token"]

    # Submit to non-existent puzzle
    response = client.post("/api/puzzles/99999/submit",
        headers={"Authorization": f"Bearer {token}"},
        json={"answer": "test"}
    )
    assert response.status_code == 404
    assert response.json()["detail"] == "Puzzle not found"

def test_unauthorized_submission():
    # Try to submit without authentication
    response = client.post("/api/puzzles/1/submit",
        json={"answer": "test"}
    )
    assert response.status_code == 401

def test_case_insensitive_text_answer():
    # Register user
    response = client.post("/api/register", json={
        "name": "student8",
        "email": "student8@test.com",
        "password": "password123"
    })
    assert response.status_code == 200
    token = response.json()["access_token"]

    # Create test data
    from backend.database.database import SessionLocal, Puzzle, User, Room
    db = SessionLocal()

    user = db.query(User).filter(User.email == "student8@test.com").first()

    test_room = Room(
        name="Test Room 8",
        description="Test Description",
        category="Geography",
        level="Easy",
        creator_id=user.id,
        room_code=None,
        is_active=True
    )
    db.add(test_room)
    db.commit()

    test_puzzle = Puzzle(
        room_id=test_room.id,
        type="text",
        question="What is the capital of Japan?",
        answer="tokyo",
        options=None
    )
    db.add(test_puzzle)
    db.commit()
    puzzle_id = test_puzzle.id
    db.close()

    # Submit answer with different case and spaces
    response = client.post(f"/api/puzzles/{puzzle_id}/submit",
        headers={"Authorization": f"Bearer {token}"},
        json={"answer": " TOKYO "}
    )
    assert response.status_code == 200
    assert response.json()["correct"] == True