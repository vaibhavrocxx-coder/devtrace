import json
from pathlib import Path
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_optional_github_repo_and_local_project_flow():
    # 1. Register a test user
    reg = client.post(
        "/api/auth/register",
        json={
            "user_id": "overview_user",
            "email_id": "overview_user@devtrace.internal",
            "password": "Password123!",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Create project WITHOUT github_repo_name (Local Only project)
    # This verifies the user's requirement: project doesn't have to be uploaded to GitHub
    r_create = client.post(
        "/api/projects",
        headers=headers,
        json={
            "project_name": "Local Only AI Workspace",
            "project_description": "A purely local project not yet on GitHub",
            "version": "v1.0.0",
            "github_repo_name": "",  # Empty!
            "local_path": str(Path(".").resolve()),
        },
    )
    assert r_create.status_code == 201
    proj_data = r_create.json()
    project_id = proj_data["project_id"]
    assert proj_data["local_path"] == str(Path(".").resolve())
    assert proj_data["github"]["connected"] is False

    # 3. Request Dynamic Project Overview
    r_overview = client.get(f"/api/projects/{project_id}/overview", headers=headers)
    assert r_overview.status_code == 200
    ov = r_overview.json()

    # Verify architecture classification
    assert ov["project_id"] == project_id
    assert ov["architecture_type"] in ("fullstack", "frontend", "backend")
    assert ov["local_path_valid"] is True

    # Verify Frontend inspection detected React & Vite in DevTrace
    fe = ov["frontend"]
    assert fe["has_frontend"] is True
    assert fe["folder_path"] == "frontend"
    assert "React" in fe["framework"]
    assert "Vite" in fe["build_tool"]
    assert fe["is_typescript"] is True
    assert fe["package_count"] > 0

    # Verify Backend inspection detected Python & FastAPI
    be = ov["backend"]
    assert be["primary_language"] == "Python"
    assert be["framework"] == "FastAPI"

    # Verify README was detected locally
    readme = ov["readme"]
    assert readme["found"] is True
    assert readme["file_name"] == "README.md"
    assert readme["source"] == "local"
    assert len(readme["headings"]) > 0

    # Verify Versioning shows Local Only / Not on GitHub
    ver = ov["versioning"]
    assert ver["sync_status"] == "local_only"
    assert "Local Only" in ver["status_label"]

    # 4. Test detect-local endpoint
    r_detect = client.post(
        "/api/projects/detect-local",
        headers=headers,
        json={"path": str(Path(".").resolve())},
    )
    assert r_detect.status_code == 200
    det = r_detect.json()
    assert det["valid"] is True
    assert det["is_git_repo"] is True
    assert det["branch"] == "master"

    # 5. Test update repo-config to link a remote repo
    r_config = client.put(
        f"/api/projects/{project_id}/repo-config",
        headers=headers,
        json={
            "github_repo_name": "https://github.com/dexy/DevTrace.git",
            "local_path": str(Path(".").resolve()),
        },
    )
    assert r_config.status_code == 200
    updated_proj = r_config.json()
    assert updated_proj["github_repo_name"] == "https://github.com/dexy/DevTrace.git"

    # 6. Test sync-overview
    r_sync = client.post(f"/api/projects/{project_id}/sync-overview", headers=headers)
    assert r_sync.status_code == 200
    synced_ov = r_sync.json()
    assert synced_ov["project_id"] == project_id


def test_connected_github_repo_overview_details_readme_license():
    reg = client.post(
        "/api/auth/register",
        json={
            "user_id": "gh_test_user",
            "email_id": "gh_test_user@devtrace.internal",
            "password": "Password123!",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Create project connected to public repository
    r_create = client.post(
        "/api/projects",
        headers=headers,
        json={
            "project_name": "Public Repo Test",
            "project_description": "Project connected to a public GitHub repo",
            "version": "1.0.0",
            "github_repo_name": "https://github.com/vaibhavrocxx-coder/unlim5g",
        },
    )
    assert r_create.status_code == 201
    proj_data = r_create.json()
    proj_id = proj_data["project_id"]
    assert proj_data["github"]["connected"] is True

    # Request dynamic overview
    r_ov = client.get(f"/api/projects/{proj_id}/overview", headers=headers)
    assert r_ov.status_code == 200
    ov = r_ov.json()

    # Verify repository details
    assert ov["remote_git"]["connected"] is True
    assert ov["remote_git"]["repo"] == "unlim5g"
    assert "vaibhavrocxx-coder/unlim5g" in ov["remote_git"]["repository_url"]

    # Verify README from connected GitHub repo
    assert ov["readme"]["found"] is True
    assert len(ov["readme"]["content"]) > 0
    assert len(ov["readme"]["headings"]) > 0

    # Verify software license from connected GitHub repo
    assert ov["license"]["found"] is True
    assert ov["license"]["spdx_id"] == "MIT"

    # Verify sync-overview
    r_sync = client.post(f"/api/projects/{proj_id}/sync-overview", headers=headers)
    assert r_sync.status_code == 200
    assert r_sync.json()["remote_git"]["connected"] is True
    assert r_sync.json()["readme"]["found"] is True
    assert r_sync.json()["license"]["found"] is True
