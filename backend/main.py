"""FastAPI REST API for Twiggy Genie."""

from __future__ import annotations

from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from backend import agent, services
from backend.config import ALLERGENS, CITIES, CORS_ORIGINS, DEFAULT_SESSION_ID, LARGE_ORDER_THRESHOLD
from backend.schemas import (
    AddToCartRequest,
    ChatRequest,
    DietaryCheckRequest,
    PlaceOrderRequest,
    SettingsUpdateRequest,
    UpdateCartQuantityRequest,
)
from backend.seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    seed_database(force_refresh=False)
    yield


app = FastAPI(
    title="Twiggy Genie API",
    description=(
        "AI-powered food ordering platform API with strict dietary/allergen safety, "
        "prompt-injection defense, smart cart confirmation, and paired MCP server."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", tags=["System"])
def health_check() -> dict[str, Any]:
    stats = services.get_catalog_stats()
    return {
        "status": "ok",
        "service": "twiggy-genie-api",
        "ai": agent.get_ai_mode(),
        "large_order_threshold": LARGE_ORDER_THRESHOLD,
        "catalog": stats,
    }


@app.get("/api/meta", tags=["System"])
def get_meta() -> dict[str, Any]:
    stats = services.get_catalog_stats()
    return {
        "cities": CITIES,
        "allergens": ALLERGENS,
        "cuisines": stats["cuisines"],
        "ai": agent.get_ai_mode(),
        "stats": stats,
        "large_order_threshold": LARGE_ORDER_THRESHOLD,
    }


# ---------------------------------------------------------------------------
# Restaurants & Dishes
# ---------------------------------------------------------------------------

@app.get("/api/restaurants", tags=["Discovery"])
def list_restaurants(
    city: str | None = None,
    cuisine: str | None = None,
    query: str | None = None,
    min_rating: float | None = Query(default=None, ge=0, le=5),
    price_band: int | None = Query(default=None, ge=1, le=4),
    only_open: bool = False,
    limit: int = Query(default=60, ge=1, le=120),
) -> list[dict[str, Any]]:
    return services.search_restaurants(
        city=city,
        cuisine=cuisine,
        query=query,
        min_rating=min_rating,
        price_band=price_band,
        only_open=only_open,
        limit=limit,
    )


@app.get("/api/restaurants/{restaurant_id}", tags=["Discovery"])
def restaurant_detail(restaurant_id: str) -> dict[str, Any]:
    try:
        return services.get_restaurant_details(restaurant_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.get("/api/restaurants/{restaurant_id}/menu", tags=["Discovery"])
def restaurant_menu(
    restaurant_id: str,
    veg_type: str | None = None,
    jain_only: bool = False,
    exclude_allergens: str | None = Query(default=None, description="Comma-separated allergen names"),
    max_price: float | None = None,
    min_spice: int | None = Query(default=None, ge=0, le=5),
    max_spice: int | None = Query(default=None, ge=0, le=5),
) -> dict[str, Any]:
    allergens = [a.strip() for a in exclude_allergens.split(",")] if exclude_allergens else []
    try:
        return services.get_menu(
            restaurant_id,
            veg_type=veg_type,
            jain_only=jain_only,
            exclude_allergens=allergens,
            max_price=max_price,
            min_spice=min_spice,
            max_spice=max_spice,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.get("/api/dishes", tags=["Discovery"])
def list_dishes(
    query: str | None = None,
    city: str | None = None,
    cuisine: str | None = None,
    restaurant_id: str | None = None,
    diet: str | None = None,
    veg_type: str | None = None,
    jain_only: bool = False,
    exclude_allergens: str | None = None,
    max_price: float | None = None,
    min_spice: int | None = Query(default=None, ge=0, le=5),
    max_spice: int | None = Query(default=None, ge=0, le=5),
    max_eta_minutes: int | None = None,
    only_open: bool = True,
    sort_by: str = "rating",
    limit: int = Query(default=24, ge=1, le=100),
) -> list[dict[str, Any]]:
    allergens = [a.strip() for a in exclude_allergens.split(",")] if exclude_allergens else []
    return services.search_dishes(
        query=query,
        city=city,
        cuisine=cuisine,
        restaurant_id=restaurant_id,
        diet=diet,
        veg_type=veg_type,
        jain_only=jain_only,
        exclude_allergens=allergens,
        max_price=max_price,
        min_spice=min_spice,
        max_spice=max_spice,
        max_eta_minutes=max_eta_minutes,
        only_open=only_open,
        sort_by=sort_by,
        limit=limit,
    )


@app.get("/api/dishes/{dish_id}", tags=["Discovery"])
def dish_detail(dish_id: str) -> dict[str, Any]:
    try:
        return services.get_dish_details(dish_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.post("/api/dietary-check", tags=["Safety"])
def dietary_check(req: DietaryCheckRequest) -> dict[str, Any]:
    try:
        return services.check_dietary_constraints(
            req.dish_id,
            diet=req.diet,
            allergens=req.allergens,
            jain_required=req.jain_required,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.get("/api/eta/{restaurant_id}", tags=["Discovery"])
def get_eta(
    restaurant_id: str,
    user_lat: float | None = None,
    user_lng: float | None = None,
    dish_id: str | None = None,
    session_id: str = DEFAULT_SESSION_ID,
) -> dict[str, Any]:
    try:
        return services.calculate_delivery_eta(
            restaurant_id,
            user_lat=user_lat,
            user_lng=user_lng,
            dish_id=dish_id,
            session_id=session_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ---------------------------------------------------------------------------
# Smart Cart
# ---------------------------------------------------------------------------

@app.get("/api/cart", tags=["Cart"])
def get_cart(session_id: str = DEFAULT_SESSION_ID) -> dict[str, Any]:
    return services.view_cart(session_id)


@app.post("/api/cart/items", tags=["Cart"])
def add_cart_item(req: AddToCartRequest) -> dict[str, Any]:
    try:
        return services.add_to_cart(
            req.dish_id,
            quantity=req.quantity,
            session_id=req.session_id,
            enforce_safety=req.enforce_safety,
            replace_other_restaurant=req.replace_other_restaurant,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.patch("/api/cart/items/{dish_id}", tags=["Cart"])
def update_cart_item(dish_id: str, req: UpdateCartQuantityRequest) -> dict[str, Any]:
    try:
        return services.update_cart_quantity(dish_id, req.quantity, session_id=req.session_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.delete("/api/cart/items/{dish_id}", tags=["Cart"])
def delete_cart_item(dish_id: str, session_id: str = DEFAULT_SESSION_ID) -> dict[str, Any]:
    return services.remove_from_cart(dish_id, session_id=session_id)


@app.delete("/api/cart", tags=["Cart"])
def clear_cart_route(session_id: str = DEFAULT_SESSION_ID) -> dict[str, Any]:
    return services.clear_cart(session_id=session_id)


# ---------------------------------------------------------------------------
# Orders
# ---------------------------------------------------------------------------

@app.post("/api/orders", tags=["Orders"])
def create_order(req: PlaceOrderRequest) -> dict[str, Any]:
    try:
        return services.place_order(
            session_id=req.session_id,
            delivery_address=req.delivery_address,
            confirmed=req.confirmed,
            double_confirmed=req.double_confirmed,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.get("/api/orders", tags=["Orders"])
def get_orders(session_id: str = DEFAULT_SESSION_ID) -> list[dict[str, Any]]:
    return services.list_orders(session_id=session_id)


@app.get("/api/orders/{order_id}", tags=["Orders"])
def get_order(order_id: str) -> dict[str, Any]:
    try:
        return services.get_order_status(order_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ---------------------------------------------------------------------------
# User Settings
# ---------------------------------------------------------------------------

@app.get("/api/settings", tags=["Settings"])
def read_settings(session_id: str = DEFAULT_SESSION_ID) -> dict[str, Any]:
    return services.get_user_settings(session_id=session_id)


@app.put("/api/settings", tags=["Settings"])
def save_settings(req: SettingsUpdateRequest) -> dict[str, Any]:
    try:
        return services.update_user_settings(
            session_id=req.session_id,
            diet=req.diet,
            allergens=req.allergens,
            preferred_city=req.preferred_city,
            delivery_address=req.delivery_address,
            user_lat=req.user_lat,
            user_lng=req.user_lng,
            max_budget=req.max_budget,
            max_spice_level=req.max_spice_level,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


# ---------------------------------------------------------------------------
# AI Ordering Chat
# ---------------------------------------------------------------------------

@app.get("/api/chat/history", tags=["AI Assistant"])
def chat_history(session_id: str = DEFAULT_SESSION_ID) -> list[dict[str, Any]]:
    return services.get_chat_history(session_id=session_id)


@app.delete("/api/chat/history", tags=["AI Assistant"])
def reset_chat(session_id: str = DEFAULT_SESSION_ID) -> dict[str, str]:
    services.clear_chat_history(session_id=session_id)
    return {"status": "cleared"}


@app.post("/api/chat", tags=["AI Assistant"])
def chat(req: ChatRequest) -> dict[str, Any]:
    return agent.process_chat_message(
        message=req.message,
        session_id=req.session_id,
        profile_override=req.profile_override,
        persist=True,
    )
