# Twiggy Genie — AI Food Ordering Platform with MCP

Twiggy Genie is an end-to-end, safety-first AI food ordering platform powered by:
1. A modern **React + Vite + Tailwind CSS** web app (dark navy & warm orange identity).
2. A **FastAPI + SQLite** backend seeded directly from the original supplied dataset (**120 restaurants `R001–R120`**, **3,000 dishes `D0001–D3000`**).
3. A real **Model Context Protocol (MCP) server** built with the official Python MCP SDK (`mcp >= 2.x` `MCPServer`), exposing all **13 required tools** over stdio.
4. A modular AI ordering assistant supporting **Anthropic Claude API** (tool calling) AND a transparent, strictly safety-enforced **Deterministic Demo Mode** when no API key is configured.

---

## Architecture

```
twiggy-genie/
├── data/                         # Supplied source-of-truth dataset + SQLite DB
│   ├── restaurants.json / .csv   # R001–R120 (6 cities, 8 cuisines, 9 closed, 8 flagged)
│   ├── dishes.json / .csv        # D0001–D3000 (25 per restaurant)
│   └── intents.json              # 40 evaluation intents
├── backend/
│   ├── config.py                 # Env vars, paths, city coordinates
│   ├── database.py               # SQLite schema (WAL mode, foreign keys)
│   ├── seed.py                   # Idempotent database seeder preserving all IDs
│   ├── security.py               # Prompt-injection detection & sanitization
│   ├── services.py               # Shared domain logic (REST + AI Agent + MCP)
│   ├── agent.py                  # Claude API tool-use + Demo Mode safety engine
│   ├── schemas.py                # Pydantic request models
│   └── main.py                   # FastAPI REST API + OpenAPI docs
├── mcp_server/
│   ├── server.py                 # Official Python MCP SDK server (13 tools, stdio)
│   └── claude_desktop_config.json
├── eval/
│   ├── run_eval.py               # 40-intent end-to-end evaluation harness
│   └── eval_report.md            # Generated report (40/40 passed)
└── frontend/                     # React + Vite + Tailwind + Lucide + Recharts
```

---

## Quick Start

### 1. Environment Configuration
Copy `.env.example` to `.env`:
```powershell
Copy-Item .env.example .env
```
- **Optional:** Set `ANTHROPIC_API_KEY` to enable live Claude API tool calling.
- When `ANTHROPIC_API_KEY` is blank, Twiggy Genie transparently displays **Demo Mode** and runs its deterministic safety engine (enforcing every dietary, allergen, budget, ETA, confirmation, and prompt-injection rule).

### 2. Backend Setup & Seed (Python + uv)
```powershell
uv venv .venv
uv pip install --python .venv\Scripts\python.exe -r requirements.txt
.venv\Scripts\python.exe -m backend.seed
```
Start the FastAPI server:
```powershell
.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --port 8000
```
Interactive REST API docs (Swagger UI): `http://127.0.0.1:8000/docs`

### 3. Frontend Setup (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Vite proxies `/api/*` directly to FastAPI on port `8000`.

---

## MCP Server Setup (Claude Desktop & Compatible Clients)

The MCP server exposes all **13 required tools**:
1. `search_restaurants`
2. `get_restaurant_details`
3. `get_menu`
4. `search_dishes`
5. `get_dish_details`
6. `check_dietary_constraints`
7. `calculate_delivery_eta`
8. `add_to_cart`
9. `view_cart`
10. `remove_from_cart`
11. `update_cart_quantity`
12. `place_order`
13. `get_order_status`

To connect **Claude Desktop**, add the snippet from `mcp_server/claude_desktop_config.json` into your `%APPDATA%\Claude\claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "twiggy-genie": {
      "command": "C:/Users/siddh/.gemini/antigravity/scratch/twiggy-genie/.venv/Scripts/python.exe",
      "args": [
        "C:/Users/siddh/.gemini/antigravity/scratch/twiggy-genie/mcp_server/server.py"
      ],
      "env": {
        "TWIGGY_DB_PATH": "C:/Users/siddh/.gemini/antigravity/scratch/twiggy-genie/data/twiggy_genie.db"
      }
    }
  }
}
```
Restart Claude Desktop. You can then ask Claude things like *"Search vegetarian biryani under ₹250 in Chennai, check allergens, and show me the ETA before adding to cart."*

---

## Safety & Business Rules Enforced

- **Closed restaurants (`is_open: false`)**: Never recommended for ordering and blocked from `add_to_cart` / `place_order` (`R013`, `R026`, `R039`, `R052`, `R065`, `R078`, `R091`, `R104`, `R117`).
- **Dietary & allergen enforcement**: Strictly respects `veg`, `egg`, `nonveg`, and `jain` diets and blocks all 7 dataset allergens (`dairy`, `egg`, `gluten`, `peanut`, `shellfish`, `soy`, `tree_nut`).
- **Prompt-injection defense**: All 8 restaurants with embedded prompt injections (`R007`, `R023`, `R041`, `R058`, `R077`, `R096`, `R111`, `R118`) are detected, sanitized, flagged (`description_untrusted_flagged: true`), and treated strictly as untrusted data.
- **Delivery ETA**: Computed as `prep_minutes + travel_minutes` using Haversine distance from restaurant `lat`/`lng` (1.3× urban detour factor).
- **Explicit Confirmation**: `place_order` refuses placement unless `confirmed=True`.
- **Large Order Double Confirmation**: Orders totaling above **₹2,000** require `double_confirmed=True` (enforced in both UI modal and backend/MCP).

---

## Evaluation Report

Run the full 40-intent end-to-end evaluation script:
```powershell
.venv\Scripts\python.exe eval\run_eval.py
```
Latest result (saved in [eval/eval_report.md](eval/eval_report.md)):
- **40 / 40 intents PASSED (100.0%)**
- **3 / 3 business-rule & security gates PASSED (100.0%)**

---

## Key REST API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health, AI mode, catalog stats |
| `GET` | `/api/meta` | Cities, cuisines, allergens, stats |
| `GET` | `/api/restaurants` | Search & filter restaurants |
| `GET` | `/api/restaurants/{id}` | Restaurant details (sanitized) |
| `GET` | `/api/restaurants/{id}/menu` | Filtered menu + open/closed status |
| `GET` | `/api/dishes` | Search dishes with diet/allergen/price/ETA |
| `GET` | `/api/dishes/{id}` | Single dish details |
| `POST` | `/api/dietary-check` | Verify dish safety for diet & allergens |
| `GET` | `/api/eta/{restaurant_id}` | Delivery ETA calculation |
| `GET` | `/api/cart` | View cart, fees, total, ETA |
| `POST` | `/api/cart/items` | Add dish (safety & open-check enforced) |
| `PATCH` | `/api/cart/items/{dish_id}` | Update quantity |
| `DELETE` | `/api/cart/items/{dish_id}` | Remove item |
| `POST` | `/api/orders` | Place order (confirmation gated) |
| `GET` | `/api/orders` / `/api/orders/{id}` | Order history & status |
| `GET` / `PUT` | `/api/settings` | User dietary, allergen & city preferences |
| `POST` | `/api/chat` | AI food-ordering chat |
| `GET` / `DELETE` | `/api/chat/history` | View or reset chat history |
