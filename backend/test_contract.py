"""Walks every route in contract order: `pytest -q`."""
import io
import os
import tempfile

os.environ["DATA_DIR"] = tempfile.mkdtemp()

from fastapi.testclient import TestClient  # noqa: E402
from PIL import Image  # noqa: E402

from main import app  # noqa: E402

client = TestClient(app)


def jpeg(name="tomato.jpg"):
    buffer = io.BytesIO()
    Image.new("RGB", (40, 40), "green").save(buffer, "JPEG")
    return {"file": (name, buffer.getvalue(), "image/jpeg")}


def account(email):
    body = {"name": "A", "email": email, "password": "Passw0rd1"}
    token = client.post("/auth/register", json=body).json()["access_token"]
    return body, {"Authorization": f"Bearer {token}"}


def code(response):
    return response.status_code, response.json()["error_code"]


def test_contract():
    body, auth = account("a@example.com")
    assert code(client.post("/auth/register", json=body)) == (409, "EMAIL_ALREADY_EXISTS")
    assert code(client.post("/auth/login", json={**body, "password": "no"})) == (401, "INVALID_CREDENTIALS")
    assert client.post("/auth/login", json=body).json()["token_type"] == "bearer"
    assert code(client.get("/users/me")) == (401, "NOT_AUTHENTICATED")
    assert code(client.get("/users/me", headers={"Authorization": "Bearer x.é".encode()})) == (401, "NOT_AUTHENTICATED")

    me = client.get("/users/me", headers=auth).json()
    assert me["profile_photo_url"] is None and me["phone"] is None and "password" not in me
    assert client.put("/users/me", headers=auth, json={"preferred_crops": ["Corn", "Corn"]}).json()["preferred_crops"] == ["Corn"]
    assert code(client.put("/users/me", headers=auth, json={"name": " "})) == (422, "VALIDATION_ERROR")
    assert client.post("/users/me/photo", headers=auth, files=jpeg()).json()["profile_photo_url"].startswith("http")
    assert client.get("/users/me/stats", headers=auth).json()["total_scans"] == 0

    result = client.post("/predict", headers=auth, files=jpeg()).json()
    assert 0 <= result["confidence"] <= 1 and isinstance(result["disease_info"]["symptoms"], list)
    assert code(client.post("/predict", headers=auth)) == (422, "FILE_REQUIRED")
    bad = {"file": ("a.txt", b"x", "text/plain")}
    assert code(client.post("/predict", headers=auth, files=bad)) == (415, "UNSUPPORTED_MEDIA_TYPE")
    broken = {"file": ("a.jpg", b"x", "image/jpeg")}
    assert code(client.post("/predict", headers=auth, files=broken)) == (422, "INVALID_IMAGE")

    page = client.get("/predictions/history?page=1&page_size=10&crop=tomato&sort_by=confidence&sort_order=asc", headers=auth).json()
    assert (page["total"], page["total_pages"]) == (1, 1)
    assert code(client.get("/predictions/history?sort_by=id", headers=auth)) == (422, "VALIDATION_ERROR")

    url = f"/predictions/{result['id']}"
    _, other = account("b@example.com")
    assert code(client.get(url, headers=other)) == (404, "PREDICTION_NOT_FOUND")
    assert client.post(f"{url}/feedback", headers=auth, json={"is_correct": True}).status_code == 200
    assert code(client.post(f"{url}/feedback", headers=auth, json={"is_correct": True})) == (409, "FEEDBACK_ALREADY_EXISTS")
    assert len(client.get("/diseases").json()) == 8

    preflight = client.options("/users/me", headers={
        "Origin": "http://localhost:5173", "Access-Control-Request-Method": "PUT",
        "Access-Control-Request-Headers": "authorization,content-type"})
    assert preflight.headers["access-control-allow-origin"] == "http://localhost:5173"
