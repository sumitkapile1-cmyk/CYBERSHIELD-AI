from typing import Any, Optional
import logging
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app.core.config import get_settings

logger = logging.getLogger("cybershield.db")


class DatabaseManager:
    client: Optional[AsyncIOMotorClient] = None
    db: Optional[AsyncIOMotorDatabase] = None
    is_connected: bool = False
    mode: str = "uninitialized"


db_manager = DatabaseManager()


async def connect_to_mongo() -> None:
    settings = get_settings()
    try:
        client = AsyncIOMotorClient(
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
