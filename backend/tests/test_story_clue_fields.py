import os
import pytest
from datetime import datetime, timedelta
from fastapi.testclient import TestClient

os.environ["TESTING"] = "1"

from main import app
from backend.database.database import Base, engine


Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)

@pytest.fixture(scope="module")
def auth_token():

    client.post("/api/register", json={
        "name": "tester",
        "email": "tester@example.com",
        "password": "pass1234"
    })
    r = client.post("/api/login", json={
        "email": "tester@example.com",
        "password": "pass1234"
    })
    return r.json()["access_token"]

@pytest.fixture(scope="module")
def room_id(auth_token):

    r = client.post("/api/room",
        headers={"Authorization": f"Bearer {auth_token}"},
        json={
            "name": "room-for-test",
            "description": "desc",
            "time_limit": 15,
            "category": "chemistry",
            "level": "Easy"
        }
    )
    return r.json()["id"]

def test_story_with_display_name(room_id):

    payload = {
        "room_id": room_id,
        "content": "Once upon a time...",
        "media_url": None,
        "display_name": "Opening Scene"
    }
    r = client.post("/api/stories", json=payload)
    assert r.status_code == 200
    j = r.json()
    assert j["content"] == payload["content"]
    assert j["display_name"] == "Opening Scene"
    assert "id" in j

    # check display_name 
    r2 = client.get(f"/api/rooms/{room_id}/stories")
    assert r2.status_code == 200
    arr = r2.json()
    assert any(s["display_name"] == "Opening Scene" for s in arr)

def test_clue_with_display_and_unlock(room_id):
    # set unlock_time：1 min
    unlock = (datetime.utcnow() + timedelta(minutes=1)).isoformat()
    payload = {
        "room_id": room_id,
        "hotspot_id": None,
        "text": "Look under the mat",
        "media_url": None,
        "display_name": "clue",
        "unlock_time": unlock
    }
    r = client.post("/api/clues", json=payload)
    assert r.status_code == 200
    j = r.json()
    assert j["text"] == payload["text"]
    assert j["display_name"] == "clue"
    
    assert j["unlock_time"].startswith(unlock[:16])

    
    r2 = client.get(f"/api/rooms/{room_id}/clues")
    assert r2.status_code == 200
    arr = r2.json()
    found = False
    for c in arr:
        if c["display_name"] == "clue":
            assert c["unlock_time"].startswith(unlock[:16])
            found = True
    assert found

