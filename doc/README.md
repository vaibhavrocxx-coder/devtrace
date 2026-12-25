# DevTrace — Project Documentation

> **Tagline:** **BUILD · TRACK · SHIP**  
> **Purpose:** A clean, developer-first project management and issue-tracking platform made for solo developers and small engineering teams.

---

## 1. What is DevTrace?

**DevTrace** is a full-stack web application designed to help developers track their work without bloated enterprise tools. It gives you a fast, distraction-free environment to organize **projects**, manage **issues and bugs**, collaborate with **team members**, write **comments**, and link your **GitHub repositories**.

The user interface follows a **sovereign monochrome design system** (**dark mode** and **light mode**) with crisp typography and subtle status colors.

---

## 2. Core Features

- **Dashboard:**
  - **Quick statistics**: View **Total Projects**, **Total Issues**, **In Progress count**, and **Completed count**.
  - **Upcoming Deadlines**: Highlights issues with approaching due dates so you never miss a deadline.
  - **Recent Issues & Recent Projects**: Fast navigation to your latest work.
  - **Interactive Issue Status Donut Chart**: A smooth, anti-aliased vector chart showing the breakdown of **Draft**, **In-progress**, **In-review**, and **Completed** issues with bidirectional hover effects and perfectly aligned columns.

- **Project Management:**
  - Create and manage projects with custom IDs like **`PROJ-7K92`**.
  - Track **project versions**, **descriptions**, and connected **GitHub repository names**.
  - Automatically calculates project status (**Open**, **In Progress**, **Resolved**) based on underlying issues.

- **Issue & Bug Tracking:**
  - Create issues with automatic sequential IDs like **`PROJ-7K92_1`**, **`PROJ-7K92_2`**.
  - Supports **Type** (**Bug**, **Feature**, **Improvement**, **Task**).
  - Supports **Priority** (**Low**, **Medium**, **High**, **Urgent**).
  - Supports **Status** (**Draft**, **In-progress**, **In-review**, **Completed**).
  - Set **Entry Date** and **Due Date**.
  - Fast search by title or description, with filters for type, priority, and project.

- **Project Members & Invitations:**
  - Invite collaborators to projects by **User ID** or **Email**.
  - Invitation status tracking: **`pending`**, **`accepted`**, **`rejected`**.
  - Protected security: Only the **Project Owner** can add or remove members.

- **Issue Comments & Activity:**
  - Discussion thread under each issue.
  - Displays **author name**, **timestamp**, and comment content.

- **Smart Notification Center:**
  - Automatic notifications for **upcoming deadlines**, **assigned issues**, and **project invitations**.
  - Grouped into easy-to-read sections like **Today**, **Yesterday**, and **Earlier**.
  - Filter notifications by **All** or **Unread**.
  - Quick action to **Mark All as Read** or clear individual notifications.

- **GitHub Integration:**
  - Connect your **GitHub username** and **Personal Access Token**.
  - **Tokens are encrypted at rest** using Fernet 128-bit encryption and are **masked** (`ghp_••••••••`) in all API responses.
  - One-click links to view repositories on GitHub.

- **Automatic Demo Workspace on Signup:**
  - When a new developer registers, DevTrace **automatically creates 4 realistic demo projects** (**WalletHub**, **DrewTrace Web**, **TaskFlow**, **Portfolio**) and **12 sample issues** with dummy collaborators, comments, and deadlines.
  - This lets you explore all features immediately without staring at an empty dashboard.

---

## 3. How to Run the Application

The repository includes a single Python launcher script called **`run.py`** that sets up everything automatically (virtual environment, dependencies, database, and dev servers).

### A. Development Mode (Recommended)

Run this command from the root folder:

```bash
python3 run.py
```

**What this does:**
1. Creates a Python virtual environment in **`backend/.venv`** (if not already created).
2. Installs required Python packages from **`backend/requirements.txt`**.
3. Initializes the transactional persistent data store in **`backend/data/`**.
4. Starts the **FastAPI Backend** on **`http://localhost:8000`**.
5. Starts the **Vite Frontend Dev Server** on **`http://localhost:5173`** with hot module replacement (HMR).

### B. Single-Port Production Mode

```bash
python3 run.py --prod
```

**What this does:**
- Compiles the frontend into static files in **`frontend/dist`**.
- Serves both the **React Frontend** and the **FastAPI REST API** together on a single port: **`http://localhost:8000`**.

### C. Run Full Test Suite & Validation

```bash
python3 run.py --check
```

**What this does:**
- Executes the backend **Pytest automated test suite** (7/7 tests).
- Runs the frontend **TypeScript compiler check** (`tsc --noEmit`).
- Builds the frontend **production bundle** with Vite.

---

## 4. Documentation Index

For deeper details, read the dedicated guides inside this **`doc/`** folder:

| Document | Description |
| :--- | :--- |
| **[Architecture & Tech Stack](./ARCHITECTURE_AND_STACK.md)** | Explains the system architecture, frontend and backend libraries, design system, and database ERD. |
| **[Backend Business Logic](./BACKEND_LOGIC.md)** | Deep dive into backend logic: authentication, database models, permissions, ID generation, rate limiting, and demo seeder. |
| **[API Reference](./API_REFERENCE.md)** | Full list of REST API endpoints, request bodies, responses, and HTTP status codes. |

---

## 5. Project Folder Structure

```text
DevTrace/
├── backend/                  # Python FastAPI Backend
│   ├── app/
│   │   ├── authentication/   # JWT tokens, password hashing, and login dependencies
│   │   ├── authorization/    # Project ownership and permission checks
│   │   ├── database/         # SQLAlchemy engine, session maker, and Base model
│   │   ├── integrations/     # GitHub connection and token verification
│   │   ├── middleware/       # Rate limiting and HTTP security headers
│   │   ├── models/           # SQLAlchemy database tables (User, Project, Issue, Comment)
│   │   ├── routes/           # API endpoints (auth, users, projects, issues, dashboard, notifications)
│   │   ├── schemas/          # Pydantic validation models for requests and responses
│   │   ├── services/         # ID generation, demo workspace seeder, auth serialization
│   │   ├── utilities/        # Error handlers and custom exceptions
│   │   ├── config.py         # App configuration and environment variables
│   │   └── main.py           # FastAPI application entrypoint and SPA static server
│   ├── tests/                # Automated pytest test files
│   └── requirements.txt      # Python dependencies
│
├── frontend/                 # React 19 + TypeScript Frontend
│   ├── src/
│   │   ├── components/       # Reusable UI elements (DTButton, DTCard, DTBadge, DTModal, etc.)
│   │   │   ├── feedback/     # Toast notifications, confirmation dialogs, error boundaries
│   │   │   └── ui/           # Buttons, cards, tables, inputs, badges, toggles
│   │   ├── features/         # Global React context providers (AuthContext, ThemeContext)
│   │   ├── layouts/          # TopBar, Sidebar, AppLayout, and AuthLayout
│   │   ├── pages/            # View pages (Dashboard, Projects, Issues, Notifications, Profile, Settings)
│   │   ├── services/         # Axios API client functions
│   │   ├── styles/           # CSS design tokens, animations, layout, and component styles
│   │   ├── App.tsx           # Router configuration and global routes
│   │   └── main.tsx          # React application root mounting
│   ├── package.json          # Node dependencies and scripts
│   ├── vite.config.ts        # Vite configuration and proxy rules
│   └── tsconfig.json         # TypeScript compiler configuration
│
├── doc/                      # Comprehensive project documentation (You are here)
│   ├── README.md             # Overview and Quick Start
│   ├── ARCHITECTURE_AND_STACK.md # Architecture & Tech Stack guide
│   ├── BACKEND_LOGIC.md      # Detailed backend business logic explanation
│   └── API_REFERENCE.md      # REST API endpoints reference
│
├── run.py                    # One-click launcher script for dev, prod, and checks
├── backend/data/             # Transactional JSON storage repository
└── README.md                 # Root repository README
```
