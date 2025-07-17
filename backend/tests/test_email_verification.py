import pytest
from fastapi.testclient import TestClient
import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
from main import app

from backend.database.database import Base, engine
from backend.application.service import generate_reset_token

# Reset the test database
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)

TEST_EMAIL = "testuser@example.com"
NEW_PASSWORD = "newpassword"

def test_list_routes():
    for route in app.routes:
        print("Registered route:", route.path)
        
def test_password_reset_flow():
    res = client.post("/api/register", json={
        "name": "Test User",
        "email": TEST_EMAIL,
        "password": "oldpassword"
    })
    assert res.status_code == 200
    
    # Step 1: Simulate requesting a password reset
    response = client.post("/api/request-password-reset", json={"email": TEST_EMAIL})
    assert response.status_code == 200
    assert "Password reset email sent" in response.json()["message"]

    # Step 2: Simulate backend token generation (what would normally be in the email)
    token = generate_reset_token(TEST_EMAIL)
    assert token is not None

    # Step 3: Submit new password using token
    reset_payload = {
        "token": token,
        "new_password": NEW_PASSWORD
    }
    response = client.post("/api/reset-password", json=reset_payload)
    assert response.status_code == 200
    assert response.json()["message"] == "Password updated successfully."
    
    login_res = client.post("/api/login", json={
        "email": TEST_EMAIL,
        "password": NEW_PASSWORD
    })
    assert login_res.status_code == 200
    assert "access_token" in login_res.json()
    assert "user" in login_res.json()