import hashlib, hmac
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
    check = "\n".join(f"{k}={v}" for k, v in sorted(values.items()))
    expected = hmac.new(secret, check.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, received_hash):
        raise ValueError("Invalid Telegram signature")
    return values
