import pytest
from fastapi.testclient import TestClient
import sys
import os

from sqlalchemy import text
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
from main import app
from backend.database.database import Base, SessionLocal, engine
import uuid

client = TestClient(app)

# Reset the test database
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)

def setup_module(module):
    db = SessionLocal()
    db.execute(text("DELETE FROM hotspots"))
    db.execute(text("DELETE FROM backgrounds"))
    db.execute(text("DELETE FROM rooms"))
    db.execute(text("DELETE FROM users"))
    db.execute(text("DELETE FROM clues"))
    db.execute(text("DELETE FROM interactions"))
    # Create a dummy user
    db.execute(text("""
        INSERT INTO users (id, name, email, password)
        VALUES (1, 'Test User', 'test@example.com', 'fakepassword')
    """))
    
    db.execute(text("""
        INSERT INTO rooms (id, name, description, category, level, is_active, creator_id)
        VALUES (1, 'Room1', 'Desc', 'Chemistry', 'easy', 1, 1)
    """))

    db.execute(text("""
        INSERT INTO backgrounds (id, room_id, image_path, scene_name)
        VALUES (1, 1, 'uploads/backgrounds/1.png', 'Scene A')
    """))
    db.commit()
    db.close()

# Valid clue test
def test_create_clue():
    room_id = 1
    response = client.post("/api/clues", json={
        "room_id": room_id,
        "title": "clue1",
        "clue_text": "This is a clue",
        "unlock_time": 1
    })
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "clue1"
    assert data["clue_text"] == "This is a clue"
    assert data["unlock_time"] == 1
    assert data["room_id"] == room_id

def test_get_clue():
    response = client.post("/api/clues", json={
        "room_id": 1,
        "title": "clue2",
        "clue_text": "This is clue 2",
        "unlock_time": 2
    })
    assert response.status_code == 200
    clue_id = response.json()["id"]

    response = client.get(f"/api/clues/{clue_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == clue_id
    assert data["title"] == "clue2"
    assert data["clue_text"] == "This is clue 2"

def test_update_clue():
    response = client.post("/api/clues", json={
        "room_id": 1,
        "title": "clue3",
        "clue_text": "This is clue 3",
        "unlock_time": 5
    })
    assert response.status_code == 200
    clue_id = response.json()["id"]

    response = client.put(f"/api/clues/{clue_id}", json={
        "title": "new clue3",
        "clue_text": "This is new clue 3"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "new clue3"
    assert data["clue_text"] == "This is new clue 3"

def test_delete_clue():
    response = client.post("/api/clues", json={
        "room_id": 1,
        "title": "clue4",
        "clue_text": "This is clue 4",
        "unlock_time": 5
    })
    assert response.status_code == 200
    clue_id = response.json()["id"]

    response = client.delete(f"/api/clues/{clue_id}")
    assert response.status_code == 200

    response = client.get(f"/api/clues/{clue_id}")
    assert response.status_code == 404

# Valid clue test
def test_create_interaction():
    response = client.post("/api/interactions", json={
        "room_id": 1,
        "title": "interaction1",
        "interaction_text": "This is an interaction"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "interaction1"
    assert data["interaction_text"] == "This is an interaction"
    assert data["room_id"] == 1

def test_get_interaction():
    response = client.post("/api/interactions", json={
        "room_id": 1,
        "title": "interaction2",
        "interaction_text": "This is interaction 2"
    })
    assert response.status_code == 200
    interaction_id = response.json()["id"]

    response = client.get(f"/api/interactions/{interaction_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == interaction_id
    assert data["title"] == "interaction2"
    assert data["interaction_text"] == "This is interaction 2"
    assert data["room_id"] == 1

def test_update_interaction():
    response = client.post("/api/interactions", json={
        "room_id": 1,
        "title": "interaction3",
        "interaction_text": "This is interaction 3"
    })
    assert response.status_code == 200
    interaction_id = response.json()["id"]

    response = client.put(f"/api/interactions/{interaction_id}", json={
        "title": "new interaction3",
        "interaction_text": "This is new interaction 3"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "new interaction3"
    assert data["interaction_text"] == "This is new interaction 3"

def test_delete_clue():
    response = client.post("/api/interactions", json={
        "room_id": 1,
        "title": "interaction4",
        "interaction_text": "This is interaction 4"
    })
    assert response.status_code == 200
    interaction_id = response.json()["id"]

    response = client.delete(f"/api/interactions/{interaction_id}")
    assert response.status_code == 200

    response = client.get(f"/api/interactions/{interaction_id}")
    assert response.status_code == 404    