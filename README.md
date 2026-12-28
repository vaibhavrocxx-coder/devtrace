# DevTrace

Build. Track. Ship.

DevTrace is a local first project management and issue tracking application for individual developers. It runs on your machine using React 19, TypeScript, and Vite on the frontend, paired with FastAPI and transactional local JSON storage on the backend. No external database server or cloud account is required.

## Features & Screenshots

### Core Workspace & Authentication

| Dashboard Overview | Authentication |
| :---: | :---: |
| <img src="doc/screenshots/dashboard.png" alt="DevTrace Dashboard" width="100%" /> | <img src="doc/screenshots/login.png" alt="DevTrace Login Screen" width="100%" /> |
| KPI cards, Recent Projects, Upcoming Deadlines, inline Recent Issues & Issue Status donut chart (light Pastel-Glass & dark Obsidian-Glass themes). | Split glassmorphism sign-in & registration backed by bcrypt password hashing, JWT tokens, and `HttpOnly` session cookies. |

### Projects & Live Codebase Overview

| Projects Directory | Project Detail — Frontend Overview |
| :---: | :---: |
| <img src="doc/screenshots/projects.png" alt="DevTrace Projects Directory" width="100%" /> | <img src="doc/screenshots/project-detail.png" alt="DevTrace Project Detail — Frontend Codebase Overview" width="100%" /> |
| Create and manage local-first or GitHub-linked projects with computed statuses, versions, and target dates. | Automatic **Codebase Overview** scanner detecting local frontend frameworks, build tools, and dependencies. |

| Project Detail — Backend Overview | Project Detail — README Overview |
| :---: | :---: |
| <img src="doc/screenshots/project-codebase-backend.png" alt="DevTrace Project Detail — Backend Codebase Overview" width="100%" /> | <img src="doc/screenshots/project-codebase-readme.png" alt="DevTrace Project Detail — README Overview" width="100%" /> |
| Inspect backend runtime, package manager, framework, and dependency inventory from local project files. | Live parsed README outline, headings, and rendered markdown preview directly inside the project page. |

| Project Scoped Issues | All Issues & Inline Editing |
| :---: | :---: |
| <img src="doc/screenshots/project-issues.png" alt="DevTrace Project Detail — Scoped Issues Tab" width="100%" /> | <img src="doc/screenshots/issues.png" alt="DevTrace Issues List" width="100%" /> |
| View and manage issues scoped to a single project with quick-create actions and status filtering. | Full CRUD with types (`Bug`, `Feature`, `Task`, custom), priorities, canonical statuses (`Draft`, `In-progress`, `In-review`, `Completed`), and inline pickers. |

### Issue Detail, Notifications & Account

| Issue Detail Workspace | Notifications Center |
| :---: | :---: |
| <img src="doc/screenshots/issue-detail.png" alt="DevTrace Issue Detail Workspace" width="100%" /> | <img src="doc/screenshots/notifications.png" alt="DevTrace Notifications Center" width="100%" /> |
| Descriptions, file/diagram attachments with preview, inline metadata controls, delete safeguard, and split **Activity** / **Comments** cards. | In-app feed grouped by `Today` and `Yesterday` with `All`, `Unread`, `Issues`, and `Projects` tabs and one-click **Mark all as read**. |

| Profile & GitHub Integration | Application Settings |
| :---: | :---: |
| <img src="doc/screenshots/profile.png" alt="DevTrace Profile and GitHub Integration" width="100%" /> | <img src="doc/screenshots/settings.png" alt="DevTrace Settings" width="100%" /> |
| Manage display name, local avatar, and Fernet-encrypted GitHub Personal Access Token (masked in API responses; decrypted only on demand). | Account info with copy controls, password changes, notification preference toggles, and Danger Zone deletion safeguards. |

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
