import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.security import generate_otp, create_access_token, decode_access_token

client = TestClient(app)


def test_health_check():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_otp_request():
    response = client.post("/api/v1/auth/otp/request", json={"phone": "+919876543210"})
    assert response.status_code == 200
    data = response.json()
    assert "mock_otp" in data
    assert data["mock_otp"] == "123456"


def test_otp_verify_flow():
    # Request OTP
    phone = "+919999988888"
    req_resp = client.post("/api/v1/auth/otp/request", json={"phone": phone})
    assert req_resp.status_code == 200
    otp = req_resp.json()["mock_otp"]

    # Verify OTP
    verify_resp = client.post("/api/v1/auth/otp/verify", json={"phone": phone, "otp": otp})
    assert verify_resp.status_code == 200
    data = verify_resp.json()
    assert "access_token" in data
    assert data["user"]["phone"] == phone


def test_jwt_token_encode_decode():
    token = create_access_token(subject="user_123", roles_data={"role_name": "SUPER_ADMIN"})
    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == "user_123"
    assert payload["role_name"] == "SUPER_ADMIN"
