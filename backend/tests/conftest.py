import os
import shutil
from pathlib import Path
import pytest

TEST_DATA_DIR = Path("./test_data_suite").resolve()
os.environ["DATA_DIR"] = str(TEST_DATA_DIR)
os.environ["SEED_DEMO_ON_SIGNUP"] = "false"

from app.database.json_db import json_db
from app.middleware.security import rate_limiter

# Ensure json_db points to test data directory
json_db.data_dir = TEST_DATA_DIR
json_db.data_dir.mkdir(parents=True, exist_ok=True)
json_db.reset_database()


@pytest.fixture(autouse=True)
def reset_test_database():
    rate_limiter.reset()
    json_db.data_dir = TEST_DATA_DIR
    json_db.reset_database()
    yield
    rate_limiter.reset()
    json_db.reset_database()


def pytest_sessionfinish(session, exitstatus):
    if TEST_DATA_DIR.exists():
        try:
            shutil.rmtree(TEST_DATA_DIR, ignore_errors=True)
        except OSError:
            pass
