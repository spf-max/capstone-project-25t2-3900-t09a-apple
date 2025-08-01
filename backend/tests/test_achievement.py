import os
import sys

from fastapi.testclient import TestClient

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from io import BytesIO

from backend.database.database import Base, engine
from main import app

client = TestClient(app)

Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)


def get_auth_token(email, password):
    res = client.post("/api/login", json={"email": email, "password": password})
    return res.json()["access_token"]


def setup_room_with_escape(token, educator_email, expected_participants=1):
    # Create room
    room_res = client.post(
        "/api/room",
        json={
            "name": "Test Room",
            "description": "Level Test",
            "time_limit": 300,
            "category": "Test",
            "level": "Medium",
            "expected_participants": expected_participants,
            "backgrounds": [],
            "background_names": {},
            "hotspots_by_bg": {},
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    room_id = room_res.json()["id"]

    # Upload background
    fake_file = BytesIO(b"fake image")
    bg_res = client.post(
        f"/api/room/{room_id}/background",
        files={"file": ("bg.jpg", fake_file, "image/jpeg")},
        data={"scene_name": "Level BG"},
        headers={"Authorization": f"Bearer {token}"},
    )
    background_id = bg_res.json()["background_id"]

    # Add 3 puzzles
    for i in range(3):
        client.post(
            "/api/puzzles",
            json={
                "room_id": room_id,
                "type": "multiple_choice",
                "question": f"Q{i + 1}?",
                "options": [{"text": "A"}, {"text": "B"}, {"text": "C"}, {"text": "D"}],
                "answer": "A",
            },
            headers={"Authorization": f"Bearer {token}"},
        )

    # Add escape hotspot
    client.post(
        "/api/hotspots/batch",
        json=[
            {
                "background_id": background_id,
                "x": 100,
                "y": 100,
                "width": 50,
                "height": 50,
                "type": "escape",
                "required_puzzles": 3,
                "escape_message": "You escaped!",
            }
        ],
        headers={"Authorization": f"Bearer {token}"},
    )

    # Share code
    code_res = client.post(
        f"/api/rooms/{room_id}/share-code", headers={"Authorization": f"Bearer {token}"}
    )
    room_code = code_res.json()["room_code"]
    return room_id, room_code


def simulate_room_completion(
    token, room_id, room_code, attempts=5, puzzles_solved=3, is_finished=True
):
    client.post(
        "/api/rooms/join",
        headers={"Authorization": f"Bearer {token}"},
        json={"room_code": room_code},
    )

    client.put(
        f"/api/room-participation/{room_id}/progress",
        json={
            "attempts": attempts,
            "puzzles_solved": puzzles_solved,
            "is_finished": is_finished,
        },
        headers={"Authorization": f"Bearer {token}"},
    )


def test_user_levels_up():
    # Register educator
    client.post(
        "/api/register",
        json={"name": "Edu", "email": "edu@test.com", "password": "edupass"},
    )
    edu_token = get_auth_token("edu@test.com", "edupass")

    # Register student
    client.post(
        "/api/register",
        json={"name": "Player", "email": "player@test.com", "password": "playpass"},
    )
    student_token = get_auth_token("player@test.com", "playpass")

    room_ids = []
    room_codes = []

    for i in range(4):  # simulate 4 room completions
        room_id, room_code = setup_room_with_escape(edu_token, "edu@test.com")
        room_ids.append(room_id)
        room_codes.append(room_code)

    for i in range(4):
        simulate_room_completion(
            student_token,
            room_ids[i],
            room_codes[i],
            attempts=5,
            puzzles_solved=3,
            is_finished=True,
        )
        user = client.get(
            "/api/users/profile", headers={"Authorization": f"Bearer {student_token}"}
        ).json()

        print("🎯 Final score:", user["total_score"])
        print("🎉 Final level:", user["level"])

        assert user["total_score"] >= 1000 * i
        assert user["level"] >= i
