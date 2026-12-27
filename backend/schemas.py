"""Pydantic schemas for FastAPI REST endpoints."""

from __future__ import annotations

from typing import Any
from pydantic import BaseModel, Field


class AddToCartRequest(BaseModel):
    dish_id: str = Field(..., min_length=1, examples=["D0001"])
    quantity: int = Field(default=1, ge=1, le=50)
    enforce_safety: bool = True
    replace_other_restaurant: bool = False
    session_id: str = "default"


class UpdateCartQuantityRequest(BaseModel):
    quantity: int = Field(..., ge=0, le=50)
    session_id: str = "default"


class PlaceOrderRequest(BaseModel):
    session_id: str = "default"
    delivery_address: str | None = None
    confirmed: bool = False
    double_confirmed: bool = False


class SettingsUpdateRequest(BaseModel):
    session_id: str = "default"
    diet: str | None = None
    allergens: list[str] | None = None
    preferred_city: str | None = None
    delivery_address: str | None = None
    user_lat: float | None = None
    user_lng: float | None = None
    max_budget: int | None = None
    max_spice_level: int | None = None


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    session_id: str = "default"
    profile_override: dict[str, Any] | None = None


class DietaryCheckRequest(BaseModel):
    dish_id: str
    diet: str | None = None
    allergens: list[str] = Field(default_factory=list)
    jain_required: bool = False
