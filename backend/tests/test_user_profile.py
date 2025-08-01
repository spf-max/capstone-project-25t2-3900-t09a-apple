import os
import sys

from fastapi.testclient import TestClient

# Ensure the main app is importable
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from backend.database.database import Base, engine
from main import app

# Reset the test database
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)


def get_auth_token(email, password):
    response = client.post("/api/login", json={"email": email, "password": password})
    return response.json()["access_token"]


def test_update_user_profile():
    # Register a user
    client.post(
        "/api/register",
        json={
            "name": "Test User",
            "email": "update@email.com",
            "password": "oldpassword",
        },
    )

    # Get auth token
    token = get_auth_token("update@email.com", "oldpassword")

    # Update name
    response = client.put(
        "/api/users/profile",
        json={"name": "Updated Name"},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Name"
    assert response.json()["email"] == "update@email.com"


def test_change_password_success():
    # Register a user
    client.post(
        "/api/register",
        json={
            "name": "Change Pass",
            "email": "changepass@email.com",
            "password": "oldpass",
        },
    )

    # Get auth token
    token = get_auth_token("changepass@email.com", "oldpass")

    # Change password
    response = client.put(
        "/api/users/change-password",
        json={"old_password": "oldpass", "new_password": "newpass123"},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["message"] == "Password updated successfully"

    # Verify new password works
    login_res = client.post(
        "/api/login", json={"email": "changepass@email.com", "password": "newpass123"}
    )
    assert login_res.status_code == 200
    assert "access_token" in login_res.json()
    assert "user" in login_res.json()


def test_change_password_incorrect_old():
    # Register a user
    client.post(
        "/api/register",
        json={
            "name": "Wrong Old",
            "email": "wrongold@email.com",
            "password": "oldpass",
        },
    )

    # Get auth token
    token = get_auth_token("wrongold@email.com", "oldpass")

    # Try to change password with incorrect old password
    response = client.put(
        "/api/users/change-password",
        json={"old_password": "wrongpass", "new_password": "newpass123"},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Old password is incorrect"


def test_update_user_email_success():
    client.post(
        "/api/register",
        json={"name": "Test User", "email": "old@email.com", "password": "oldpassword"},
    )
    # Get auth token
    token = get_auth_token("old@email.com", "oldpassword")

    # Update email(not registered) and name
    response = client.put(
        "/api/users/profile",
        json={"name": "Updated Name", "email": "new@email.com"},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Name"
    assert response.json()["email"] == "new@email.com"


def test_update_user_email_failed():
    client.post(
        "/api/register",
        json={
            "name": "Test User1",
            "email": "old1@email.com",
            "password": "oldpassword1",
        },
    )
    client.post(
        "/api/register",
        json={
            "name": "Test User2",
            "email": "old2@email.com",
            "password": "oldpassword2",
        },
    )

    # Get auth token
    token = get_auth_token("old1@email.com", "oldpassword1")

    # Update email(not registered) and name
    response = client.put(
        "/api/users/profile",
        json={"name": "Updated Name1", "email": "old2@email.com"},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Email already in use"


def test_get_user_profile():
    # Register a user
    client.post(
        "/api/register",
        json={
            "name": "Get Profile User",
            "email": "getprofile@email.com",
            "password": "testpass",
        },
    )

    # Get auth token
    token = get_auth_token("getprofile@email.com", "testpass")

    # Get user profile
    response = client.get(
        "/api/users/profile", headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Get Profile User"
    assert response.json()["email"] == "getprofile@email.com"
    assert "id" in response.json()
