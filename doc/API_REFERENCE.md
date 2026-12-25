# API Reference Guide

All API routes start with the prefix **`/api`**. When running locally, the base URL is **`http://localhost:8000`**.

Interactive Swagger documentation is also automatically available in your browser at:
👉 **`http://localhost:8000/docs`**

---

## 1. System Health

### `GET /api/health`
Checks if the backend server is running.
- **Auth Required:** No
- **Response (200 OK):**
  ```json
  {
    "status": "ok",
    "product": "DevTrace",
    "tagline": "BUILD · TRACK · SHIP"
  }
  ```

---

## 2. Authentication Endpoints (`/api/auth`)

### `POST /api/auth/register`
Creates a new developer account.
- **Auth Required:** No (Protected by rate limiting: max 25 req/min).
- **Request Body:**
  ```json
  {
    "user_id": "alex_dev",
    "email_id": "alex@example.com",
    "password": "StrongPassword123"
  }
  ```
- **Response (200 OK):** Returns the user profile, JWT token, and sets the `devtrace_session` cookie.

### `POST /api/auth/login`
Logs in an existing user.
- **Auth Required:** No (Protected by rate limiting: max 25 req/min).
- **Request Body:**
  ```json
  {
    "email_id": "alex@example.com",
    "password": "StrongPassword123",
    "remember_me": false
  }
  ```
- **Response (200 OK):** Returns the user profile and sets the `devtrace_session` cookie.

### `POST /api/auth/logout`
Logs out the current user and clears the session cookie.
- **Auth Required:** Yes
- **Response (200 OK):** `{"message": "Logged out successfully."}`

### `GET /api/auth/me`
Fetches the currently authenticated user's profile.
- **Auth Required:** Yes
- **Response (200 OK):**
  ```json
  {
    "user_id": "alex_dev",
    "email_id": "alex@example.com",
    "name": "Alex",
    "github": {
      "gituser_name": "alex-coder",
      "git_token_masked": "ghp_••••••••",
      "has_git_token": true
    },
    "profile_completed": true
  }
  ```

### `PUT /api/auth/profile-setup`
Completes first-time onboarding by setting the display name and optional GitHub credentials.
- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "name": "Alex Smith",
    "gituser_name": "alex-coder",
    "git_token": "ghp_yourPersonalAccessToken"
  }
  ```

---

## 3. User Settings Endpoints (`/api/users`)

### `PUT /api/users/profile`
Updates user profile information (Name, GitHub username, GitHub token).
- **Auth Required:** Yes

### `PUT /api/users/password`
Changes the account password. Requires providing the current password for verification.
- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "old_password": "CurrentPassword123",
    "new_password": "NewSecretPassword456"
  }
  ```

### `PUT /api/users/notifications`
Toggles notification preferences.
- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "issue_notifications": true,
    "project_notifications": true
  }
  ```

### `DELETE /api/users/git-token`
Removes the stored encrypted GitHub token from the database.
- **Auth Required:** Yes

---

## 4. Projects Endpoints (`/api/projects`)

### `GET /api/projects`
Retrieves all projects owned by the user or where the user is an accepted team member.
- **Auth Required:** Yes
- **Query Parameters:**
  - `status` (optional): Filter by project status (`Open`, `In Progress`, `Resolved`).
  - `search` (optional): Filter by project name or description.

### `POST /api/projects`
Creates a new project with a generated `PROJ-XXXX` ID.
- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "project_name": "WalletHub Mobile",
    "project_description": "Cross-platform mobile finance application.",
    "version": "1.0.0",
    "github_repo_name": "alex-coder/wallethub-mobile"
  }
  ```

### `GET /api/projects/{project_id}`
Returns detailed information for a specific project, including issue summary and member list.
- **Auth Required:** Yes

### `PUT /api/projects/{project_id}`
Updates project title, description, version, or GitHub repo.
- **Auth Required:** Yes (Owner only).

### `DELETE /api/projects/{project_id}`
Deletes a project and all associated issues and comments.
- **Auth Required:** Yes (Owner only).

### `POST /api/projects/{project_id}/members`
Invites a collaborator to the project.
- **Auth Required:** Yes (Owner only).
- **Request Body:**
  ```json
  {
    "user_id_or_email": "rahul_dev"
  }
  ```

### `POST /api/projects/{project_id}/invitations/respond`
Accepts or rejects a project invitation.
- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "action": "accept"
  }
  ```

### `DELETE /api/projects/{project_id}/members/{user_id}`
Removes a collaborator from the project.
- **Auth Required:** Yes (Owner only).

---

## 5. Issues Endpoints (`/api/issues`)

### `GET /api/issues`
Lists issues across all accessible projects.
- **Auth Required:** Yes
- **Query Parameters:**
  - `q`: Search keyword for title and description.
  - `type`: Filter by type (`Bug`, `Feature`, `Improvement`, `Task`).
  - `priority`: Filter by priority (`Low`, `Medium`, `High`, `Urgent`).
  - `status`: Filter by status (`Draft`, `In-progress`, `In-review`, `Completed`).
  - `project_id`: Filter by specific project.

### `POST /api/issues`
Creates a new issue with an automatic sequential ID (e.g. `PROJ-7K92_1`).
- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "project_id": "PROJ-7K92",
    "type": "Bug",
    "title": "Fix crash on payment callback",
    "description": "App closes when receiving async webhook notification.",
    "priority": "Urgent",
    "status": "In-progress",
    "due_date": "2026-10-15",
    "notification": true
  }
  ```

### `GET /api/issues/{issue_id}`
Retrieves issue details along with the full comment thread.
- **Auth Required:** Yes

### `PUT /api/issues/{issue_id}`
Updates an issue (change status, priority, description, or due date).
- **Auth Required:** Yes

### `DELETE /api/issues/{issue_id}`
Deletes an issue and its comments.
- **Auth Required:** Yes

### `POST /api/issues/{issue_id}/comments`
Adds a discussion comment to an issue.
- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "content": "Root cause identified in SSL handshake handler. Preparing patch."
  }
  ```

---

## 6. Dashboard Endpoints (`/api/dashboard`)

### `GET /api/dashboard`
Fetches consolidated statistics for the workspace dashboard in a single call.
- **Auth Required:** Yes
- **Response Structure (200 OK):**
  - `total_projects`: Total number of accessible projects.
  - `total_issues`: Total number of issues across all accessible projects.
  - `issue_status`: Dictionary with counts for `Draft`, `In-progress`, `In-review`, `Completed`.
  - `recent_projects`: Array of the 5 most recently active projects.
  - `recent_issues`: Array of the 4 most recently updated issues.
  - `upcoming_deadlines`: Issues ordered by closest upcoming due date.

---

## 7. Notifications Endpoints (`/api/notifications`)

### `GET /api/notifications`
Returns notifications for the current user grouped by timeline.
- **Auth Required:** Yes
- **Query Parameters:**
  - `filter`: `"all"` or `"unread"`.

### `POST /api/notifications/{notification_id}/read`
Marks a specific notification as read.
- **Auth Required:** Yes

### `POST /api/notifications/read-all`
Marks all active notifications as read.
- **Auth Required:** Yes

### `DELETE /api/notifications`
Clears read notifications.
- **Auth Required:** Yes
