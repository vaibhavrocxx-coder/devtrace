# DevTrace

Build. Track. Ship.

DevTrace is a local first project management and issue tracking application for individual developers. It runs on your machine using React 19, TypeScript, and Vite on the frontend, paired with FastAPI and transactional local JSON storage on the backend. No external database server or cloud account is required.

## Features

1. **Local First Storage**: Projects, issues, comments, and user accounts are stored directly in `backend/data/` as JSON files with atomic writes. All runtime data files are ignored by Git so personal records are never committed.
2. **Dashboard Overview**: Summarizes total projects, total issues, status breakdown, upcoming deadlines, recent projects, and recent issues in one view.
3. **Projects and Codebase Overview**: Create and edit projects with an optional Local Folder Path to scan frontend dependencies, backend dependencies, and README files, plus optional GitHub repository metadata.
4. **Issue Tracking**: Full create, read, update, and delete support for issues with types (Bug, Feature, Task), priorities (Low, Medium, High), statuses (Draft, In progress, In review, Completed), due dates, and notification toggles.
5. **Issue Detail Workspace**: Fixed height split Activity and Comments card with independent vertical scrollbars, newest first ordering, live entry counts, file attachments, and inline editing for type, priority, and status.
6. **Light and Dark Themes**: Minimal frosted glass interface built with Inter Variable typography, monochrome icons, and full light and dark mode support.
7. **Notifications and Profile**: In app notification center (All, Unread, Issues, Projects), user profile management, and application settings.
8. **Clean Empty State**: Fresh installations start completely empty with no demo records (`SEED_DEMO_ON_SIGNUP=false`).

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
  doc/                  Architecture and API documentation
  ref/                  UI reference screenshots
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
