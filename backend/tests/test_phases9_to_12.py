from fastapi.testclient import TestClient
from app.main import app


def test_comments_github_notifications_and_settings():
    with TestClient(app) as client:
        # 1. Register user and configure profile + GitHub
        reg = client.post(
            "/api/auth/register",
            json={
                "user_id": "vaibhav_dev",
                "email_id": "vaibhav_dev@example.com",
                "password": "InitialPassword123!",
            },
        )
        assert reg.status_code == 201
        token = reg.json()["token"]
        headers = {"Authorization": f"Bearer {token}"}
        client.cookies.clear()

        prof = client.put(
            "/api/users/profile",
            headers=headers,
            json={
                "name": "Vaibhav S",
                "gituser_name": "vaibhav-gh",
                "git_token": "ghp_superSecretToken999999",
            },
        )
        assert prof.status_code == 200
        assert "ghp_superSecretToken999999" not in str(prof.json())

        # 2. Verify GitHub connection (Phase 10)
        gh_verify = client.post("/api/users/github/verify", headers=headers)
        assert gh_verify.status_code == 200
        assert gh_verify.json()["connected"] is True
        assert "ghp_superSecretToken999999" not in str(gh_verify.json())

        # Test GET /api/users/github/token
        gh_tok = client.get("/api/users/github/token", headers=headers)
        assert gh_tok.status_code == 200
        assert gh_tok.json()["git_token"] == "ghp_superSecretToken999999"
        assert gh_tok.json()["has_token"] is True

        # 3. Create project & verify /api/projects/{id}/github
        proj = client.post(
            "/api/projects",
            headers=headers,
            json={
                "project_name": "DevTrace Core",
                "project_description": "Core platform repository",
                "version": "v1.2.0",
                "github_repo_name": "devtrace-core",
            },
        ).json()
        project_id = proj["project_id"]

        proj_gh = client.get(f"/api/projects/{project_id}/github", headers=headers)
        assert proj_gh.status_code == 200
        assert proj_gh.json()["connected"] is True
        assert proj_gh.json()["github_repo_name"] == "devtrace-core"
        assert proj_gh.json()["gituser_name"] == "vaibhav-gh"
        assert "ghp_superSecretToken999999" not in str(proj_gh.json())

        # 4. Create an issue and add comments (Phase 9)
        iss = client.post(
            "/api/issues",
            headers=headers,
            json={
                "project_id": project_id,
                "type": "Feature",
                "title": "Implement comment engine",
                "description": "Comments under issues.",
                "priority": "High",
                "status": "In Progress",
                "entry_date": "2026-09-29",
                "due_date": "2026-09-30",
                "notification": True,
            },
        ).json()
        issue_id = iss["issue_id"]

        c1 = client.post(
            f"/api/issues/{issue_id}/comments",
            headers=headers,
            json={"content": "Started working on the comment API."},
        )
        assert c1.status_code == 201
        comment_id = c1.json()["comment_id"]
        assert c1.json()["content"] == "Started working on the comment API."
        assert c1.json()["author_name"] == "Vaibhav S"

        c_list = client.get(f"/api/issues/{issue_id}/comments", headers=headers)
        assert c_list.status_code == 200
        assert len(c_list.json()) == 1

        # 5. Check Notifications (Phase 11)
        notifs = client.get("/api/notifications", headers=headers)
        assert notifs.status_code == 200
        notif_data = notifs.json()
        assert notif_data["total_count"] >= 3  # new_issue, status, comment, upcoming_due_date
        assert notif_data["unread_count"] == notif_data["total_count"]

        first_notif_id = notif_data["items"][0]["id"]
        client.post(f"/api/notifications/{first_notif_id}/read", headers=headers)

        after_one = client.get("/api/notifications?filter=unread", headers=headers).json()
        assert after_one["unread_count"] == notif_data["total_count"] - 1

        client.post("/api/notifications/read-all", headers=headers)
        after_all = client.get("/api/notifications", headers=headers).json()
        assert after_all["unread_count"] == 0

        # 6. Delete comment
        del_c = client.delete(
            f"/api/issues/{issue_id}/comments/{comment_id}", headers=headers
        )
        assert del_c.status_code == 200

        # 7. Settings: notification toggles & password change (Phase 12)
        settings_res = client.put(
            "/api/users/settings",
            headers=headers,
            json={"issue_notifications": False, "project_notifications": True},
        )
        assert settings_res.status_code == 200
        assert settings_res.json()["issue_notifications"] is False

        pwd_res = client.put(
            "/api/users/password",
            headers=headers,
            json={
                "current_password": "InitialPassword123!",
                "new_password": "UpdatedPassword456!",
                "confirm_new_password": "UpdatedPassword456!",
            },
        )
        assert pwd_res.status_code == 200

        # 8. Disconnect GitHub
        disc_gh = client.delete("/api/users/github", headers=headers)
        assert disc_gh.status_code == 200
        assert disc_gh.json()["github"]["has_git_token"] is False

        gh_tok_disc = client.get("/api/users/github/token", headers=headers)
        assert gh_tok_disc.status_code == 200
        assert gh_tok_disc.json()["git_token"] == ""
        assert gh_tok_disc.json()["has_token"] is False

        # 9. Delete Account
        del_acc = client.delete("/api/users/account", headers=headers)
        assert del_acc.status_code == 200

        me_after = client.get("/api/auth/me", headers=headers)
        assert me_after.status_code == 401
