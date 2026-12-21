from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
import httpx
from .config import settings

app = FastAPI(title="Arena Play API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=settings.origins, allow_credentials=True,
                   allow_methods=["GET", "POST", "OPTIONS"], allow_headers=["*"])

class Credentials(BaseModel):
    email: EmailStr
    password: str

@app.get("/api/health")
async def health():
    return {"ok": True, "service": "arena-play-api"}

def headers():
    if not settings.supabase_anon_key:
        raise HTTPException(503, "Supabase is not configured")
    return {"apikey": settings.supabase_anon_key, "Content-Type": "application/json"}

@app.post("/api/auth/login")
async def login(data: Credentials):
    if not settings.supabase_url:
        raise HTTPException(503, "Supabase is not configured")
    async with httpx.AsyncClient(timeout=15) as client:
        res = await client.post(settings.supabase_url.rstrip("/") + "/auth/v1/token?grant_type=password",
                                headers=headers(), json=data.model_dump())
    if res.status_code >= 400:
        raise HTTPException(res.status_code, "ورود ناموفق بود")
    return res.json()

@app.get("/api/me")
async def me(authorization: str | None = Header(default=None)):
    if not authorization:
        raise HTTPException(401, "ورود لازم است")
    if not settings.supabase_url:
        raise HTTPException(503, "Supabase is not configured")
    async with httpx.AsyncClient(timeout=15) as client:
        res = await client.get(settings.supabase_url.rstrip("/") + "/auth/v1/user",
                               headers={**headers(), "Authorization": authorization})
    if res.status_code >= 400:
        raise HTTPException(401, "نشست معتبر نیست")
    return res.json()
