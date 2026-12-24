# ARENA PLAY

پلتفرم بازی فارسی و راست‌چین با نسخه وب و اندروید.

## وضعیت بازی‌ها
- بازی‌های قبلی از منوی برنامه و فایل‌های اجرایی حذف شده‌اند.
- تا زمان دریافت لینک بازی جدید، بخش بازی خالی می‌ماند.

## اتصال Supabase
- پروژه متصل: `picnglvztaremrbbcxii`.
- اپ از کلید عمومی publishable استفاده می‌کند. آدرس و کلید پیش‌فرض در کلاینت قرار داده شده‌اند؛ در صورت نیاز می‌توان آن‌ها را با `EXPO_PUBLIC_SUPABASE_URL` و `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` در محیط build جایگزین کرد.
- کلید `service_role` هرگز نباید در اپ یا مخزن GitHub قرار بگیرد.
- حساب‌های جدید از طریق trigger دیتابیس پروفایل بازیکن می‌گیرند و با ۱۰۰ سکه آزمایشی شروع می‌کنند.

## فناوری
- Frontend: Expo Router / React Native، Android و Web.
- بازی جدید: کمانداران دوئل، رقابت آنلاین یک‌به‌یک با حساب مشترک Arena Play و داوری امتیاز در Supabase.
- Backend: FastAPI برای health و مسیرهای پایه احراز هویت.
- Database/Auth: Supabase Postgres و Auth.
- CI: تست Backend، بررسی TypeScript و export وب.

## اجرای محلی
Backend:
```bash
cd backend
pip install -r requirements.txt
pytest
uvicorn app.main:app --reload --port 8000
```

Frontend:
```bash
cd frontend
npm install
npm run typecheck
npm run web
npm run build:web
```
خروجی وب در `frontend/dist/` ساخته می‌شود.

## وضعیت انتشار و موارد باقی‌مانده
- بازسازی مستقل است، نه بازیابی بایت‌به‌بایت فایل‌های محیط قبلی.
- CI روی آخرین نسخه بررسی شده و تست Backend، TypeScript و خروجی وب موفق بوده‌اند.
- جریان اتاق آنلاین و توابع دیتابیس پیاده شده‌اند، اما هنوز با دو یا چند حساب واقعی و دستگاه‌های جداگانه تست نهایی نشده‌اند.
- انتشار عمومی وب هنوز انجام نشده است. ساخت پروژه Pages در Cloudflare به‌دلیل خطای داخلی اتصال GitHub متوقف شد؛ پروژه Pages قبلی کاربر دست‌نخورده باقی ماند.
- اتصال Telegram Mini App و ربات، ساخت APK امضاشده و تست روی موبایل هنوز باقی مانده‌اند.
- این نسخه از سکه آزمایشی داخل بازی استفاده می‌کند و پرداخت یا پول واقعی ندارد.

## Migrationهای دیتابیس
- `202612220001_fix_game_finish_round_ambiguous_delete.sql`: رفع ابهام در تسویه دور.
- `202612220002_game_leave_room.sql`: خروج امن، انتقال مالکیت و بازپرداخت ورودی در صورت خروج پیش از شروع دور.
- `202612220003_hide_other_players_cup_choice.sql`: مخفی‌کردن انتخاب دیگر بازیکنان تا پایان دور.

## بکاپ
شاخه `backup/arena-play-2026-12-22` برای نگهداری نسخه پشتیبان ساخته شده است.
