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

def setup_module(module):
    db = SessionLocal()
    db.execute(text("DELETE FROM hotspots"))
    db.execute(text("DELETE FROM backgrounds"))
    db.execute(text("DELETE FROM rooms"))
    db.execute(text("DELETE FROM users"))
    # Create a dummy user
    db.execute(text("""
        INSERT INTO users (id, name, email, password)
        VALUES (1, 'Test User', 'test@example.com', 'fakehashedpassword')
    """))
    
    db.execute(text("""
        INSERT INTO rooms (id, name, description, category, level, is_active, creator_id)
        VALUES (1, 'Room One', 'Desc', 'category', 'easy', 1, 1),
               (2, 'Room Two', 'Desc', 'category', 'medium', 1, 1)
    """))

    db.execute(text("""
        INSERT INTO backgrounds (id, room_id, image_path, scene_name)
        VALUES (1, 1, 'uploads/backgrounds/bg1.jpg', 'Scene A'),
               (2, 1, 'uploads/backgrounds/1.png', 'Scene A')     
                    
    """))
    db.commit()
    db.close()

def test_create_hotspots_success():
    response = client.post("/api/hotspots/batch", json=[
        {
            "background_id": 1,
            "x": 0.1,
            "y": 0.2,
            "width": 0.3,
            "height": 0.4,
            "target_room_id": 2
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
    response = client.get("/api/background/1/hotspots")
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