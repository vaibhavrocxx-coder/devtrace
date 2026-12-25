# Architecture & Tech Stack

This document explains how **DevTrace** is built, how the different parts communicate with each other, and why each technology in the stack was selected.

---

## 1. High-Level System Architecture

DevTrace follows a clean **Client-Server Architecture**:

```text
┌─────────────────────────────────────────────────────────────┐
│                       USER BROWSER                          │
│                                                             │
│   React 19 Single Page Application (SPA)                    │
│   ├── UI Components (Soodoh UI + Lucide Icons)              │
│   ├── State Managers (AuthContext, ThemeContext)            │
│   └── API Client (Axios with withCredentials = true)        │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               │ HTTP / JSON REST Calls
                               │ (Port 5173 -> Port 8000 via Proxy)
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                    FASTAPI BACKEND                          │
│                                                             │
│   ├── Security Headers Middleware (nosniff, DENY)           │
│   ├── Rate Limiting Middleware (25 requests / min on auth)  │
│   ├── Authentication Layer (JWT + HttpOnly Cookies)         │
│   ├── REST Routers (auth, projects, issues, notifications)  │
│   ├── Business Services (ID Generator, Demo Seeder)         │
│   └── Data Validation Layer (Pydantic v2 Schemas)           │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               │ SQLAlchemy 2.0 ORM Queries
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                   SQLITE DATABASE                           │
│                                                             │
│   devtrace.db                                               │
│   ├── user_info                                             │
│   ├── project_info                                          │
│   ├── project_member_info                                   │
│   ├── issue_info                                            │
│   └── comment_info                                          │
└─────────────────────────────────────────────────────────────┘
```

### Communication Flow:
1. The **React frontend** sends HTTP requests to the **FastAPI backend** using **Axios**.
2. All requests include either an **`HttpOnly` session cookie** or a **`Bearer` token header** for authentication.
3. The **FastAPI backend** passes requests through security and rate-limiting middleware, checks user authorization, and processes the business logic.
4. The backend interacts with the **SQLite database** using **SQLAlchemy 2.0 ORM**.
5. The response is returned as clean **JSON** to the frontend, which updates the UI smoothly without reloading the browser page.

---

## 2. Tech Stack Overview

### A. Frontend Stack

| Technology | Purpose | Why We Chose It |
| :--- | :--- | :--- |
| **React 19** | Core UI Library | The latest version of React offers optimal rendering performance, better concurrent features, and modern hook support. |
| **TypeScript** | Type Safety | Catch errors at compile time rather than during runtime. Provides full autocompletion across API contracts and UI props. |
| **Vite** | Build Tool & Dev Server | Extremely fast startup times and instant Hot Module Replacement (HMR). Replaces slow traditional bundlers. |
| **React Router v7** | Client-Side Routing | Enables Single Page Application (SPA) navigation without page reloads, supporting protected routes and URL query parameters. |
| **Axios** | HTTP Requests | Easy request/response interception, automatic JSON parsing, and native support for sending **`withCredentials: true`** (cookies). |
| **Lucide React** | Icons | Crisp, lightweight, modern SVG icons that match the developer aesthetic perfectly. |
| **Soodoh UI Monochrome Tokens** | Design System | A clean 5-token sovereign monochrome palette (**`#000000`**, **`#FFFFFF`**, **`#E0E0E0`**, **`#9B9B9B`**, **`#7F7F7F`**) with subtle status colors, ensuring zero visual noise in both dark and light modes. |

---

### B. Backend Stack

| Technology | Purpose | Why We Chose It |
| :--- | :--- | :--- |
| **Python 3.10+** | Programming Language | Clean syntax, robust standard library, and strong security libraries. |
| **FastAPI** | Web Framework | One of the fastest Python frameworks available. Built on Starlette and Pydantic with native async support and automatic Swagger API documentation (`/docs`). |
| **Transactional Database (`backend/data/`)** | Database | Zero configuration and file-based with transactional file locks and atomic writes. Perfect for individual developers and small teams without requiring a heavy external database server. |
| **Pydantic v2** | Data Validation & Schemas | High-performance data validation written in Rust. Enforces strict input validation on all API requests and cleans up outgoing responses. |
| **Bcrypt** | Password Hashing | Industry-standard password hashing with **12 salt rounds** to protect user passwords against rainbow tables and brute-force attacks. |
| **Cryptography (Fernet)** | Token Encryption | Uses 128-bit AES in CBC mode to encrypt sensitive GitHub tokens at rest in the database. |
| **PyJWT** | Session Authentication | Generates cryptographically signed JSON Web Tokens for user session management. |
| **Uvicorn** | ASGI Web Server | Lightweight, lightning-fast ASGI server for running FastAPI. |

---

## 3. Frontend Architecture

The frontend is divided into modular layers:

### A. Layout Structure
- **`AppLayout`**: The main shell for authenticated pages. It contains:
  - **`TopBar`**: Search input, notifications bell with unread badge count, theme toggle button (Dark / Light mode), and user profile avatar dropdown.
  - **`Sidebar`**: Left-hand navigation menu with links to **Dashboard**, **Projects**, **Issues**, **Notifications**, **Settings**, and **Logout**.
  - **Content Area**: Where the active page is rendered.
- **`AuthLayout`**: A minimal, centered layout used specifically for authentication screens (**Login**, **Register**, **Profile Setup**).

### B. Global State Providers
- **`AuthContext` (`frontend/src/features/auth/AuthContext.tsx`)**:
  - Manages the logged-in user state (`user`, `token`, `isAuthenticated`, `loading`).
  - Provides `login()`, `register()`, `logout()`, and `refreshUser()` functions to all components.
- **`ThemeContext` (`frontend/src/features/theme/ThemeContext.tsx`)**:
  - Toggles between **`dark`** and **`light`** modes.
  - Saves the user's preference in **`localStorage`** so it persists across page reloads.
  - Updates the `data-theme` attribute on the root HTML document.
- **`ToastContext` (`frontend/src/components/feedback/ToastContext.tsx`)**:
  - Provides non-intrusive popup notifications for success messages, warnings, and errors across the app.

### C. Reusable UI Components
All UI components are built to follow strict monochrome design standards:
- **`DTCard`**: Elevated card container with crisp borders and optional header actions.
- **`DTButton`**: Accessible buttons with primary, secondary, outline, and danger variants.
- **`DTBadge`**: Small pill badges for status and priority indicators.
- **`DTTable`**: Standardized data tables with zebra striping and hover highlights.
- **`DTModal`**: Keyboard-accessible dialog modals (`Escape` key to close).
- **`DTInput` & `DTTextarea`**: Consistent input fields with clear focus rings.

---

## 4. Database Architecture & Schema

The database model is strictly organized around five core tables.

### Entity Relationship Diagram (ERD)

```text
┌─────────────────────────┐
│        USER_INFO        │
├─────────────────────────┤
│ PK  user_id             │
│     email_id (unique)   │
│     name                │
│     password_hash       │
│     gituser_name        │
│     git_token           │
│     issue_notifications │
│     project_notifs      │
│     read_notif_ids      │
└────────────┬────────────┘
             │
             │ 1 : N (Owns)
             ▼
┌─────────────────────────┐         1 : N (Has)         ┌─────────────────────────┐
│      PROJECT_INFO       │─────────────────────────────▶│   PROJECT_MEMBER_INFO   │
├─────────────────────────┤                             ├─────────────────────────┤
│ PK  project_id          │                             │ PK  project_member_id   │
│     project_name        │                             │ FK  project_id          │
│     project_description │                             │ FK  user_id             │
│     issues_id           │                             │     status              │
│     version             │                             │     invitation_token    │
│     github_repo_name    │                             │     invitation_date     │
│ FK  owner_user_id       │                             └─────────────────────────┘
└────────────┬────────────┘
             │
             │ 1 : N (Contains)
             ▼
┌─────────────────────────┐
│       ISSUE_INFO        │
├─────────────────────────┤
│ PK  issue_id            │
│ FK  project_id          │
│     type                │
│     title               │
│     description         │
│     priority            │
│     status              │
│     entry_date          │
│     due_date            │
│     notification        │
└────────────┬────────────┘
             │
             │ 1 : N (Has)
             ▼
┌─────────────────────────┐
│      COMMENT_INFO       │
├─────────────────────────┤
│ PK  comment_id          │
│ FK  issue_id            │
│     content             │
│     date                │
│ FK  author_user_id      │
└─────────────────────────┘
```

### Table Details:
1. **`user_info`**: Stores registered developers, encrypted credentials, and notification settings.
2. **`project_info`**: Stores projects created by users. Each project belongs to an **`owner_user_id`**.
3. **`project_member_info`**: Stores collaborators invited to a project and their invitation status (**`pending`**, **`accepted`**, **`rejected`**).
4. **`issue_info`**: Stores tasks and bugs linked to a specific project.
5. **`comment_info`**: Stores discussion messages and feedback written on an issue.
