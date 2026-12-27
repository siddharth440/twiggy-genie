"""Configuration and constants for Twiggy Genie."""

from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

DATA_DIR = BASE_DIR / "data"
DB_PATH = Path(os.getenv("TWIGGY_DB_PATH", str(DATA_DIR / "twiggy_genie.db")))
if not DB_PATH.is_absolute():
    DB_PATH = BASE_DIR / DB_PATH

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "").strip()
ANTHROPIC_MODEL = os.getenv("ANTHROPIC_MODEL", "claude-3-5-sonnet-latest").strip()

BACKEND_HOST = os.getenv("BACKEND_HOST", "127.0.0.1")
BACKEND_PORT = int(os.getenv("BACKEND_PORT", "8000"))
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
    ).split(",")
    if origin.strip()
]

DEFAULT_SESSION_ID = os.getenv("DEFAULT_SESSION_ID", "default")
LARGE_ORDER_THRESHOLD = int(os.getenv("LARGE_ORDER_THRESHOLD", "2000"))
DELIVERY_FEE = 29
PLATFORM_FEE = 5

# Representative city center coordinates (used when user does not specify exact lat/lng)
CITY_COORDS: dict[str, tuple[float, float]] = {
    "Bengaluru": (12.9716, 77.5946),
    "Mumbai": (19.0760, 72.8777),
    "Delhi": (28.6139, 77.2090),
    "Hyderabad": (17.3850, 78.4867),
    "Chennai": (13.0827, 80.2707),
    "Pune": (18.5204, 73.8567),
}

CITIES = list(CITY_COORDS.keys())
ALLERGENS = ["dairy", "egg", "gluten", "peanut", "shellfish", "soy", "tree_nut"]
VEG_TYPES = ["veg", "egg", "nonveg"]
DIET_OPTIONS = ["veg", "egg", "nonveg", "jain"]
