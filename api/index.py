import sys
from pathlib import Path

# Add backend/ to Python path so `app.*` imports resolve on Vercel
BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database import init_db  # noqa: E402
from app.main import app  # noqa: E402, F401

# Ensure database tables exist in serverless cold starts
init_db()
