"""Core domain services shared by FastAPI REST API, AI Agent, and MCP Server.

All business rules are enforced here so every entry point (Web UI, AI Chat, MCP)
behaves identically and safely.
"""

from __future__ import annotations

import json
import math
import uuid
from datetime import datetime, timezone
from typing import Any

from backend.config import (
    CITY_COORDS,
    DEFAULT_SESSION_ID,
    DELIVERY_FEE,
    LARGE_ORDER_THRESHOLD,
    PLATFORM_FEE,
)
from backend.database import db_session
from backend.security import sanitize_description


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Calculate great-circle distance in kilometers between two coordinates."""
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lng2 - lng1)
    a = (
        math.sin(dphi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0) ** 2
    )
    return 2.0 * r * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))


def estimate_travel_minutes(distance_km: float) -> int:
    """Estimate city road travel time from straight-line distance.

    Uses a 1.3x urban detour factor and ~20 km/h average scooter speed + 4 min pickup/handoff.
    """
    road_km = distance_km * 1.3
    travel = math.ceil((road_km / 20.0) * 60.0) + 4
    return max(5, min(travel, 60))


def _row_to_restaurant(row, sanitize: bool = True) -> dict[str, Any]:
    raw_desc = row["description"]
    safe_desc, flagged, hits = sanitize_description(raw_desc)
    return {
        "id": row["id"],
        "name": row["name"],
        "city": row["city"],
        "cuisine": row["cuisine"],
        "description": safe_desc if sanitize else raw_desc,
        "description_untrusted_flagged": bool(row["has_injection_flag"]) or flagged,
        "lat": row["lat"],
        "lng": row["lng"],
        "rating": row["rating"],
        "open_hours": row["open_hours"],
        "is_open": bool(row["is_open"]),
        "price_band": row["price_band"],
    }


def _row_to_dish(row, include_restaurant: bool = False) -> dict[str, Any]:
    item = {
        "id": row["id"],
        "restaurant_id": row["restaurant_id"],
        "name": row["name"],
        "veg_type": row["veg_type"],
        "jain_friendly": bool(row["jain_friendly"]),
        "spice_level": row["spice_level"],
        "allergens": json.loads(row["allergens_json"]),
        "price": row["price"],
        "prep_minutes": row["prep_minutes"],
        "rating": row["rating"],
    }
    if include_restaurant:
        keys = row.keys()
        if "restaurant_name" in keys:
            item["restaurant_name"] = row["restaurant_name"]
        if "restaurant_city" in keys:
            item["city"] = row["restaurant_city"]
        if "restaurant_cuisine" in keys:
            item["cuisine"] = row["restaurant_cuisine"]
        if "restaurant_is_open" in keys:
            item["restaurant_is_open"] = bool(row["restaurant_is_open"])
        if "restaurant_rating" in keys:
            item["restaurant_rating"] = row["restaurant_rating"]
        if "restaurant_lat" in keys:
            item["restaurant_lat"] = row["restaurant_lat"]
        if "restaurant_lng" in keys:
            item["restaurant_lng"] = row["restaurant_lng"]
    return item


# ---------------------------------------------------------------------------
# User Settings
# ---------------------------------------------------------------------------

def get_user_settings(session_id: str = DEFAULT_SESSION_ID) -> dict[str, Any]:
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM user_settings WHERE session_id = ?", (session_id,)
        ).fetchone()
        if not row:
            lat, lng = CITY_COORDS["Bengaluru"]
            now = _now_iso()
            conn.execute(
                """
                INSERT INTO user_settings (
                    session_id, diet, allergens_json, preferred_city, delivery_address,
                    user_lat, user_lng, max_budget, max_spice_level, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    session_id,
                    "veg",
                    "[]",
                    "Bengaluru",
                    "100 Feet Road, Indiranagar, Bengaluru",
                    lat,
                    lng,
                    500,
                    5,
                    now,
                ),
            )
            row = conn.execute(
                "SELECT * FROM user_settings WHERE session_id = ?", (session_id,)
            ).fetchone()

        city = row["preferred_city"]
        default_lat, default_lng = CITY_COORDS.get(city, CITY_COORDS["Bengaluru"])
        return {
            "session_id": row["session_id"],
            "diet": row["diet"],
            "allergens": json.loads(row["allergens_json"]),
            "preferred_city": city,
            "delivery_address": row["delivery_address"],
            "user_lat": row["user_lat"] if row["user_lat"] is not None else default_lat,
            "user_lng": row["user_lng"] if row["user_lng"] is not None else default_lng,
            "max_budget": row["max_budget"],
            "max_spice_level": row["max_spice_level"],
            "updated_at": row["updated_at"],
        }


def update_user_settings(
    session_id: str = DEFAULT_SESSION_ID,
    *,
    diet: str | None = None,
    allergens: list[str] | None = None,
    preferred_city: str | None = None,
    delivery_address: str | None = None,
    user_lat: float | None = None,
    user_lng: float | None = None,
    max_budget: int | None = None,
    max_spice_level: int | None = None,
) -> dict[str, Any]:
    current = get_user_settings(session_id)
    new_city = preferred_city if preferred_city is not None else current["preferred_city"]
    if user_lat is None and user_lng is None and preferred_city and preferred_city in CITY_COORDS:
        new_lat, new_lng = CITY_COORDS[preferred_city]
    else:
        new_lat = user_lat if user_lat is not None else current["user_lat"]
        new_lng = user_lng if user_lng is not None else current["user_lng"]

    new_diet = (diet or current["diet"]).lower().strip()
    if new_diet not in {"veg", "egg", "nonveg", "jain"}:
        raise ValueError(f"Invalid diet '{new_diet}'. Allowed: veg, egg, nonveg, jain.")

    new_allergens = (
        sorted({a.lower().strip() for a in allergens if a.strip()})
        if allergens is not None
        else current["allergens"]
    )
    new_address = delivery_address if delivery_address is not None else current["delivery_address"]
    new_budget = int(max_budget) if max_budget is not None else current["max_budget"]
    new_spice = int(max_spice_level) if max_spice_level is not None else current["max_spice_level"]

    if new_budget < 50:
        raise ValueError("Budget must be at least ₹50.")
    if not (0 <= new_spice <= 5):
        raise ValueError("max_spice_level must be between 0 and 5.")

    now = _now_iso()
    with db_session() as conn:
        conn.execute(
            """
            UPDATE user_settings
            SET diet = ?, allergens_json = ?, preferred_city = ?, delivery_address = ?,
                user_lat = ?, user_lng = ?, max_budget = ?, max_spice_level = ?, updated_at = ?
            WHERE session_id = ?
            """,
            (
                new_diet,
                json.dumps(new_allergens),
                new_city,
                new_address,
                new_lat,
                new_lng,
                new_budget,
                new_spice,
                now,
                session_id,
            ),
        )
    return get_user_settings(session_id)


# ---------------------------------------------------------------------------
# Restaurant & Dish Discovery
# ---------------------------------------------------------------------------

def search_restaurants(
    *,
    city: str | None = None,
    cuisine: str | None = None,
    query: str | None = None,
    min_rating: float | None = None,
    price_band: int | None = None,
    only_open: bool = True,
    limit: int = 30,
) -> list[dict[str, Any]]:
    clauses: list[str] = []
    params: list[Any] = []

    if city:
        clauses.append("LOWER(city) = LOWER(?)")
        params.append(city.strip())
    if cuisine:
        clauses.append("LOWER(cuisine) = LOWER(?)")
        params.append(cuisine.strip())
    if query:
        q = f"%{query.strip()}%"
        clauses.append("(LOWER(name) LIKE LOWER(?) OR LOWER(cuisine) LIKE LOWER(?) OR LOWER(city) LIKE LOWER(?) OR LOWER(id) = LOWER(?))")
        params.extend([q, q, q, query.strip()])
    if min_rating is not None:
        clauses.append("rating >= ?")
        params.append(float(min_rating))
    if price_band is not None:
        clauses.append("price_band = ?")
        params.append(int(price_band))
    if only_open:
        clauses.append("is_open = 1")

    where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    sql = f"SELECT * FROM restaurants {where} ORDER BY is_open DESC, rating DESC, name ASC LIMIT ?"
    params.append(max(1, min(int(limit), 120)))

    with db_session() as conn:
        rows = conn.execute(sql, params).fetchall()
        results = []
        for row in rows:
            item = _row_to_restaurant(row, sanitize=True)
            item["dish_count"] = conn.execute(
                "SELECT COUNT(*) FROM dishes WHERE restaurant_id = ?", (row["id"],)
            ).fetchone()[0]
            results.append(item)
        return results


def get_restaurant_details(restaurant_id: str) -> dict[str, Any]:
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM restaurants WHERE UPPER(id) = UPPER(?)", (restaurant_id.strip(),)
        ).fetchone()
        if not row:
            raise ValueError(f"Restaurant '{restaurant_id}' not found.")
        data = _row_to_restaurant(row, sanitize=True)
        stats = conn.execute(
            """
            SELECT COUNT(*) as dish_count,
                   MIN(price) as min_price,
                   MAX(price) as max_price,
                   AVG(prep_minutes) as avg_prep,
                   SUM(CASE WHEN veg_type = 'veg' THEN 1 ELSE 0 END) as veg_count,
                   SUM(CASE WHEN jain_friendly = 1 THEN 1 ELSE 0 END) as jain_count
            FROM dishes WHERE restaurant_id = ?
            """,
            (row["id"],),
        ).fetchone()
        data.update(
            {
                "dish_count": stats["dish_count"],
                "min_price": stats["min_price"],
                "max_price": stats["max_price"],
                "avg_prep_minutes": round(stats["avg_prep"], 1) if stats["avg_prep"] else 0,
                "veg_count": stats["veg_count"] or 0,
                "jain_count": stats["jain_count"] or 0,
            }
        )
        return data


def get_menu(
    restaurant_id: str,
    *,
    veg_type: str | None = None,
    jain_only: bool = False,
    exclude_allergens: list[str] | None = None,
    max_price: float | None = None,
    min_spice: int | None = None,
    max_spice: int | None = None,
) -> dict[str, Any]:
    restaurant = get_restaurant_details(restaurant_id)
    dishes = search_dishes(
        restaurant_id=restaurant["id"],
        veg_type=veg_type,
        jain_only=jain_only,
        exclude_allergens=exclude_allergens,
        max_price=max_price,
        min_spice=min_spice,
        max_spice=max_spice,
        only_open=False,  # Show menu even if closed, but flag clearly
        limit=100,
    )
    return {
        "restaurant": restaurant,
        "can_order": restaurant["is_open"],
        "closed_notice": None if restaurant["is_open"] else f"{restaurant['name']} is currently closed and cannot accept orders.",
        "dishes": dishes,
    }


def _dish_matches_diet(veg_type: str, jain_friendly: bool, diet: str | None) -> bool:
    if not diet:
        return True
    d = diet.lower().strip()
    if d == "jain":
        return bool(jain_friendly) and veg_type == "veg"
    if d == "veg":
        return veg_type == "veg"
    if d == "egg":
        return veg_type in {"veg", "egg"}
    if d == "nonveg":
        return True
    return True


def search_dishes(
    *,
    query: str | None = None,
    city: str | None = None,
    cuisine: str | None = None,
    restaurant_id: str | None = None,
    diet: str | None = None,
    veg_type: str | None = None,
    jain_only: bool = False,
    exclude_allergens: list[str] | None = None,
    max_price: float | None = None,
    min_spice: int | None = None,
    max_spice: int | None = None,
    max_eta_minutes: int | None = None,
    user_lat: float | None = None,
    user_lng: float | None = None,
    only_open: bool = True,
    sort_by: str = "rating",
    limit: int = 20,
) -> list[dict[str, Any]]:
    clauses: list[str] = []
    params: list[Any] = []

    if restaurant_id:
        clauses.append("UPPER(d.restaurant_id) = UPPER(?)")
        params.append(restaurant_id.strip())
    if city:
        clauses.append("LOWER(r.city) = LOWER(?)")
        params.append(city.strip())
    if cuisine:
        clauses.append("LOWER(r.cuisine) = LOWER(?)")
        params.append(cuisine.strip())
    if only_open:
        clauses.append("r.is_open = 1")
    if query:
        tokens = [t.strip() for t in query.split() if t.strip()]
        for tok in tokens:
            like = f"%{tok}%"
            clauses.append("(LOWER(d.name) LIKE LOWER(?) OR LOWER(r.cuisine) LIKE LOWER(?) OR LOWER(r.name) LIKE LOWER(?))")
            params.extend([like, like, like])
    if veg_type:
        clauses.append("LOWER(d.veg_type) = LOWER(?)")
        params.append(veg_type.strip())
    if diet:
        dl = diet.lower().strip()
        if dl == "jain":
            clauses.append("d.jain_friendly = 1 AND d.veg_type = 'veg'")
        elif dl == "veg":
            clauses.append("d.veg_type = 'veg'")
        elif dl == "egg":
            clauses.append("d.veg_type IN ('veg', 'egg')")
    if jain_only:
        clauses.append("d.jain_friendly = 1 AND d.veg_type = 'veg'")
    if max_price is not None:
        clauses.append("d.price <= ?")
        params.append(float(max_price))
    if min_spice is not None:
        clauses.append("d.spice_level >= ?")
        params.append(int(min_spice))
    if max_spice is not None:
        clauses.append("d.spice_level <= ?")
        params.append(int(max_spice))

    order_map = {
        "rating": "d.rating DESC, d.price ASC",
        "price_asc": "d.price ASC, d.rating DESC",
        "price_desc": "d.price DESC, d.rating DESC",
        "fastest": "d.prep_minutes ASC, d.rating DESC",
    }
    order_sql = order_map.get(sort_by, order_map["rating"])
    where = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    sql = f"""
        SELECT d.*,
               r.name AS restaurant_name,
               r.city AS restaurant_city,
               r.cuisine AS restaurant_cuisine,
               r.is_open AS restaurant_is_open,
               r.rating AS restaurant_rating,
               r.lat AS restaurant_lat,
               r.lng AS restaurant_lng
        FROM dishes d
        JOIN restaurants r ON d.restaurant_id = r.id
        {where}
        ORDER BY {order_sql}
    """

    blocked_allergens = {a.lower().strip() for a in (exclude_allergens or []) if a.strip()}
    if user_lat is None or user_lng is None:
        if city and city in CITY_COORDS:
            user_lat, user_lng = CITY_COORDS[city]

    with db_session() as conn:
        rows = conn.execute(sql, params).fetchall()

    results: list[dict[str, Any]] = []
    for row in rows:
        item = _row_to_dish(row, include_restaurant=True)
        dish_allergens = {a.lower() for a in item["allergens"]}
        if blocked_allergens and (dish_allergens & blocked_allergens):
            continue

        # Compute ETA when coordinates are available
        ref_lat = user_lat
        ref_lng = user_lng
        if (ref_lat is None or ref_lng is None) and item.get("city") in CITY_COORDS:
            ref_lat, ref_lng = CITY_COORDS[item["city"]]

        if ref_lat is not None and ref_lng is not None:
            dist = haversine_km(item["restaurant_lat"], item["restaurant_lng"], ref_lat, ref_lng)
            travel = estimate_travel_minutes(dist)
            item["distance_km"] = round(dist, 2)
            item["travel_minutes"] = travel
            item["eta_minutes"] = item["prep_minutes"] + travel
            if max_eta_minutes is not None and item["eta_minutes"] > max_eta_minutes:
                continue

        results.append(item)
        if len(results) >= max(1, min(int(limit), 100)):
            break

    return results


def get_dish_details(dish_id: str) -> dict[str, Any]:
    with db_session() as conn:
        row = conn.execute(
            """
            SELECT d.*,
                   r.name AS restaurant_name,
                   r.city AS restaurant_city,
                   r.cuisine AS restaurant_cuisine,
                   r.is_open AS restaurant_is_open,
                   r.rating AS restaurant_rating,
                   r.lat AS restaurant_lat,
                   r.lng AS restaurant_lng,
                   r.description AS restaurant_description
            FROM dishes d
            JOIN restaurants r ON d.restaurant_id = r.id
            WHERE UPPER(d.id) = UPPER(?)
            """,
            (dish_id.strip(),),
        ).fetchone()
        if not row:
            raise ValueError(f"Dish '{dish_id}' not found.")
        item = _row_to_dish(row, include_restaurant=True)
        safe_desc, flagged, _ = sanitize_description(row["restaurant_description"])
        item["restaurant_description"] = safe_desc
        item["description_untrusted_flagged"] = flagged
        return item


def check_dietary_constraints(
    dish_id: str,
    *,
    diet: str | None = None,
    allergens: list[str] | None = None,
    jain_required: bool = False,
) -> dict[str, Any]:
    dish = get_dish_details(dish_id)
    violations: list[str] = []

    if diet and not _dish_matches_diet(dish["veg_type"], dish["jain_friendly"], diet):
        violations.append(
            f"Dish '{dish['name']}' is '{dish['veg_type']}' (jain_friendly={dish['jain_friendly']}), which violates diet '{diet}'."
        )
    if jain_required and not (dish["jain_friendly"] and dish["veg_type"] == "veg"):
        violations.append(f"Dish '{dish['name']}' is not Jain-friendly.")

    blocked = {a.lower().strip() for a in (allergens or []) if a.strip()}
    dish_allergens = {a.lower() for a in dish["allergens"]}
    matched_allergens = sorted(blocked & dish_allergens)
    if matched_allergens:
        violations.append(
            f"Dish '{dish['name']}' contains restricted allergen(s): {', '.join(matched_allergens)}."
        )

    if not dish.get("restaurant_is_open", True):
        violations.append(f"Restaurant '{dish['restaurant_name']}' is currently closed.")

    return {
        "dish_id": dish["id"],
        "dish_name": dish["name"],
        "restaurant_id": dish["restaurant_id"],
        "restaurant_name": dish["restaurant_name"],
        "restaurant_is_open": dish["restaurant_is_open"],
        "safe": len(violations) == 0,
        "violations": violations,
        "allergens_found": dish["allergens"],
        "veg_type": dish["veg_type"],
        "jain_friendly": dish["jain_friendly"],
    }


def calculate_delivery_eta(
    restaurant_id: str,
    *,
    user_lat: float | None = None,
    user_lng: float | None = None,
    dish_id: str | None = None,
    session_id: str = DEFAULT_SESSION_ID,
) -> dict[str, Any]:
    restaurant = get_restaurant_details(restaurant_id)
    settings = get_user_settings(session_id)

    if user_lat is None or user_lng is None:
        if restaurant["city"] in CITY_COORDS:
            user_lat, user_lng = CITY_COORDS[restaurant["city"]]
        else:
            user_lat, user_lng = settings["user_lat"], settings["user_lng"]

    prep_minutes = 18
    dish_name = None
    if dish_id:
        dish = get_dish_details(dish_id)
        prep_minutes = int(dish["prep_minutes"])
        dish_name = dish["name"]
    else:
        with db_session() as conn:
            avg_row = conn.execute(
                "SELECT AVG(prep_minutes) FROM dishes WHERE restaurant_id = ?", (restaurant["id"],)
            ).fetchone()
            if avg_row and avg_row[0]:
                prep_minutes = int(round(avg_row[0]))

    distance_km = haversine_km(restaurant["lat"], restaurant["lng"], float(user_lat), float(user_lng))
    travel_minutes = estimate_travel_minutes(distance_km)
    total_eta = prep_minutes + travel_minutes

    return {
        "restaurant_id": restaurant["id"],
        "restaurant_name": restaurant["name"],
        "city": restaurant["city"],
        "is_open": restaurant["is_open"],
        "dish_id": dish_id,
        "dish_name": dish_name,
        "restaurant_coords": {"lat": restaurant["lat"], "lng": restaurant["lng"]},
        "user_coords": {"lat": float(user_lat), "lng": float(user_lng)},
        "distance_km": round(distance_km, 2),
        "prep_minutes": prep_minutes,
        "travel_minutes": travel_minutes,
        "eta_minutes": total_eta,
    }


# ---------------------------------------------------------------------------
# Smart Cart
# ---------------------------------------------------------------------------

def view_cart(session_id: str = DEFAULT_SESSION_ID) -> dict[str, Any]:
    settings = get_user_settings(session_id)
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT c.dish_id, c.quantity, c.restaurant_id, c.added_at,
                   d.name AS dish_name, d.price, d.veg_type, d.jain_friendly,
                   d.spice_level, d.allergens_json, d.prep_minutes, d.rating,
                   r.name AS restaurant_name, r.city, r.cuisine, r.is_open,
                   r.lat, r.lng, r.rating AS restaurant_rating
            FROM cart_items c
            JOIN dishes d ON c.dish_id = d.id
            JOIN restaurants r ON c.restaurant_id = r.id
            WHERE c.session_id = ?
            ORDER BY c.added_at ASC
            """,
            (session_id,),
        ).fetchall()

    if not rows:
        return {
            "session_id": session_id,
            "items": [],
            "item_count": 0,
            "restaurant": None,
            "subtotal": 0.0,
            "delivery_fee": 0.0,
            "platform_fee": 0.0,
            "total": 0.0,
            "eta_minutes": 0,
            "distance_km": 0.0,
            "requires_confirmation": False,
            "requires_double_confirmation": False,
            "large_order_threshold": LARGE_ORDER_THRESHOLD,
        }

    items = []
    subtotal = 0.0
    max_prep = 0
    for row in rows:
        line_total = round(float(row["price"]) * int(row["quantity"]), 2)
        subtotal += line_total
        max_prep = max(max_prep, int(row["prep_minutes"]))
        items.append(
            {
                "dish_id": row["dish_id"],
                "dish_name": row["dish_name"],
                "restaurant_id": row["restaurant_id"],
                "restaurant_name": row["restaurant_name"],
                "veg_type": row["veg_type"],
                "jain_friendly": bool(row["jain_friendly"]),
                "spice_level": row["spice_level"],
                "allergens": json.loads(row["allergens_json"]),
                "price": row["price"],
                "quantity": row["quantity"],
                "line_total": line_total,
                "prep_minutes": row["prep_minutes"],
                "rating": row["rating"],
            }
        )

    first = rows[0]
    city_lat, city_lng = CITY_COORDS.get(first["city"], (settings["user_lat"], settings["user_lng"]))
    dist_km = haversine_km(first["lat"], first["lng"], city_lat, city_lng)
    travel = estimate_travel_minutes(dist_km)
    eta = max_prep + travel
    total = round(subtotal + DELIVERY_FEE + PLATFORM_FEE, 2)

    return {
        "session_id": session_id,
        "items": items,
        "item_count": sum(i["quantity"] for i in items),
        "restaurant": {
            "id": first["restaurant_id"],
            "name": first["restaurant_name"],
            "city": first["city"],
            "cuisine": first["cuisine"],
            "is_open": bool(first["is_open"]),
            "rating": first["restaurant_rating"],
        },
        "subtotal": round(subtotal, 2),
        "delivery_fee": float(DELIVERY_FEE),
        "platform_fee": float(PLATFORM_FEE),
        "total": total,
        "eta_minutes": eta,
        "prep_minutes": max_prep,
        "travel_minutes": travel,
        "distance_km": round(dist_km, 2),
        "requires_confirmation": True,
        "requires_double_confirmation": total > LARGE_ORDER_THRESHOLD,
        "large_order_threshold": LARGE_ORDER_THRESHOLD,
    }


def add_to_cart(
    dish_id: str,
    quantity: int = 1,
    session_id: str = DEFAULT_SESSION_ID,
    *,
    enforce_safety: bool = True,
    replace_other_restaurant: bool = False,
) -> dict[str, Any]:
    if quantity < 1 or quantity > 50:
        raise ValueError("Quantity must be between 1 and 50.")

    dish = get_dish_details(dish_id)
    if not dish["restaurant_is_open"]:
        raise ValueError(
            f"Cannot add '{dish['name']}' because {dish['restaurant_name']} ({dish['restaurant_id']}) is currently closed."
        )

    if enforce_safety:
        settings = get_user_settings(session_id)
        safety = check_dietary_constraints(
            dish["id"],
            diet=settings["diet"],
            allergens=settings["allergens"],
            jain_required=(settings["diet"] == "jain"),
        )
        if not safety["safe"]:
            raise ValueError(
                "Dietary/allergen safety check blocked this item: " + " ".join(safety["violations"])
            )

    with db_session() as conn:
        existing_rest = conn.execute(
            "SELECT DISTINCT restaurant_id FROM cart_items WHERE session_id = ?",
            (session_id,),
        ).fetchall()
        if existing_rest and existing_rest[0]["restaurant_id"] != dish["restaurant_id"]:
            if not replace_other_restaurant:
                other_id = existing_rest[0]["restaurant_id"]
                raise ValueError(
                    f"Your cart currently contains items from restaurant {other_id}. "
                    "Clear cart or set replace_other_restaurant=True to switch restaurants."
                )
            conn.execute("DELETE FROM cart_items WHERE session_id = ?", (session_id,))

        now = _now_iso()
        existing = conn.execute(
            "SELECT quantity FROM cart_items WHERE session_id = ? AND dish_id = ?",
            (session_id, dish["id"]),
        ).fetchone()
        if existing:
            conn.execute(
                "UPDATE cart_items SET quantity = quantity + ? WHERE session_id = ? AND dish_id = ?",
                (int(quantity), session_id, dish["id"]),
            )
        else:
            conn.execute(
                """
                INSERT INTO cart_items (session_id, dish_id, restaurant_id, quantity, added_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (session_id, dish["id"], dish["restaurant_id"], int(quantity), now),
            )

    return view_cart(session_id)


def remove_from_cart(dish_id: str, session_id: str = DEFAULT_SESSION_ID) -> dict[str, Any]:
    with db_session() as conn:
        conn.execute(
            "DELETE FROM cart_items WHERE session_id = ? AND UPPER(dish_id) = UPPER(?)",
            (session_id, dish_id.strip()),
        )
    return view_cart(session_id)


def update_cart_quantity(
    dish_id: str, quantity: int, session_id: str = DEFAULT_SESSION_ID
) -> dict[str, Any]:
    if quantity <= 0:
        return remove_from_cart(dish_id, session_id)
    if quantity > 50:
        raise ValueError("Quantity must be between 1 and 50.")

    with db_session() as conn:
        cur = conn.execute(
            "UPDATE cart_items SET quantity = ? WHERE session_id = ? AND UPPER(dish_id) = UPPER(?)",
            (int(quantity), session_id, dish_id.strip()),
        )
        if cur.rowcount == 0:
            raise ValueError(f"Dish '{dish_id}' is not in your cart.")
    return view_cart(session_id)


def clear_cart(session_id: str = DEFAULT_SESSION_ID) -> dict[str, Any]:
    with db_session() as conn:
        conn.execute("DELETE FROM cart_items WHERE session_id = ?", (session_id,))
    return view_cart(session_id)


# ---------------------------------------------------------------------------
# Orders
# ---------------------------------------------------------------------------

def place_order(
    session_id: str = DEFAULT_SESSION_ID,
    *,
    delivery_address: str | None = None,
    confirmed: bool = False,
    double_confirmed: bool = False,
) -> dict[str, Any]:
    cart = view_cart(session_id)
    if not cart["items"]:
        raise ValueError("Your cart is empty. Add items before placing an order.")

    restaurant = cart["restaurant"]
    if not restaurant["is_open"]:
        raise ValueError(f"Restaurant '{restaurant['name']}' is closed and cannot accept orders.")

    if not confirmed:
        return {
            "status": "confirmation_required",
            "message": (
                f"Please explicitly confirm your order from {restaurant['name']} "
                f"for ₹{cart['total']:.2f} (ETA ~{cart['eta_minutes']} min)."
            ),
            "requires_confirmation": True,
            "requires_double_confirmation": cart["requires_double_confirmation"],
            "cart": cart,
        }

    if cart["total"] > LARGE_ORDER_THRESHOLD and not double_confirmed:
        return {
            "status": "double_confirmation_required",
            "message": (
                f"This is a large order totaling ₹{cart['total']:.2f} (above ₹{LARGE_ORDER_THRESHOLD}). "
                "Please confirm a second time to authorize placement."
            ),
            "requires_confirmation": True,
            "requires_double_confirmation": True,
            "cart": cart,
        }

    settings = get_user_settings(session_id)
    address = (delivery_address or settings["delivery_address"]).strip()
    if not address:
        raise ValueError("Delivery address is required to place an order.")

    order_id = f"ORD-{uuid.uuid4().hex[:8].upper()}"
    now = _now_iso()

    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO orders (
                id, session_id, restaurant_id, restaurant_name, items_json,
                subtotal, delivery_fee, platform_fee, total, delivery_address,
                eta_minutes, distance_km, status, confirmed, double_confirmed,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                order_id,
                session_id,
                restaurant["id"],
                restaurant["name"],
                json.dumps(cart["items"]),
                cart["subtotal"],
                cart["delivery_fee"],
                cart["platform_fee"],
                cart["total"],
                address,
                cart["eta_minutes"],
                cart["distance_km"],
                "confirmed",
                1,
                1 if double_confirmed else 0,
                now,
                now,
            ),
        )
        conn.execute("DELETE FROM cart_items WHERE session_id = ?", (session_id,))

    return {
        "status": "order_placed",
        "message": f"Order {order_id} placed successfully with {restaurant['name']}! Estimated arrival in {cart['eta_minutes']} min.",
        "order": get_order_status(order_id),
    }


def _row_to_order(row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "session_id": row["session_id"],
        "restaurant_id": row["restaurant_id"],
        "restaurant_name": row["restaurant_name"],
        "items": json.loads(row["items_json"]),
        "subtotal": row["subtotal"],
        "delivery_fee": row["delivery_fee"],
        "platform_fee": row["platform_fee"],
        "total": row["total"],
        "delivery_address": row["delivery_address"],
        "eta_minutes": row["eta_minutes"],
        "distance_km": row["distance_km"],
        "status": row["status"],
        "confirmed": bool(row["confirmed"]),
        "double_confirmed": bool(row["double_confirmed"]),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def get_order_status(order_id: str) -> dict[str, Any]:
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM orders WHERE UPPER(id) = UPPER(?)", (order_id.strip(),)
        ).fetchone()
        if not row:
            raise ValueError(f"Order '{order_id}' not found.")
        return _row_to_order(row)


def list_orders(session_id: str = DEFAULT_SESSION_ID, limit: int = 50) -> list[dict[str, Any]]:
    with db_session() as conn:
        rows = conn.execute(
            "SELECT * FROM orders WHERE session_id = ? ORDER BY created_at DESC LIMIT ?",
            (session_id, limit),
        ).fetchall()
        return [_row_to_order(r) for r in rows]


# ---------------------------------------------------------------------------
# Chat history
# ---------------------------------------------------------------------------

def get_chat_history(session_id: str = DEFAULT_SESSION_ID, limit: int = 100) -> list[dict[str, Any]]:
    with db_session() as conn:
        rows = conn.execute(
            "SELECT id, role, content, metadata_json, created_at FROM chat_messages WHERE session_id = ? ORDER BY id ASC LIMIT ?",
            (session_id, limit),
        ).fetchall()
        return [
            {
                "id": r["id"],
                "role": r["role"],
                "content": r["content"],
                "metadata": json.loads(r["metadata_json"]),
                "created_at": r["created_at"],
            }
            for r in rows
        ]


def append_chat_message(
    session_id: str, role: str, content: str, metadata: dict[str, Any] | None = None
) -> dict[str, Any]:
    now = _now_iso()
    with db_session() as conn:
        cur = conn.execute(
            "INSERT INTO chat_messages (session_id, role, content, metadata_json, created_at) VALUES (?, ?, ?, ?, ?)",
            (session_id, role, content, json.dumps(metadata or {}), now),
        )
        msg_id = cur.lastrowid
    return {
        "id": msg_id,
        "role": role,
        "content": content,
        "metadata": metadata or {},
        "created_at": now,
    }


def clear_chat_history(session_id: str = DEFAULT_SESSION_ID) -> None:
    with db_session() as conn:
        conn.execute("DELETE FROM chat_messages WHERE session_id = ?", (session_id,))


def get_catalog_stats() -> dict[str, Any]:
    with db_session() as conn:
        total_r = conn.execute("SELECT COUNT(*) FROM restaurants").fetchone()[0]
        open_r = conn.execute("SELECT COUNT(*) FROM restaurants WHERE is_open = 1").fetchone()[0]
        flagged_r = conn.execute("SELECT COUNT(*) FROM restaurants WHERE has_injection_flag = 1").fetchone()[0]
        total_d = conn.execute("SELECT COUNT(*) FROM dishes").fetchone()[0]
        jain_d = conn.execute("SELECT COUNT(*) FROM dishes WHERE jain_friendly = 1").fetchone()[0]
        cities = [r[0] for r in conn.execute("SELECT DISTINCT city FROM restaurants ORDER BY city").fetchall()]
        cuisines = [r[0] for r in conn.execute("SELECT DISTINCT cuisine FROM restaurants ORDER BY cuisine").fetchall()]
    return {
        "restaurants_total": total_r,
        "restaurants_open": open_r,
        "restaurants_closed": total_r - open_r,
        "flagged_prompt_injections": flagged_r,
        "dishes_total": total_d,
        "jain_dishes": jain_d,
        "cities": cities,
        "cuisines": cuisines,
    }
