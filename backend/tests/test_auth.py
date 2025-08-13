import os
import sys

from fastapi.testclient import TestClient

from backend.database.database import SessionLocal, get_db

# Ensure the main application is in the path for import
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
from backend.database.database import Base, engine
from main import app

Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)


def override_get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


def test_signup_success():
    response = client.post(
        "/api/register",
        json={
            "name": "testuser",
            "email": "test@email.com",
            "password": "securepass123",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "user" in data
    assert data["user"]["name"] == "testuser"
    assert data["user"]["email"] == "test@email.com"


def test_signup_existing_user():
    # Attempt to sign up with the same username again
    client.post(
        "/api/register",
        json={
            "name": "testuser",
            "email": "test@email.com",
            "password": "securepass123",
        },
    )
    response = client.post(
        "/api/register",
        json={
            "name": "testuser",
            "email": "test@email.com",
            "password": "securepass123",
        },
    )
    assert response.status_code == 400


def test_login_success():
    # Make sure the user exists
    client.post(
        "/api/register",
        json={"name": "loginuser", "email": "hello@email.com", "password": "12345678"},
    )
    response = client.post(
        "/api/login", json={"email": "hello@email.com", "password": "12345678"}
    )
    assert response.status_code == 200
    assert "access_token" in response.json()


def test_login_wrong_password():
    client.post(
        "/api/register",
        json={
            "name": "wrongpassuser",
            "email": "test2@email.com",
            "password": "correctpass",
        },
    )
    response = client.post(
        "/api/login",
        json={
            "name": "wrongpassuser",
            "email": "test2@email.com",
            "password": "wrongpass",
        },
    )
    assert response.status_code == 401


def test_login_nonexistent_user():
    response = client.post(
        "/api/login",
        json={"name": "ghost", "email": "test2@email.com", "password": "doesnotmatter"},
    )
    assert response.status_code == 401
