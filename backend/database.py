"""SQLite database initialization and connection management."""

from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from typing import Iterator

from backend.config import DB_PATH


def get_connection() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), timeout=15.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn


@contextmanager
def db_session() -> Iterator[sqlite3.Connection]:
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create all tables if they do not exist."""
    with db_session() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS restaurants (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                city TEXT NOT NULL,
                cuisine TEXT NOT NULL,
                description TEXT NOT NULL,
                lat REAL NOT NULL,
                lng REAL NOT NULL,
                rating REAL NOT NULL,
                open_hours TEXT NOT NULL,
                is_open INTEGER NOT NULL,
                price_band INTEGER NOT NULL,
                has_injection_flag INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS dishes (
                id TEXT PRIMARY KEY,
                restaurant_id TEXT NOT NULL,
                name TEXT NOT NULL,
                veg_type TEXT NOT NULL,
                jain_friendly INTEGER NOT NULL,
                spice_level INTEGER NOT NULL,
                allergens_json TEXT NOT NULL,
                price REAL NOT NULL,
                prep_minutes INTEGER NOT NULL,
                rating REAL NOT NULL,
                FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_restaurants_city ON restaurants(city);
            CREATE INDEX IF NOT EXISTS idx_restaurants_cuisine ON restaurants(cuisine);
            CREATE INDEX IF NOT EXISTS idx_restaurants_open ON restaurants(is_open);
            CREATE INDEX IF NOT EXISTS idx_dishes_restaurant ON dishes(restaurant_id);
            CREATE INDEX IF NOT EXISTS idx_dishes_veg_type ON dishes(veg_type);
            CREATE INDEX IF NOT EXISTS idx_dishes_jain ON dishes(jain_friendly);
            CREATE INDEX IF NOT EXISTS idx_dishes_price ON dishes(price);

            CREATE TABLE IF NOT EXISTS user_settings (
                session_id TEXT PRIMARY KEY,
                diet TEXT NOT NULL DEFAULT 'veg',
                allergens_json TEXT NOT NULL DEFAULT '[]',
                preferred_city TEXT NOT NULL DEFAULT 'Bengaluru',
                delivery_address TEXT NOT NULL DEFAULT 'MG Road, Indiranagar, Bengaluru',
                user_lat REAL,
                user_lng REAL,
                max_budget INTEGER NOT NULL DEFAULT 500,
                max_spice_level INTEGER NOT NULL DEFAULT 5,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS cart_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                dish_id TEXT NOT NULL,
                restaurant_id TEXT NOT NULL,
                quantity INTEGER NOT NULL CHECK(quantity > 0),
                added_at TEXT NOT NULL,
                UNIQUE(session_id, dish_id),
                FOREIGN KEY (dish_id) REFERENCES dishes(id) ON DELETE CASCADE,
                FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS orders (
                id TEXT PRIMARY KEY,
                session_id TEXT NOT NULL,
                restaurant_id TEXT NOT NULL,
                restaurant_name TEXT NOT NULL,
                items_json TEXT NOT NULL,
                subtotal REAL NOT NULL,
                delivery_fee REAL NOT NULL,
                platform_fee REAL NOT NULL,
                total REAL NOT NULL,
                delivery_address TEXT NOT NULL,
                eta_minutes INTEGER NOT NULL,
                distance_km REAL NOT NULL,
                status TEXT NOT NULL,
                confirmed INTEGER NOT NULL DEFAULT 1,
                double_confirmed INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS chat_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                metadata_json TEXT NOT NULL DEFAULT '{}',
                created_at TEXT NOT NULL
            );
            """
        )
