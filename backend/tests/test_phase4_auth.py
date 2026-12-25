from fastapi.testclient import TestClient
from app.main import app


def test_registration_profile_setup_login_and_logout():
    with TestClient(app) as client:
        # 1. Register a new user
        reg_res = client.post(
            "/api/auth/register",
            json={
                "user_id": "vaibhav123",
                "email_id": "vaibhav@example.com",
                "password": "StrongPassword123!",
            },
        )
        assert reg_res.status_code == 201
        data = reg_res.json()
        assert data["user"]["user_id"] == "vaibhav123"
        assert data["user"]["email_id"] == "vaibhav@example.com"
        assert data["user"]["profile_completed"] is False
        assert "password" not in str(data)
        assert "password_hash" not in str(data)

        # 2. Duplicate username or email rejected
        dup_res = client.post(
            "/api/auth/register",
            json={
                "user_id": "vaibhav123",
                "email_id": "other@example.com",
                "password": "StrongPassword123!",
            },
        )
        assert dup_res.status_code == 409
        assert "user_id" in dup_res.json()["field_errors"]

        # 3. Profile Setup (updates name and encrypted git_token)
        prof_res = client.put(
            "/api/users/profile",
            json={
                "name": "Vaibhav Sakhare",
                "gituser_name": "vaibhavsakhare",
                "git_token": "ghp_secretToken1234567890",
            },
        )
        assert prof_res.status_code == 200
        prof_data = prof_res.json()
        assert prof_data["name"] == "Vaibhav Sakhare"
        assert prof_data["profile_completed"] is True
        assert prof_data["github"]["gituser_name"] == "vaibhavsakhare"
        assert prof_data["github"]["has_git_token"] is True
        assert prof_data["github"]["git_token_masked"] == "•" * 20
        assert "ghp_secretToken1234567890" not in str(prof_data)

        # 4. Logout
        logout_res = client.post("/api/auth/logout")
        assert logout_res.status_code == 200

        # Verify session is ended
        me_unauth = client.get("/api/auth/me")
        assert me_unauth.status_code == 401

        # 5. Login with user_id
        login_uid = client.post(
            "/api/auth/login",
            json={
                "identifier": "vaibhav123",
                "password": "StrongPassword123!",
                "remember_me": True,
            },
        )
        assert login_uid.status_code == 200
        assert login_uid.json()["user"]["user_id"] == "vaibhav123"

        # 6. Login with email_id
        client.post("/api/auth/logout")
        login_email = client.post(
            "/api/auth/login",
            json={
                "identifier": "vaibhav@example.com",
                "password": "StrongPassword123!",
                "remember_me": False,
            },
        )
        assert login_email.status_code == 200
        assert login_email.json()["user"]["email_id"] == "vaibhav@example.com"

        # 7. Invalid login returns generic "Invalid credentials."
        bad_login = client.post(
            "/api/auth/login",
            json={
                "identifier": "nonexistent_user",
                "password": "WrongPassword123!",
            },
        )
        assert bad_login.status_code == 401
        assert bad_login.json()["message"] == "Invalid credentials."
