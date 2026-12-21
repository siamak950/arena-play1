# Arena Play API

Run locally:

```bash
cd backend
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Set Supabase URL and anon key in the environment. The service-role key is server-only and is not used by this starter API. Configure CORS with the deployed frontend origin before production.
