#!/usr/bin/env python3
"""
DevTrace — One-Click Full-Stack Application Launcher
Tagline: BUILD · TRACK · SHIP

Usage:
  python3 run.py            # Starts Backend (http://localhost:8000) + Frontend Dev Server (http://localhost:5173)
  python3 run.py --prod     # Builds frontend and serves the full-stack app on http://localhost:8000
  python3 run.py --check    # Runs all backend tests, TypeScript checks, and production build verification
"""

from __future__ import annotations

import argparse
import os
import shutil
import signal
import subprocess
import sys
import time
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = ROOT_DIR / "backend"
FRONTEND_DIR = ROOT_DIR / "frontend"
VENV_DIR = BACKEND_DIR / ".venv"


def get_venv_python() -> Path:
    if os.name == "nt":
        return VENV_DIR / "Scripts" / "python.exe"
    return VENV_DIR / "bin" / "python"


def print_banner() -> None:
    print("=" * 64)
    print("  DevTrace — BUILD · TRACK · SHIP")
    print("  Developer Project Management & Issue Tracking Platform")
    print("=" * 64)


def ensure_backend_environment() -> Path:
    venv_python = get_venv_python()
    if not venv_python.exists():
        print("[DevTrace] Creating Python virtual environment in backend/.venv ...")
        subprocess.run([sys.executable, "-m", "venv", str(VENV_DIR)], check=True)

    # Verify fastapi & uvicorn are installed
    check_cmd = [
        str(venv_python),
        "-c",
        "import fastapi, uvicorn, pydantic, bcrypt, cryptography, jwt",
    ]
    res = subprocess.run(check_cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if res.returncode != 0:
        print("[DevTrace] Installing backend dependencies from backend/requirements.txt ...")
        subprocess.run(
            [str(venv_python), "-m", "pip", "install", "-r", str(BACKEND_DIR / "requirements.txt")],
            check=True,
        )

    # Ensure JSON database files are initialized
    env = os.environ.copy()
    env["PYTHONPATH"] = str(BACKEND_DIR)
    init_db_code = (
        "from app.database.json_db import json_db; "
        "import app.models; "
        "json_db.load_all()"
    )
    subprocess.run(
        [str(venv_python), "-c", init_db_code],
        cwd=str(BACKEND_DIR),
        env=env,
        check=True,
    )
    return venv_python


def find_package_manager() -> str:
    for pm in ("pnpm", "npm"):
        which_pm = shutil.which(pm)
        if which_pm:
            try:
                subprocess.run(
                    [which_pm, "--version"],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    check=False,
                )
                return which_pm
            except OSError:
                continue
    raise RuntimeError("Neither 'pnpm' nor 'npm' was found in PATH. Please install Node.js and npm.")


def ensure_frontend_environment(force_build: bool = False) -> str:
    pm = find_package_manager()
    node_modules = FRONTEND_DIR / "node_modules"
    if not node_modules.exists():
        print(f"[DevTrace] Installing frontend dependencies via {pm} ...")
        subprocess.run([pm, "install"], cwd=str(FRONTEND_DIR), check=True)

    dist_index = FRONTEND_DIR / "dist" / "index.html"
    if force_build or not dist_index.exists():
        print(f"[DevTrace] Building production frontend bundle via {pm} ...")
        subprocess.run([pm, "run", "build"], cwd=str(FRONTEND_DIR), check=True)

    return pm


def run_verification_suite(venv_python: Path, pm: str) -> int:
    print("[DevTrace] Running backend pytest suite ...")
    env = os.environ.copy()
    env["PYTHONPATH"] = str(BACKEND_DIR)
    pytest_res = subprocess.run(
        [str(venv_python), "-m", "pytest", str(BACKEND_DIR / "tests"), "-v"],
        cwd=str(ROOT_DIR),
        env=env,
    )
    if pytest_res.returncode != 0:
        return pytest_res.returncode

    print("[DevTrace] Running frontend TypeScript check ...")
    ts_res = subprocess.run([pm, "run", "check"], cwd=str(FRONTEND_DIR))
    if ts_res.returncode != 0:
        return ts_res.returncode

    print("[DevTrace] Building frontend production bundle ...")
    build_res = subprocess.run([pm, "run", "build"], cwd=str(FRONTEND_DIR))
    return build_res.returncode


def main() -> int:
    parser = argparse.ArgumentParser(description="DevTrace One-Click Application Runner")
    parser.add_argument(
        "--prod",
        action="store_true",
        help="Run in single-port production mode (serves built frontend + API on port 8000)",
    )
    parser.add_argument(
        "--build",
        action="store_true",
        help="Force rebuild of the frontend production bundle before starting",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Run full backend test suite and frontend build verification, then exit",
    )
    parser.add_argument(
        "--backend-port",
        type=int,
        default=int(os.environ.get("BACKEND_PORT", "8000")),
        help="Port for the FastAPI backend server (default: 8000)",
    )
    parser.add_argument(
        "--frontend-port",
        type=int,
        default=int(os.environ.get("FRONTEND_PORT", "5173")),
        help="Port for the Vite frontend dev server (default: 5173)",
    )
    args = parser.parse_args()

    print_banner()
    venv_python = ensure_backend_environment()
    pm = ensure_frontend_environment(force_build=args.build or args.prod)

    if args.check:
        rc = run_verification_suite(venv_python, pm)
        if rc == 0:
            print("\n[DevTrace] All backend tests and frontend checks PASSED.")
        return rc

    processes: list[subprocess.Popen] = []

    def shutdown_processes(signum=None, frame=None) -> None:
        print("\n[DevTrace] Shutting down servers gracefully ...")
        for proc in processes:
            if proc.poll() is None:
                try:
                    proc.terminate()
                except OSError:
                    pass
        deadline = time.time() + 5
        for proc in processes:
            while proc.poll() is None and time.time() < deadline:
                time.sleep(0.1)
            if proc.poll() is None:
                try:
                    proc.kill()
                except OSError:
                    pass
        sys.exit(0)

    signal.signal(signal.SIGINT, shutdown_processes)
    signal.signal(signal.SIGTERM, shutdown_processes)

    backend_env = os.environ.copy()
    backend_env["PYTHONPATH"] = str(BACKEND_DIR)

    backend_cmd = [
        str(venv_python),
        "-m",
        "uvicorn",
        "app.main:app",
        "--host",
        "0.0.0.0",
        "--port",
        str(args.backend_port),
    ]
    if not args.prod:
        backend_cmd.append("--reload")

    print(f"[DevTrace] Starting FastAPI Backend  -> http://localhost:{args.backend_port}")
    print(f"[DevTrace] API Documentation (Swagger) -> http://localhost:{args.backend_port}/docs")
    backend_proc = subprocess.Popen(
        backend_cmd,
        cwd=str(BACKEND_DIR),
        env=backend_env,
    )
    processes.append(backend_proc)

    if not args.prod:
        frontend_cmd = [
            pm,
            "run",
            "dev",
            "--",
            "--host",
            "0.0.0.0",
            "--port",
            str(args.frontend_port),
        ]
        print(f"[DevTrace] Starting Vite Frontend UI -> http://localhost:{args.frontend_port}")
        frontend_proc = subprocess.Popen(
            frontend_cmd,
            cwd=str(FRONTEND_DIR),
        )
        processes.append(frontend_proc)
    else:
        print(f"[DevTrace] Full-Stack UI + API ready -> http://localhost:{args.backend_port}")

    print("-" * 64)
    print("  Press Ctrl+C to stop all DevTrace services.")
    print("-" * 64)

    while True:
        for proc in processes:
            ret = proc.poll()
            if ret is not None:
                shutdown_processes()
        time.sleep(0.4)


if __name__ == "__main__":
    sys.exit(main())
