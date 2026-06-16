"""Backend tests for QuestOrDare waitlist API."""
import os
import uuid

import pytest
import requests
from dotenv import load_dotenv

load_dotenv("/app/frontend/.env")

BASE_URL: str = os.environ.get("REACT_APP_BACKEND_URL", "http://localhost:8001").rstrip("/")


@pytest.fixture
def api() -> requests.Session:
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _unique_email() -> str:
    return f"TEST_{uuid.uuid4().hex[:10]}@example.com"


# ----- Health -----
def test_health(api: requests.Session) -> None:
    r = api.get(f"{BASE_URL}/api/health", timeout=10)
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "ok"
    assert data["service"] == "questordare"


# ----- Waitlist create + persistence -----
def test_create_signup_success_and_persistence(api: requests.Session) -> None:
    email: str = _unique_email()
    payload: dict = {"name": "Test User", "email": email, "reason": "I want in"}
    r = api.post(f"{BASE_URL}/api/waitlist", json=payload, timeout=10)
    assert r.status_code == 201, r.text
    data = r.json()
    assert data["email"] == email.lower()
    assert data["name"] == "Test User"
    assert data["reason"] == "I want in"
    assert "createdAt" in data and data["createdAt"]
    assert ("_id" in data) or ("id" in data)


# ----- Count increments -----
def test_count_increments(api: requests.Session) -> None:
    r0 = api.get(f"{BASE_URL}/api/waitlist/count", timeout=10)
    assert r0.status_code == 200
    before: int = r0.json()["count"]
    email: str = _unique_email()
    r1 = api.post(f"{BASE_URL}/api/waitlist", json={"name": "Counter", "email": email}, timeout=10)
    assert r1.status_code == 201
    r2 = api.get(f"{BASE_URL}/api/waitlist/count", timeout=10)
    after: int = r2.json()["count"]
    assert after == before + 1, f"expected {before+1} got {after}"


# ----- Duplicate email -> 409, email normalized lowercase -----
def test_duplicate_email_returns_409_lowercase(api: requests.Session) -> None:
    email: str = _unique_email()
    r1 = api.post(f"{BASE_URL}/api/waitlist", json={"name": "A", "email": email}, timeout=10)
    assert r1.status_code == 201
    r2 = api.post(f"{BASE_URL}/api/waitlist", json={"name": "A2", "email": email.upper()}, timeout=10)
    assert r2.status_code == 409, r2.text


# ----- Invalid email -> 422 -----
def test_invalid_email_returns_422(api: requests.Session) -> None:
    r = api.post(f"{BASE_URL}/api/waitlist", json={"name": "Bob", "email": "not-an-email"}, timeout=10)
    assert r.status_code == 422


# ----- Missing required -> 422 -----
def test_missing_fields_returns_422(api: requests.Session) -> None:
    r = api.post(f"{BASE_URL}/api/waitlist", json={"email": "x@y.com"}, timeout=10)
    assert r.status_code == 422
    r2 = api.post(f"{BASE_URL}/api/waitlist", json={"name": "OnlyName"}, timeout=10)
    assert r2.status_code == 422
    r3 = api.post(f"{BASE_URL}/api/waitlist", json={"name": "", "email": "x@y.com"}, timeout=10)
    assert r3.status_code == 422
