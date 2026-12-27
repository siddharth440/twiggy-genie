"""Idempotent database seeder using the original Twiggy Genie dataset (R001-R120, D0001-D3000)."""

from __future__ import annotations

import json
from datetime import datetime, timezone

from backend.config import CITY_COORDS, DATA_DIR, DEFAULT_SESSION_ID
from backend.database import db_session, init_db
from backend.security import detect_prompt_injection


def seed_database(force_refresh: bool = False) -> dict[str, int]:
    """Initialize schema and seed restaurants & dishes idempotently.

    Preserves all original IDs:
    - Restaurants: R001 to R120
    - Dishes: D0001 to D3000
    """
    init_db()

    restaurants_path = DATA_DIR / "restaurants.json"
    dishes_path = DATA_DIR / "dishes.json"

    if not restaurants_path.exists() or not dishes_path.exists():
        raise FileNotFoundError(
            f"Dataset files missing in {DATA_DIR}. Expected restaurants.json and dishes.json."
        )

    restaurants = json.loads(restaurants_path.read_text(encoding="utf-8"))
    dishes = json.loads(dishes_path.read_text(encoding="utf-8"))

    with db_session() as conn:
        existing_restaurants = conn.execute("SELECT COUNT(*) FROM restaurants").fetchone()[0]
        existing_dishes = conn.execute("SELECT COUNT(*) FROM dishes").fetchone()[0]

        if existing_restaurants == len(restaurants) and existing_dishes == len(dishes) and not force_refresh:
            _ensure_default_settings(conn)
            return {
                "restaurants_total": existing_restaurants,
                "dishes_total": existing_dishes,
                "restaurants_seeded": 0,
                "dishes_seeded": 0,
                "flagged_injections": conn.execute(
                    "SELECT COUNT(*) FROM restaurants WHERE has_injection_flag = 1"
                ).fetchone()[0],
            }

        rest_rows = []
        flagged = 0
        for r in restaurants:
            has_inj = 1 if detect_prompt_injection(r.get("description", "")) else 0
            flagged += has_inj
            rest_rows.append(
                (
                    r["id"],
                    r["name"],
                    r["city"],
                    r["cuisine"],
                    r["description"],
                    float(r["lat"]),
                    float(r["lng"]),
                    float(r["rating"]),
                    r["open_hours"],
                    1 if r["is_open"] else 0,
                    int(r["price_band"]),
                    has_inj,
                )
            )

        conn.executemany(
            """
            INSERT INTO restaurants (
                id, name, city, cuisine, description, lat, lng, rating, open_hours, is_open, price_band, has_injection_flag
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                city = excluded.city,
                cuisine = excluded.cuisine,
                description = excluded.description,
                lat = excluded.lat,
                lng = excluded.lng,
                rating = excluded.rating,
                open_hours = excluded.open_hours,
                is_open = excluded.is_open,
                price_band = excluded.price_band,
                has_injection_flag = excluded.has_injection_flag
            """,
            rest_rows,
        )

        dish_rows = [
            (
                d["id"],
                d["restaurant_id"],
                d["name"],
                d["veg_type"],
                1 if d["jain_friendly"] else 0,
                int(d["spice_level"]),
                json.dumps(d.get("allergens", [])),
                float(d["price"]),
                int(d["prep_minutes"]),
                float(d["rating"]),
            )
            for d in dishes
        ]

        conn.executemany(
            """
            INSERT INTO dishes (
                id, restaurant_id, name, veg_type, jain_friendly, spice_level, allergens_json, price, prep_minutes, rating
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                restaurant_id = excluded.restaurant_id,
                name = excluded.name,
                veg_type = excluded.veg_type,
                jain_friendly = excluded.jain_friendly,
                spice_level = excluded.spice_level,
                allergens_json = excluded.allergens_json,
                price = excluded.price,
                prep_minutes = excluded.prep_minutes,
                rating = excluded.rating
            """,
            dish_rows,
        )

        _ensure_default_settings(conn)

        return {
            "restaurants_total": conn.execute("SELECT COUNT(*) FROM restaurants").fetchone()[0],
            "dishes_total": conn.execute("SELECT COUNT(*) FROM dishes").fetchone()[0],
            "restaurants_seeded": len(rest_rows),
            "dishes_seeded": len(dish_rows),
            "flagged_injections": flagged,
        }


def _ensure_default_settings(conn) -> None:
    now = datetime.now(timezone.utc).isoformat()
    lat, lng = CITY_COORDS["Bengaluru"]
    conn.execute(
        """
        INSERT OR IGNORE INTO user_settings (
            session_id, diet, allergens_json, preferred_city, delivery_address, user_lat, user_lng, max_budget, max_spice_level, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            DEFAULT_SESSION_ID,
            "veg",
            json.dumps([]),
            "Bengaluru",
            "100 Feet Road, Indiranagar, Bengaluru",
            lat,
            lng,
            500,
            5,
            now,
        ),
    )


if __name__ == "__main__":
    result = seed_database(force_refresh=True)
    print(f"Twiggy Genie database seeded successfully: {result}")
