from typing import Any, Dict, Iterable, List, Optional
import logging
import os
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app.core.config import get_settings

logger = logging.getLogger("cybershield.db")


class _MockCursor:
    def __init__(self, docs: Iterable[Dict[str, Any]]) -> None:
        self._docs = list(docs)

    def sort(self, key: str, direction: int = 1) -> "_MockCursor":
        reverse = direction < 0
        self._docs.sort(key=lambda d: d.get(key) or "", reverse=reverse)
        return self

    def limit(self, count: int) -> "_MockCursor":
        self._docs = self._docs[:count]
        return self

    def __aiter__(self):
        self._iter = iter(self._docs)
        return self

    async def __anext__(self) -> Dict[str, Any]:
        try:
            return next(self._iter)
        except StopIteration:
            raise StopAsyncIteration


class _MockCollection:
    def __init__(self, col: Any) -> None:
        self._col = col

    async def create_index(self, *args: Any, **kwargs: Any) -> Any:
        return self._col.create_index(*args, **kwargs)

    async def find_one(self, *args: Any, **kwargs: Any) -> Optional[Dict[str, Any]]:
        return self._col.find_one(*args, **kwargs)

    async def insert_one(self, *args: Any, **kwargs: Any) -> Any:
        return self._col.insert_one(*args, **kwargs)

    async def update_one(self, *args: Any, **kwargs: Any) -> Any:
        return self._col.update_one(*args, **kwargs)

    async def delete_one(self, *args: Any, **kwargs: Any) -> Any:
        return self._col.delete_one(*args, **kwargs)

    async def count_documents(self, *args: Any, **kwargs: Any) -> int:
        return self._col.count_documents(*args, **kwargs)

    def find(self, *args: Any, **kwargs: Any) -> _MockCursor:
        return _MockCursor(self._col.find(*args, **kwargs))


class _MockDatabase:
    def __init__(self, db: Any) -> None:
        self._db = db

    def __getattr__(self, name: str) -> _MockCollection:
        return _MockCollection(self._db[name])


class _MockClient:
    def __init__(self, raw_client: Any) -> None:
        self._client = raw_client

    @property
    def admin(self):
        class _Admin:
            async def command(self_inner, cmd: str) -> Dict[str, int]:
                return {"ok": 1}
        return _Admin()

    def close(self) -> None:
        self._client.close()

    def drop_database(self, name: str) -> None:
        self._client.drop_database(name)


class DatabaseManager:
    client: Optional[Any] = None
    db: Optional[Any] = None
    is_connected: bool = False
    mode: str = "uninitialized"


db_manager = DatabaseManager()


async def connect_to_mongo() -> None:
    settings = get_settings()
    is_serverless = bool(os.environ.get("VERCEL") or os.environ.get("ALLOW_INMEMORY_DB"))
    is_local_uri = "127.0.0.1" in settings.MONGODB_URI or "localhost" in settings.MONGODB_URI

    # On cloud serverless without a remote MONGODB_URI, use mongomock fallback
    if is_serverless and is_local_uri:
        import mongomock

        raw = mongomock.MongoClient()
        db_manager.client = _MockClient(raw)
        db_manager.db = _MockDatabase(raw[settings.MONGODB_DB_NAME])
        db_manager.is_connected = True
        db_manager.mode = "serverless_ephemeral_mongomock"
        await ensure_indexes(db_manager.db)
        logger.info("Initialized serverless in-memory MongoDB fallback")
        return

    try:
        client: AsyncIOMotorClient = AsyncIOMotorClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=3000,
            connectTimeoutMS=3000,
        )
        await client.admin.command("ping")
        db_manager.client = client
        db_manager.db = client[settings.MONGODB_DB_NAME]
        db_manager.is_connected = True
        db_manager.mode = "mongodb"
        await ensure_indexes(db_manager.db)
        logger.info("Connected to MongoDB database '%s'", settings.MONGODB_DB_NAME)
    except Exception as exc:
        if is_serverless:
            import mongomock

            raw = mongomock.MongoClient()
            db_manager.client = _MockClient(raw)
            db_manager.db = _MockDatabase(raw[settings.MONGODB_DB_NAME])
            db_manager.is_connected = True
            db_manager.mode = "serverless_ephemeral_mongomock"
            await ensure_indexes(db_manager.db)
            logger.warning("MongoDB unreachable in serverless; using ephemeral mongomock: %s", exc)
            return
        db_manager.is_connected = False
        db_manager.mode = f"disconnected: {exc}"
        logger.error("Failed to connect to MongoDB: %s", exc)
        raise


async def close_mongo_connection() -> None:
    if db_manager.client is not None:
        db_manager.client.close()
        db_manager.client = None
        db_manager.db = None
        db_manager.is_connected = False
        logger.info("Closed MongoDB connection")


async def ensure_indexes(db: Any) -> None:
    await db.users.create_index("email", unique=True)
    await db.scans.create_index([("user_id", 1), ("created_at", -1)])
    await db.scans.create_index("scan_type")
    await db.scans.create_index("risk_level")
    await db.articles.create_index("slug", unique=True)
    await db.articles.create_index("category")
    await db.quiz_attempts.create_index([("user_id", 1), ("created_at", -1)])


def get_database() -> Any:
    if db_manager.db is None:
        raise RuntimeError("Database connection is not initialized.")
    return db_manager.db
