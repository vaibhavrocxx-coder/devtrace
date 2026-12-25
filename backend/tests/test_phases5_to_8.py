import re
from fastapi.testclient import TestClient
from app.main import app


def test_projects_members_issues_and_authorization():
    with TestClient(app) as client:
        # 1. Register User A (owner), User B (member), User C (outsider)
        res_a = client.post(
            "/api/auth/register",
            json={
                "user_id": "vaibhav",
                "email_id": "vaibhav@example.com",
                "password": "Password123!",
            },
        )
        token_a = res_a.json()["token"]

        res_b = client.post(
            "/api/auth/register",
            json={
                "user_id": "rahul_dev",
                "email_id": "rahul@example.com",
                "password": "Password123!",
            },
        )
        token_b = res_b.json()["token"]
        client.put(
            "/api/users/profile",
            headers={"Authorization": f"Bearer {token_b}"},
            json={"name": "Rahul Sharma"},
        )

        res_c = client.post(
            "/api/auth/register",
            json={
                "user_id": "outsider",
                "email_id": "outsider@example.com",
                "password": "Password123!",
            },
        )
        token_c = res_c.json()["token"]

        headers_a = {"Authorization": f"Bearer {token_a}"}
        headers_b = {"Authorization": f"Bearer {token_b}"}
        headers_c = {"Authorization": f"Bearer {token_c}"}

        # Clear cookies on client so Bearer header controls user identity
        client.cookies.clear()

        # 2. User A creates a project (owner-only)
        create_proj = client.post(
            "/api/projects",
            headers=headers_a,
            json={
                "project_name": "Hotel Management System",
                "project_description": "A web-based hotel management system.",
                "version": "v1.0",
                "github_repo_name": "hotel-management",
            },
        )
        assert create_proj.status_code == 201
        proj_data = create_proj.json()
        project_id = proj_data["project_id"]
        assert re.match(r"^PROJ-[A-Z0-9]{4}$", project_id)
        assert "members" not in proj_data

        # 3. Other users cannot access User A's project
        unauth_c = client.get(f"/api/projects/{project_id}", headers=headers_c)
        assert unauth_c.status_code == 403

        unauth_b = client.get(f"/api/projects/{project_id}", headers=headers_b)
        assert unauth_b.status_code == 403

        # Removed member/invitation endpoints return 404/405
        assert client.get("/api/projects/invitations/me", headers=headers_b).status_code == 404

        # 4. Create issues under the project and verify PROJ-XXXX_1, PROJ-XXXX_2 ID format
        iss1 = client.post(
            "/api/issues",
            headers=headers_a,
            json={
                "project_id": project_id,
                "type": "Bug",
                "title": "Fix login bug",
                "description": "Login page crashes on invalid input.",
                "priority": "High",
                "status": "Open",
                "entry_date": "2026-09-29",
                "due_date": "2026-10-02",
                "notification": True,
            },
        )
        assert iss1.status_code == 201
        iss1_id = iss1.json()["issue_id"]
        assert iss1_id == f"{project_id}_1"

        iss2 = client.post(
            "/api/issues",
            headers=headers_a,
            json={
                "project_id": project_id,
                "type": "Feature",
                "title": "Add room booking module",
                "description": "Booking workflow for hotel rooms.",
                "priority": "Medium",
                "status": "In Progress",
                "entry_date": "2026-09-29",
                "due_date": "2026-10-05",
                "notification": True,
            },
        )
        assert iss2.status_code == 201
        iss2_id = iss2.json()["issue_id"]
        assert iss2_id == f"{project_id}_2"

        # Verify project.issues_id was updated and issue_overview counts are accurate
        proj_after = client.get(f"/api/projects/{project_id}", headers=headers_a).json()
        assert proj_after["issues_id"] == iss2_id
        assert proj_after["issue_overview"]["total_issues"] == 2
        assert proj_after["issue_overview"]["open"] == 1
        assert proj_after["issue_overview"]["in_progress"] == 1

        # 6. Outsider User C cannot read or update User A's issues
        unauth_issue = client.get(f"/api/issues/{iss1_id}", headers=headers_c)
        assert unauth_issue.status_code == 403

        # 6b. Test PATCH endpoint for inline priority and status updates
        patch_res = client.patch(
            f"/api/issues/{iss1_id}",
            headers=headers_a,
            json={"priority": "High", "status": "Completed"},
        )
        assert patch_res.status_code == 200
        patched_data = patch_res.json()
        assert patched_data["priority"] == "High"
        assert patched_data["status"] == "Completed"

        # Outsider User C cannot PATCH issue
        unauth_patch = client.patch(
            f"/api/issues/{iss1_id}",
            headers=headers_c,
            json={"priority": "Low"},
        )
        assert unauth_patch.status_code == 403

        # Re-verify project overview after status update
        proj_recheck = client.get(f"/api/projects/{project_id}", headers=headers_a).json()
        assert proj_recheck["issue_overview"]["completed"] == 1

        # 7. Dashboard returns accurate counts and lists
        dash = client.get("/api/dashboard", headers=headers_a)
        assert dash.status_code == 200
        dash_data = dash.json()
        assert len(dash_data["recent_projects"]) == 1
        assert len(dash_data["recent_issues"]) == 2
        assert dash_data["issue_status"]["Completed"] == 1
