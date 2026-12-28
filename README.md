# DevTrace

Build. Track. Ship.

DevTrace is a local first project management and issue tracking application for individual developers. It runs on your machine using React 19, TypeScript, and Vite on the frontend, paired with FastAPI and transactional local JSON storage on the backend. No external database server or cloud account is required.

## Features & Screenshots

### 1. Dashboard Overview
Summarizes total projects, total issues, in-progress count, and completed count in one view—paired with Recent Projects, Upcoming Deadlines, inline-editable Recent Issues, and an interactive Issue Status donut chart. Supports both light (Pastel-Glass) and dark (Obsidian-Glass) frosted themes with zero flash.

![DevTrace Dashboard](doc/screenshots/dashboard.png)

### 2. Projects & Live Codebase Overview
Create and manage local-first or GitHub-linked projects with computed statuses (`Open`, `In Progress`, `Resolved`), versions, created/due dates, and an automatic **Codebase Overview** scanner that inspects local frontend dependencies, backend dependencies, README outline/content, and LICENSE metadata.

![DevTrace Projects Directory](doc/screenshots/projects.png)

![DevTrace Project Detail — Frontend Codebase Overview](doc/screenshots/project-detail.png)

![DevTrace Project Detail — Backend Codebase Overview](doc/screenshots/project-codebase-backend.png)

![DevTrace Project Detail — README Overview](doc/screenshots/project-codebase-readme.png)

![DevTrace Project Detail — Scoped Issues Tab](doc/screenshots/project-issues.png)

### 3. Issue Tracking & Inline Editing
Full CRUD support for issues with types (`Bug`, `Feature`, `Task`, or custom), priorities (`Low`, `Medium`, `High`), canonical statuses (`Draft`, `In-progress`, `In-review`, `Completed`), search, multi-facet filtering, due dates, and inline table pickers.

![DevTrace Issues List](doc/screenshots/issues.png)

### 4. Issue Detail Workspace
Detailed multi-paragraph descriptions, file & diagram attachments with preview modal, inline metadata controls (`Type`, `Priority`, `Status`, `Notification`), and a fixed-height split **Activity** and **Comments** card with independent vertical scrollbars and newest-first ordering.

![DevTrace Issue Detail Workspace](doc/screenshots/issue-detail.png)

### 5. Notifications Center
In-app notification feed organized by `Today` and `Yesterday` with `All`, `Unread`, `Issues`, and `Projects` tabs, unread badges, and one-click **Mark all as read**.

![DevTrace Notifications Center](doc/screenshots/notifications.png)

### 6. Profile & GitHub Integration
Manage your display name, local avatar, and encrypted GitHub Personal Access Token (masked in API responses and UI) with connection status and one-click verification.

![DevTrace Profile and GitHub Integration](doc/screenshots/profile.png)

### 7. Application Settings
Account info with copy controls, password changes, issue/project notification toggles, and an irreversible Danger Zone with confirmation safeguards.

![DevTrace Settings](doc/screenshots/settings.png)

### 8. Authentication
Split glassmorphism sign-in and registration experience backed by bcrypt password hashing, JWT tokens, and `HttpOnly` session cookies.

![DevTrace Login Screen](doc/screenshots/login.png)

### Additional Highlights
1. **Local-First Storage**: Projects, issues, comments, and user accounts live directly in `backend/data/*.json` with atomic writes—no external database server required.
2. **Clean Empty State**: Fresh installations start completely empty with no demo records (`SEED_DEMO_ON_SIGNUP=false`).
3. **Keyboard-First Navigation**: Global search (`⌘/Ctrl + K`), shortcuts modal (`?`), and quick-create keys (`P` for project, `N` for issue).

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| Frontend | React 19, TypeScript, Vite 6, React Router 7, Lucide React, Soodoh UI, pnpm |
| Backend | Python 3.10+, FastAPI, Uvicorn, Pydantic v2, PyJWT, Bcrypt, Cryptography |
| Storage | Transactional local JSON store (`backend/data/*.json`) |

## Project Structure

```text
DevTrace/
  backend/
    app/
      authentication/   Session cookies, JWT, and password hashing
      database/         Transactional JSON database engine
      models/           User, Project, Issue, and Comment models
      routes/           REST API endpoints
      schemas/          Pydantic request and response schemas
      services/         Auth, ID generator, and local codebase scanner
      main.py           FastAPI application entry point
    data/               Runtime JSON data (git ignored, kept empty)
    .env.example
    requirements.txt
  frontend/
    public/
    src/
      components/       Reusable UI components
      layouts/          App and Auth layouts
      pages/            Dashboard, Projects, Issues, Notifications, Profile, Settings
      services/         API client
      styles/           Design tokens, light and dark themes, layout CSS
    .env.example
    package.json
  devtrace-ui/          Standalone extracted UI component kit and showcase
  doc/                  Architecture, API documentation, and README screenshots
    screenshots/        Captured light-mode desktop UI screenshots (1600×900)
  run.py                Single command launcher for development and production
  README.md
```

## Getting Started

### Prerequisites

1. Python 3.10 or newer
2. Node.js 18 or newer
3. pnpm (`corepack enable` or install from https://pnpm.io)

### 1. Clone the repository

```bash
git clone https://github.com/vaibhavrocxx-coder/devtrace.git
cd devtrace
```

### 2. Backend setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
cd ..
```

On Windows, activate the virtual environment with `.venv\Scripts\activate`. Replace the placeholder values for `JWT_SECRET_KEY` and `ENCRYPTION_KEY` in `backend/.env` before deploying or sharing.

### 3. Frontend setup

```bash
pnpm --dir frontend install
```

### 4. Run the application

Development mode (FastAPI with reload and Vite dev server):

```bash
python3 run.py
```

Production mode (builds `frontend/dist/` and serves the full application from FastAPI):

```bash
pnpm --dir frontend run build
python3 run.py --prod
```

Application URLs once running:

| Service | URL |
| :--- | :--- |
| App (Production) | http://localhost:8000 |
| App (Development) | http://localhost:5173 |
| API Health | http://localhost:8000/api/health |
| Swagger Docs | http://localhost:8000/docs |

## Common Commands

```bash
pnpm --dir frontend run check
pnpm --dir frontend run build
python3 run.py --prod
```

## Local Data and Privacy

DevTrace keeps all workspace data on your local machine:

1. Runtime data files (`backend/data/*.json` and `backend/data/.overview_cache.json`) are excluded in `.gitignore`.
2. To reset your local workspace back to an empty state, stop the server, delete the JSON files in `backend/data/`, and restart the server.
3. Never commit `.env` files, personal tokens, or `backend/data/*.json`.

## License

Personal project. Add your preferred open source license file before public distribution.
