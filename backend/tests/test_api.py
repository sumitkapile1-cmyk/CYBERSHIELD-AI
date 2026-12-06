"""CYBERSHIELD AI Backend Test Suite."""
import os
import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("MONGODB_DB_NAME", "cybershield_ai_test")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-automated-pytest-only-1234567890")
os.environ.setdefault("SEED_ADMIN_EMAIL", "admin@example.com")
os.environ.setdefault("SEED_ADMIN_PASSWORD", "AdminCyber#2026")

from app.core.config import get_settings

get_settings.cache_clear()

from app.core.database import db_manager, get_database
from app.main import app


@pytest.fixture(scope="module")
def client():
    if not os.environ.get("ALLOW_INMEMORY_DB"):
        from pymongo import MongoClient
        mc = MongoClient(os.environ.get("MONGODB_URI", "mongodb://127.0.0.1:27017"))
        mc.drop_database("cybershield_ai_test")
        mc.close()
    with TestClient(app) as c:
        yield c
    if db_manager.client is not None:
        db_manager.client.drop_database("cybershield_ai_test")


def test_health_and_database_connectivity(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["database_connected"] is True
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert res.headers.get("referrer-policy") == "strict-origin-when-cross-origin"


def test_register_login_and_auth_protection(client: TestClient):
    # Unauthenticated protected route must reject
    unauth = client.get("/api/v1/scans/history")
    assert unauth.status_code == 401

    # Register user
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Alex Mercer",
            "email": "alex@example.com",
            "password": "StrongPass!2026",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    assert reg.json()["user"]["role"] == "user"
    assert "password_hash" not in reg.json()["user"]

    # Duplicate email conflict
    dup = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Alex Duplicate",
            "email": "alex@example.com",
            "password": "StrongPass!2026",
        },
    )
    assert dup.status_code == 409

    # Login
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "alex@example.com", "password": "StrongPass!2026"},
    )
    assert login.status_code == 200
    assert login.json()["access_token"]

    # Authenticated profile access
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "alex@example.com"


def test_scam_message_detection_accuracy(client: TestClient):
    # Clear phishing message
    scam_res = client.post(
        "/api/v1/scans/scam-message",
        json={
            "channel": "sms",
            "message": "URGENT: Your bank account is suspended! Share your OTP PIN immediately at http://192.168.1.50/kyc-verify.xyz",
        },
    )
    assert scam_res.status_code == 200
    scam_data = scam_res.json()
    assert scam_data["risk_score"] >= 55
    assert scam_data["risk_level"] in ("High", "Critical")
    assert scam_data["is_suspicious"] is True
    assert len(scam_data["findings"]) >= 2

    # Benign message
    benign_res = client.post(
        "/api/v1/scans/scam-message",
        json={
            "channel": "email",
            "message": "Hi team, our sprint planning meeting is moved to 4 PM tomorrow. Calendar invite updated.",
        },
    )
    assert benign_res.status_code == 200
    assert benign_res.json()["risk_score"] < 40


def test_url_scanner_never_claims_verified_safe(client: TestClient):
    # Suspicious typosquatting + open redirect
    bad_res = client.post(
        "/api/v1/scans/url",
        json={"url": "http://paypa1-secure.xyz/login?redirect=https://evil.top"},
    )
    assert bad_res.status_code == 200
    bad_data = bad_res.json()
    assert bad_data["risk_score"] >= 55
    assert bad_data["is_suspicious"] is True

    # Clean domain must be labeled inconclusive / not verified safe
    clean_res = client.post(
        "/api/v1/scans/url",
        json={"url": "https://example.com/about"},
    )
    assert clean_res.status_code == 200
    clean_data = clean_res.json()
    assert "verified safe" not in clean_data["verdict_label"].lower() or "not verified safe" in clean_data["verdict_label"].lower()
    assert clean_data["inconclusive_notice"] is not None

    # Dangerous javascript URI rejected
    js_res = client.post(
        "/api/v1/scans/url",
        json={"url": "javascript:alert(1)"},
    )
    assert js_res.status_code == 422


def test_phishing_detector(client: TestClient):
    res = client.post(
        "/api/v1/scans/phishing",
        json={
            "domain_or_url": "http://secure-login-apple-verify.xyz/signin",
            "claimed_brand": "Apple",
            "page_title": "Urgent Login - Account Suspended",
            "asks_for_credentials": True,
            "asks_for_otp_or_payment": True,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["risk_score"] >= 70
    assert data["risk_level"] in ("High", "Critical")


def test_password_checker_is_never_persisted(client: TestClient):
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "alex@example.com", "password": "StrongPass!2026"},
    )
    token = login.json()["access_token"]

    weak = client.post("/api/v1/scans/password-check", json={"password": "password123"})
    assert weak.status_code == 200
    assert weak.json()["strength"] == "Weak"

    strong = client.post(
        "/api/v1/scans/password-check",
        json={"password": "C0smic!Lantern#92Meadow$Orbit"},
    )
    assert strong.status_code == 200
    assert strong.json()["strength"] in ("Strong", "Very Strong")

    # Ensure no password appears in scan history
    hist = client.get("/api/v1/scans/history", headers={"Authorization": f"Bearer {token}"})
    assert hist.status_code == 200
    assert "password123" not in hist.text
    assert "C0smic!Lantern#92Meadow$Orbit" not in hist.text


def test_scan_history_isolation_and_dashboard_stats(client: TestClient):
    # User 1 runs a scan
    u1_login = client.post(
        "/api/v1/auth/login",
        json={"email": "alex@example.com", "password": "StrongPass!2026"},
    )
    u1_token = u1_login.json()["access_token"]

    scan_res = client.post(
        "/api/v1/scans/url",
        json={"url": "http://198.51.100.2/login"},
        headers={"Authorization": f"Bearer {u1_token}"},
    )
    assert scan_res.status_code == 200
    scan_id = scan_res.json()["id"]
    assert scan_id is not None

    # Register User 2 and ensure User 2 cannot access or delete User 1's scan
    u2_reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Samira Rao",
            "email": "samira@example.com",
            "password": "AnotherStrong!2026",
        },
    )
    u2_token = u2_reg.json()["access_token"]
    forbidden_view = client.get(
        f"/api/v1/scans/history/{scan_id}",
        headers={"Authorization": f"Bearer {u2_token}"},
    )
    assert forbidden_view.status_code == 404

    # Dashboard stats for User 1 reflect real DB count
    dash = client.get(
        "/api/v1/scans/dashboard-stats",
        headers={"Authorization": f"Bearer {u1_token}"},
    )
    assert dash.status_code == 200
    assert dash.json()["total_scans"] >= 1
    assert dash.json()["suspicious_urls"] >= 1

    # User 1 deletes their own scan
    del_res = client.delete(
        f"/api/v1/scans/history/{scan_id}",
        headers={"Authorization": f"Bearer {u1_token}"},
    )
    assert del_res.status_code == 200


def test_ai_assistant_fallback_and_awareness_quiz(client: TestClient):
    chat = client.post(
        "/api/v1/assistant/chat",
        json={"message": "How do I spot a phishing email?"},
    )
    assert chat.status_code == 200
    assert "phishing" in chat.json()["reply"].lower()

    articles = client.get("/api/v1/awareness/articles")
    assert articles.status_code == 200
    assert len(articles.json()["items"]) >= 5

    quizzes = client.get("/api/v1/awareness/quizzes")
    assert quizzes.status_code == 200
    quiz = quizzes.json()["items"][0]
    assert "correct_index" not in quiz["questions"][0]

    submit = client.post(
        "/api/v1/awareness/quizzes/submit",
        json={
            "quiz_id": quiz["id"],
            "answers": {"q1": 2, "q2": 1, "q3": 2, "q4": 1, "q5": 2, "q6": 0},
        },
    )
    assert submit.status_code == 200
    assert submit.json()["score_percent"] == 100


def test_admin_permissions_and_routes(client: TestClient):
    # Regular user must be rejected with 403
    user_login = client.post(
        "/api/v1/auth/login",
        json={"email": "alex@example.com", "password": "StrongPass!2026"},
    )
    user_token = user_login.json()["access_token"]
    denied = client.get("/api/v1/admin/overview", headers={"Authorization": f"Bearer {user_token}"})
    assert denied.status_code == 403

    # Seeded admin login
    admin_login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@example.com", "password": "AdminCyber#2026"},
    )
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["access_token"]

    overview = client.get("/api/v1/admin/overview", headers={"Authorization": f"Bearer {admin_token}"})
    assert overview.status_code == 200
    assert overview.json()["total_users"] >= 3

    users = client.get("/api/v1/admin/users", headers={"Authorization": f"Bearer {admin_token}"})
    assert users.status_code == 200
    for u in users.json()["items"]:
        assert "password_hash" not in u

    health = client.get("/api/v1/admin/health", headers={"Authorization": f"Bearer {admin_token}"})
    assert health.status_code == 200
    assert health.json()["database"]["status"] == "connected"

    # Admin create & delete educational article
    created = client.post(
        "/api/v1/admin/articles",
        json={
            "title": "Zero-Day Phishing Defense Guide",
            "category": "phishing",
            "summary": "Practical steps to defend against zero-day phishing links.",
            "content": "Never click unverified links in messages. Always verify domains manually and enable hardware passkeys.",
            "read_time_minutes": 3,
            "key_takeaways": ["Use passkeys", "Verify domains"],
        },
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert created.status_code == 201
    art_id = created.json()["id"]
    deleted = client.delete(
        f"/api/v1/admin/articles/{art_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert deleted.status_code == 200


def test_advanced_url_attack_vectors(client: TestClient):
    punycode = client.post("/api/v1/scans/url", json={"url": "https://xn--pypal-4ve.com/login"})
    assert punycode.status_code == 200
    assert punycode.json()["risk_score"] >= 30

    userinfo = client.post("/api/v1/scans/url", json={"url": "https://google.com@evil-login.xyz/auth"})
    assert userinfo.status_code == 200
    assert userinfo.json()["risk_score"] >= 60
    assert userinfo.json()["risk_level"] in ("High", "Critical")
