import json
from fastapi.testclient import TestClient
from app.main import app
from app.middleware.security import rate_limiter

client = TestClient(app)


def test_security_headers_and_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["product"] == "DevTrace"
    assert data["tagline"] == "BUILD · TRACK · SHIP"
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "DENY"
    assert res.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
    assert "geolocation=()" in res.headers.get("Permissions-Policy", "")


def test_secret_masking_and_validation_across_all_endpoints():
    # Register owner
    raw_secret_token = "ghp_SUPER_SECRET_RAW_GITHUB_TOKEN_999"
    r_reg = client.post(
        "/api/auth/register",
        json={
            "user_id": "sec_owner",
            "email_id": "sec_owner@devtrace.io",
            "password": "StrongPassword123!",
        },
    )
    assert r_reg.status_code == 201
    token = r_reg.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Setup profile with raw git_token
    r_prof = client.put(
        "/api/users/profile",
        headers=headers,
        json={
            "name": "Security Owner",
            "gituser_name": "sec-owner-gh",
            "git_token": raw_secret_token,
        },
    )
    assert r_prof.status_code == 200

    # Register member so an invitation token is generated in DB
    client.post(
        "/api/auth/register",
        json={
            "user_id": "sec_member",
            "email_id": "sec_member@devtrace.io",
            "password": "StrongPassword123!",
        },
    )

    # Create project with invited member
    r_proj = client.post(
        "/api/projects",
        headers=headers,
        json={
            "project_name": "Security Audit Project",
            "project_description": "Testing zero secret leakage",
            "version": "1.0.0",
            "github_repo_name": "sec-owner-gh/devtrace-sec",
            "member_usernames": ["sec_member"],
        },
    )
    assert r_proj.status_code == 201
    project_id = r_proj.json()["project_id"]

    # Validate issue creation rejects invalid date order (due_date < entry_date)
    r_bad_issue = client.post(
        "/api/issues",
        headers=headers,
        json={
            "project_id": project_id,
            "type": "Bug",
            "title": "Invalid Date Issue",
            "description": "Should fail date validation",
            "priority": "High",
            "status": "Open",
            "entry_date": "2026-10-10",
            "due_date": "2026-10-01",
            "notification": True,
        },
    )
    assert r_bad_issue.status_code in (400, 422)
    assert "message" in r_bad_issue.json()

    # Create valid issue and comment
    r_issue = client.post(
        "/api/issues",
        headers=headers,
        json={
            "project_id": project_id,
            "type": "Feature",
            "title": "Hardened Endpoint Verification",
            "description": "Ensure no sensitive fields leak",
            "priority": "High",
            "status": "In Progress",
            "entry_date": "2026-10-01",
            "due_date": "2026-10-15",
            "notification": True,
        },
    )
    assert r_issue.status_code == 201
    issue_id = r_issue.json()["issue_id"]

    client.post(
        f"/api/issues/{issue_id}/comments",
        headers=headers,
        json={"content": "Security audit comment check"},
    )

    # Fetch all primary endpoints and assert zero secret leakage
    endpoints = [
        "/api/auth/me",
        "/api/projects",
        f"/api/projects/{project_id}",
        "/api/issues",
        f"/api/issues/{issue_id}",
        "/api/dashboard",
        "/api/notifications",
    ]
    for ep in endpoints:
        resp = client.get(ep, headers=headers)
        assert resp.status_code == 200
        raw_text = json.dumps(resp.json())
        assert "password_hash" not in raw_text
        assert "invitation_token" not in raw_text
        assert raw_secret_token not in raw_text


def test_auth_rate_limiting():
    rate_limiter.reset()
    for _ in range(25):
        res = client.post(
            "/api/auth/login",
            json={"identifier": "nonexistent", "password": "wrongpassword"},
        )
        assert res.status_code == 401

    # 26th request within window must be rate-limited with 429
    blocked = client.post(
        "/api/auth/login",
        json={"identifier": "nonexistent", "password": "wrongpassword"},
    )
    assert blocked.status_code == 429
    assert blocked.json()["error"] is True
    rate_limiter.reset()


def test_auto_seed_demo_workspace_on_signup(monkeypatch):
    from app.config import settings

    monkeypatch.setattr(settings, "SEED_DEMO_ON_SIGNUP", True)
    reg = client.post(
        "/api/auth/register",
        json={
            "user_id": "fresh_signup_user",
            "email_id": "fresh_signup_user@devtrace.io",
            "password": "Password123",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Verify 5 demo projects are seeded
    projs_res = client.get("/api/projects", headers=headers)
    assert projs_res.status_code == 200
    projs = projs_res.json()
    assert len(projs) == 5

    # Verify 15 demo issues are seeded across Open, In Progress, Resolved, Closed
    issues_res = client.get("/api/issues", headers=headers)
    assert issues_res.status_code == 200
    issues = issues_res.json()
    assert len(issues) == 15

    # Verify dashboard summary & notifications include demo data and pending invitation
    dash_res = client.get("/api/dashboard", headers=headers)
    assert dash_res.status_code == 200
    dash = dash_res.json()
    assert len(dash["recent_projects"]) == 5
    assert sum(dash["issue_status"].values()) == 15
    assert len(dash["upcoming_deadlines"]) > 0

    notif_res = client.get("/api/notifications", headers=headers)
    assert notif_res.status_code == 200
    notifs = notif_res.json()
    assert notifs["total_count"] > 0
    assert not any(n["event_type"] == "project_invitation" for n in notifs["items"])

