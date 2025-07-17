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