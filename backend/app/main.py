from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
import httpx
from .config import settings
from .telegram import verify_telegram_init_data

app = FastAPI(title="Arena Play API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "apikey"],
)

RPC_ALLOWLIST = {
    "game_play_solo", "game_room_snapshot", "game_finish_round",
    "hokm_create_room", "hokm_get_state", "hokm_start_room",
    "hokm_play_card", "hokm_choose_trump",
}

def supabase_headers(token: str | None = None) -> dict[str, str]:
    if not settings.supabase_url or not settings.supabase_anon_key:
        raise HTTPException(503, "Supabase is not configured")
    headers = {"apikey": settings.supabase_anon_key, "Content-Type": "application/json"}
    if token:
        headers["Authorization"] = token if token.lower().startswith("bearer ") else f"Bearer {token}"
    return headers

@app.post("/api/telegram/verify")
async def telegram_verify(request: Request):
    init_data = request.headers.get("X-Telegram-Init-Data", "")
    if not init_data:
        raise HTTPException(401, "Telegram initData is required")
    try:
        return verify_telegram_init_data(init_data)
    except (ValueError, TypeError):
        raise HTTPException(401, "Invalid or expired Telegram session")

@app.get("/api/health")
async def health():
    return {"ok": True, "service": "arena-play-api"}

@app.get("/api/me")
async def me(request: Request):
    auth = request.headers.get("authorization")
    if not auth:
        raise HTTPException(401, "Authentication required")
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.get(f"{settings.supabase_url.rstrip('/')}/auth/v1/user",
                             headers=supabase_headers(auth))
    if r.status_code >= 400:
        raise HTTPException(r.status_code, "Authentication failed")
    return r.json()

@app.post("/api/auth/login")
async def login(payload: dict):
    email, password = payload.get("email"), payload.get("password")
    if not isinstance(email, str) or not isinstance(password, str) or not password:
        raise HTTPException(422, "Email and password are required")
    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.post(f"{settings.supabase_url.rstrip('/')}/auth/v1/token?grant_type=password",
                              headers=supabase_headers(), json={"email": email, "password": password})
    if r.status_code >= 400:
        raise HTTPException(r.status_code, "Login failed")
    return r.json()

@app.post("/api/auth/register")
async def register(payload: dict):
    email, password = payload.get("email"), payload.get("password")
    if not isinstance(email, str) or not isinstance(password, str) or len(password) < 8:
        raise HTTPException(422, "A valid email and password of at least 8 characters are required")
    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.post(f"{settings.supabase_url.rstrip('/')}/auth/v1/signup",
                              headers=supabase_headers(), json=payload)
    if r.status_code >= 400:
        raise HTTPException(r.status_code, "Registration failed")
    return r.json()

@app.get("/api/wallet/ledger")
async def wallet_ledger(request: Request):
    auth = request.headers.get("authorization")
    if not auth:
        raise HTTPException(401, "Authentication required")
    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.get(f"{settings.supabase_url.rstrip('/')}/rest/v1/transactions",
            headers={**supabase_headers(auth), "Prefer": "count=exact"},
            params={"select": "*", "order": "created_at.desc", "limit": "100"})
    if r.status_code >= 400:
        raise HTTPException(r.status_code, "Could not load wallet")
    return r.json()

@app.get("/api/cup/rooms")
async def cup_rooms(request: Request):
    auth = request.headers.get("authorization")
    if not auth:
        raise HTTPException(401, "Authentication required")
    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.get(
            f"{settings.supabase_url.rstrip('/')}/rest/v1/game_rooms",
            headers=supabase_headers(auth),
            params={"select": "*", "order": "created_at.desc", "limit": "50"},
        )
    if r.status_code >= 400:
        raise HTTPException(r.status_code, "Could not load rooms")
    return r.json()

@app.post("/api/cup/rooms")
async def create_cup_room(payload: dict, request: Request):
    auth = request.headers.get("authorization")
    if not auth:
        raise HTTPException(401, "Authentication required")
    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.post(
            f"{settings.supabase_url.rstrip('/')}/rest/v1/game_rooms",
            headers={**supabase_headers(auth), "Prefer": "return=representation"},
            json=payload,
        )
    if r.status_code >= 400:
        raise HTTPException(r.status_code, "Could not create room")
    return r.json()

@app.post("/api/rpc/{name}")
async def rpc(name: str, payload: dict, request: Request):
    if name not in RPC_ALLOWLIST:
        raise HTTPException(404, "Unknown operation")
    auth = request.headers.get("authorization")
    if not auth:
        raise HTTPException(401, "Authentication required")
    async with httpx.AsyncClient(timeout=25) as client:
        r = await client.post(f"{settings.supabase_url.rstrip('/')}/rest/v1/rpc/{name}",
                              headers=supabase_headers(auth), json=payload)
    if r.status_code >= 400:
        raise HTTPException(r.status_code, "Game operation failed")
    return r.json() if r.content else {"ok": True}
