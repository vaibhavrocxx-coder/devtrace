# Backend Business Logic Guide

This document explains the **internal logic of the DevTrace backend**. It breaks down how authentication works, how the database handles information, how security features protect the app, and how each feature processes data behind the scenes.

---

## 1. Server Startup & Database Initialization

When the backend starts up (**`backend/app/main.py`**):

1. **Lifespan Manager**:
   - FastAPI uses an **`@asynccontextmanager`** named **`lifespan`**.
   - During startup, it executes:
     ```python
     Base.metadata.create_all(bind=engine)
     ```
   - **Why this is important:** It automatically creates all required database tables (**`user_info`**, **`project_info`**, **`project_member_info`**, **`issue_info`**, **`comment_info`**) in **`devtrace.db`** if they do not exist yet. You never need to run manual SQL setup scripts.
2. **Middleware Registration**:
   - The server wraps all incoming requests in **Security Headers Middleware**, **Auth Rate Limit Middleware**, and **CORS Middleware**.
3. **Route Registration**:
   - Registers routers for **`auth`**, **`users`**, **`projects`**, **`issues`**, **`dashboard`**, and **`notifications`**.
4. **Single-Port SPA Serving**:
   - If the frontend production build exists in **`frontend/dist`**, FastAPI mounts static assets on **`/assets`** and serves **`index.html`** for all non-API web routes.

---

## 2. Security & Middleware Logic

### A. HTTP Security Headers (**`app/middleware/security.py`**)
Every single HTTP response sent by the backend automatically includes strict security headers:
- **`X-Content-Type-Options: nosniff`**: Prevents browsers from guessing (MIME-sniffing) the content type, preventing malicious script injection.
- **`X-Frame-Options: DENY`**: Protects the application against clickjacking attacks by forbidding other websites from loading DevTrace inside an `<iframe>`.
- **`Referrer-Policy: strict-origin-when-cross-origin`**: Ensures sensitive URLs and query parameters are not leaked to external third-party sites.
- **`Permissions-Policy: geolocation=(), microphone=(), camera=()`**: Completely blocks browser hardware features that DevTrace does not use.

### B. Authentication Rate Limiting (**`InMemoryRateLimiter`**)
To protect against automated brute-force attacks that try to guess user passwords:
- Tracks requests sent to **`POST /api/auth/login`** and **`POST /api/auth/register`**.
- Uses an **in-memory sliding window algorithm** tracking timestamps per client IP.
- **Rule:** A maximum of **25 attempts per 60-second window** is allowed.
- If an attacker exceeds 25 attempts in one minute, the server immediately returns **`HTTP 429 (Too Many Requests)`** with the message:
  > *"Too many authentication attempts. Please try again in a minute."*

### C. Password Hashing (**`app/authentication/security.py`**)
- Passwords are **never stored as plain text**.
- When a user registers or changes their password, DevTrace uses **Bcrypt** with **12 salt rounds**:
  ```python
  salt = bcrypt.gensalt(rounds=12)
  hashed = bcrypt.hashpw(plain_password.encode("utf-8"), salt)
  ```
- **Verification:** When logging in, `bcrypt.checkpw()` safely verifies the candidate password against the stored hash in constant time to prevent timing attacks.

### D. Sensitive Secret Encryption & Masking
- Developers can connect their **GitHub Personal Access Token** (**`git_token`**).
- **At Rest:** Tokens are encrypted in the database using **Fernet symmetric encryption** (128-bit AES in CBC mode with HMAC authentication).
- **In API Responses:** The raw token is **never returned** to the browser. Instead, it is masked as **`ghp_••••••••`** and accompanied by a boolean flag **`has_git_token: true`**.
- This guarantees that tokens cannot be stolen from browser network tabs or server logs.

---

## 3. Authentication & Session Logic

DevTrace supports a **dual authentication strategy**:
1. **`HttpOnly` Cookie (`devtrace_session`)**: Recommended for web browsers to prevent Cross-Site Scripting (XSS) attacks from stealing the token.
2. **`Authorization: Bearer <token>` Header**: Supported for API clients, automated tests, or developer tools.

### How a User Logs In (**`POST /api/auth/login`**):
1. **Lookup**: The backend finds the user by **`email_id`** (case-insensitive).
2. **Password Verification**: Compares the entered password with **`password_hash`**.
3. **Session Generation**:
   - Generates a **JSON Web Token (JWT)** signed with **`JWT_SECRET_KEY`** using algorithm **`HS256`**.
   - **Expiration time**:
     - Standard session: **24 hours**.
     - If the user checked **"Remember Me"**: **30 days**.
   - Token payload:
     ```json
     {
       "sub": "user_id_here",
       "iat": 1728320000,
       "exp": 1728406400,
       "remember": false
     }
     ```
4. **Cookie Attachment**: Sets the **`devtrace_session`** cookie with flags `HttpOnly=True`, `SameSite="Lax"`, `Path="/"`.
5. **Response**: Returns the serialized user profile and the token.

### How Protected Routes Authenticate Requests (**`get_current_user`**):
Whenever an endpoint specifies `current_user: UserInfo = Depends(get_current_user)`:
1. It inspects the **`Authorization`** header for a `Bearer` token.
2. If absent, it reads the **`devtrace_session`** cookie.
3. If neither exists, it raises **`HTTP 401 Unauthorized`**.
4. It decodes the JWT signature and extracts the **`sub`** field (`user_id`).
5. It queries the database for the user. If the user was deleted, it returns **`HTTP 401`**.
6. The active **`UserInfo`** object is injected directly into the route handler.

---

## 4. Automatic Demo Workspace Seeder (**`app/services/demo_seeder.py`**)

When a new user creates an account, DevTrace automatically populates their account with **realistic demo data** if `SEED_DEMO_ON_SIGNUP` is enabled in settings.

### What Gets Created:
1. **4 Collaborators**: Dummy team members (**`Rahul`**, **`Amit`**, **`Priya`**, and **`Sneha`**) are added as users.
2. **4 Realistic Projects**:
   - **`WalletHub`**: Personal finance tracking app.
   - **`DrewTrace Web`**: Developer issue tracking platform.
   - **`TaskFlow`**: Team task and sprint management tool.
   - **`My Portfolio`**: Personal developer portfolio website.
3. **12 Realistic Issues**:
   - Spread across types: **Bug**, **Feature**, **Improvement**, **Task**.
   - Spread across priorities: **Urgent**, **High**, **Medium**, **Low**.
   - Spread across statuses: **Draft**, **In-progress**, **In-review**, **Completed**.
   - Due dates are calculated dynamically relative to the current signup date (e.g., today + 2 days, today + 7 days) so the deadlines always look fresh and active.
4. **Interactive Discussion Comments**: Realistic comments on bugs (e.g., *"Reproduced on Safari mobile, investigating viewport meta"*).
5. **Project Memberships & Invitations**: Sample project memberships and pending invitation requests.

**Why this logic exists:** It eliminates the empty "blank state" problem. New users can immediately test filtering, search, the donut chart, and project management on day one.

---

## 5. Project & Member Management Logic

### A. Project ID Generation (**`app/services/id_generator.py`**)
- Every project has a unique ID in the format **`PROJ-XXXX`** (for example, **`PROJ-7K92`**).
- Uses Python's cryptographically secure **`secrets.choice`** to pick 4 uppercase alphanumeric characters (`A-Z`, `0-9`).
- Verifies against the database to guarantee zero collisions, retrying up to 50 times if a collision ever occurs.

### B. Project Status Calculation
Project status is not manually entered; it is **dynamically calculated** from its issues:
- If **any issue** in the project has status **`In Progress`** -> The project status is **`In Progress`**.
- If **all issues** have status **`Resolved`** or **`Closed`** -> The project status is **`Resolved`**.
- If there are no issues or only open issues -> The project status is **`Open`**.

### C. Access Control & Authorization (**`app/authorization/permissions.py`**)
A user has access to a project if:
1. They are the **project owner** (`project.owner_user_id == current_user.user_id`), **OR**
2. They are an **accepted member** (`ProjectMemberInfo` with `status == 'accepted'`).

**Owner Privileges:**
- Only the **owner** can edit project details, change GitHub repo settings, invite new members, or delete the project.
- Non-owners who attempt administrative changes receive **`HTTP 403 Forbidden`**.

### D. Member Invitation Lifecycle
1. **Invite**: The owner sends an invite specifying `user_id` or `email`.
2. **Pending**: A `ProjectMemberInfo` record is created with `status = "pending"` and a unique secure invitation token.
3. **Accept / Reject**: The invited user can call:
   - `POST /api/projects/{project_id}/invitations/respond` with `{"action": "accept"}` -> status becomes **`accepted`**.
   - `POST /api/projects/{project_id}/invitations/respond` with `{"action": "reject"}` -> status becomes **`rejected`**.

---

## 6. Issue Tracking Logic

### A. Sequential Issue IDs
Issue IDs follow the strict format **`{project_id}_{number}`** (e.g., **`PROJ-7K92_1`**, **`PROJ-7K92_2`**):
1. When creating an issue, the backend queries all existing issue IDs for that project.
2. It parses the numeric suffix after the underscore (`_`).
3. It finds the maximum existing number and increments it by 1 (`max_seq + 1`).
4. This ensures every project has clean, readable issue numbers starting from 1.

### B. Issue Search & Filter Engine
When listing issues (**`GET /api/issues`**):
- **Project Boundary**: Queries only issues inside projects that the current user has permission to see.
- **Search Query (`q`)**: Performs case-insensitive matching against issue **`title`** and **`description`**.
- **Filters**: Supports filtering by **`type`**, **`priority`**, **`status`**, and **`project_id`**.
- **Sorting**: Issues are sorted by `due_date` ascending or `entry_date` descending.

---

## 7. Comments & Activity Timeline

- Anyone with access to a project can post comments on its issues (**`POST /api/issues/{issue_id}/comments`**).
- When a comment is created:
  - It records the **`content`**, the current date/time, and the author's **`user_id`**.
- When serialized for the frontend:
  - It queries the author's display name from `user_info` so the UI shows *"Rahul"* or *"Priya"* instead of an obscure internal ID.

---

## 8. Dashboard Statistics Aggregation Logic

The dashboard endpoint (**`GET /api/dashboard`**) performs fast calculations in a single call:
1. **Accessible Projects**: Identifies all projects owned by the user or where they are an accepted member.
2. **Top Stats**: Computes total project count and total issue count across the workspace.
3. **Issue Status Distribution**:
   - Counts issues in each state: **Draft**, **In-progress**, **In-review**, **Completed**.
   - Passes exact numbers to the frontend for the interactive SVG Donut Chart.
4. **Upcoming Deadlines**:
   - Filters issues where `status` is not resolved or closed.
   - Calculates the remaining days until `due_date` and sorts them closest-to-deadline first.
5. **Recent Issues**: Returns the 4 latest issues created across projects.

---

## 9. Notification Engine Logic

Notifications are dynamically generated and managed in **`backend/app/routes/notifications.py`**:
1. **Upcoming Deadline Alerts**: If an open issue has a due date within the next 7 days and `notification == True`, an urgent alert is generated.
2. **Project Invitations**: If another developer invited you to a project and the status is `pending`, an invitation alert is shown.
3. **Read Status Tracking**:
   - User read states are stored as a JSON list of notification IDs in **`user_info.read_notification_ids`**.
   - Marking a notification as read or clicking **"Mark all as read"** appends the notification IDs to this set without needing a separate notifications table.
4. **Time Grouping**:
   - Dynamically calculates whether an event happened **Today**, **Yesterday**, **2 days ago**, or **Earlier**.
