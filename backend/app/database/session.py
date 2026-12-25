from typing import Generator
from app.database.json_db import (
    JSONDatabase,
    and_,
    func,
    json_db,
    or_,
)

# Type alias Session = JSONDatabase for seamless route typing
Session = JSONDatabase


def get_db() -> Generator[JSONDatabase, None, None]:
    """
    FastAPI dependency yielding the JSON database manager.
    """
    yield json_db
