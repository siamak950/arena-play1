# FastAPI proxy bootstrap (partial; continuation expected)
import os, time
from uuid import UUID
from dotenv import load_dotenv
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, Field
from supabase import create_client

load_dotenv()
URL = os.environ["SUPABASE_URL"]
PUBLIC_KEY = os.environ["SUPABASE_PUBLISHABLE_KEY"]
SECRET_KEY = os.environ["SUPABASE_SECRET_KEY"]
public_sb = create_client(URL, PUBLIC_KEY)
admin_sb = create_client(URL, SECRET_KEY)   # never send this key to Expo

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:8081"],
                   allow_credentials=False, allow_methods=["*"], allow_headers=["*"])
bearer = HTTPBearer(auto_error=False)
