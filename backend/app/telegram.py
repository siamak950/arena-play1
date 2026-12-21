import hashlib, hmac, json, time
from urllib.parse import parse_qsl
from .config import settings

def verify_telegram_init_data(init_data: str, max_age_seconds: int = 86400) -> dict:
    if not settings.telegram_bot_token:
        raise ValueError("Telegram bot token is not configured")
    values = dict(parse_qsl(init_data, keep_blank_values=True))
    received_hash = values.pop("hash", "")
    if not received_hash:
        raise ValueError("Missing Telegram signature")
    secret = hmac.new(b"WebAppData", settings.telegram_bot_token.encode(), hashlib.sha256).digest()
    check = "\\n".join(f"{k}={v}" for k, v in sorted(values.items()))
    expected = hmac.new(secret, check.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, received_hash):
        raise ValueError("Invalid Telegram signature")
    try:
        auth_date = int(values["auth_date"])
    except (KeyError, ValueError):
        raise ValueError("Invalid Telegram auth date")
    if auth_date > int(time.time()) + 60 or int(time.time()) - auth_date > max_age_seconds:
        raise ValueError("Expired Telegram session")
    user = json.loads(values.get("user", "{}"))
    if not isinstance(user, dict) or not user.get("id"):
        raise ValueError("Telegram user is missing")
    return {"user": user, "auth_date": auth_date}
