class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
class RefreshBody(BaseModel):
    refresh_token: str
class RoomBody(BaseModel):
    stake: int = Field(gt=0, le=10_000_000)
class SettleBody(BaseModel):
    winner_id: UUID
    payout: int = Field(gt=0, le=20_000_000)

def session_json(auth_response):
    s = getattr(auth_response, "session", None)
    u = getattr(auth_response, "user", None)
    return {"user_id": str(u.id) if u else None,
            "session": ({"access_token": s.access_token,
                          "refresh_token": s.refresh_token,
                          "expires_at": s.expires_at} if s else None)}

def current_user(c: HTTPAuthorizationCredentials = Depends(bearer)) -> UUID:
    if not c:
        raise HTTPException(401, "missing bearer token")
    try:
        verified = public_sb.auth.get_claims(c.credentials)
        claims = getattr(verified, "claims", None)
        if claims is None and isinstance(verified, dict):
            claims = verified.get("claims")
        if not claims or int(claims.get("exp", 0)) <= int(time.time()):
            raise ValueError("expired or invalid token")
        return UUID(claims["sub"])
    except Exception:
        raise HTTPException(401, "invalid or expired bearer token")

@app.post("/auth/signup")
def signup(body: Credentials):
    try:
        r = public_sb.auth.sign_up(email=body.email, password=body.password)
        return session_json(r)
    except Exception:
        raise HTTPException(400, "sign-up failed")

@app.post("/auth/login")
def login(body: Credentials):
    try:
        r = public_sb.auth.sign_in_with_password(email=body.email, password=body.password)
        return session_json(r)
    except Exception:
        raise HTTPException(401, "invalid credentials")

@app.post("/auth/refresh")
def refresh(body: RefreshBody):
    try:
        return session_json(public_sb.auth.refresh_session(body.refresh_token))
    except Exception:
        raise HTTPException(401, "invalid refresh token")

@app.get("/me")
def me(uid: UUID = Depends(current_user)):
    r = admin_sb.table("profiles").select("id,display_name,created_at").eq("id", str(uid)).single().execute()
    b = admin_sb.table("coin_balances").select("balance").eq("user_id", str(uid)).single().execute()
    return {"profile": r.data, "balance": b.data["balance"]}

@app.post("/rooms")
def create_room(body: RoomBody, uid: UUID = Depends(current_user)):
    r = admin_sb.rpc("create_room_and_debit", {"p_actor": str(uid), "p_stake": body.stake}).execute()
    return {"room_id": r.data}

@app.post("/rooms/{room_id}/join")
def join_room(room_id: UUID, uid: UUID = Depends(current_user)):
    r = admin_sb.rpc("join_room_and_debit", {"p_actor": str(uid), "p_room": str(room_id)}).execute()
    return r.data

@app.post("/rooms/{room_id}/settle")
def settle(room_id: UUID, body: SettleBody, uid: UUID = Depends(current_user)):
    r = admin_sb.rpc("settle_game", {"p_actor": str(uid), "p_room": str(room_id),
                                      "p_winner": str(body.winner_id), "p_payout": body.payout}).execute()
    return r.data

# Run: uvicorn main:app --reload --host 0.0.0.0 --port 8000
