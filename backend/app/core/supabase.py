import os

from dotenv import load_dotenv
from supabase import Client, create_client

load_dotenv()

_supabase_url = os.getenv("SUPABASE_URL", "")
_supabase_key = os.getenv("SUPABASE_KEY", "")

if not _supabase_url or not _supabase_key:
    raise RuntimeError(
        "SUPABASE_URL and SUPABASE_KEY must be set. Copy backend/.env.example to backend/.env"
    )

supabase: Client = create_client(_supabase_url, _supabase_key)
