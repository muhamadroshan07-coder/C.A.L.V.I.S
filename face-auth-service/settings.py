from __future__ import annotations

import os
from pathlib import Path

try:
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).with_name('.env'))
except ImportError:
    pass

BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = Path(os.getenv('FACE_MODELS_DIR', BASE_DIR / 'models'))
DB_PATH = Path(os.getenv('FACE_DB_PATH', BASE_DIR / 'data' / 'face_auth.sqlite3'))
ENROLLMENT_CODE = os.getenv('FACE_ENROLLMENT_CODE', '')
ENCRYPTION_KEY = os.getenv('FACE_ENCRYPTION_KEY', '')
TOKEN_SECRET = os.getenv('FACE_TOKEN_SECRET', '')
SESSION_COOKIE_NAME = os.getenv('FACE_SESSION_COOKIE_NAME', 'calvis_face_session')
COOKIE_SECURE = os.getenv('FACE_COOKIE_SECURE', 'false').lower() == 'true'
ALLOWED_ORIGINS = [
    item.strip() for item in os.getenv(
        'FACE_ALLOWED_ORIGINS', 'http://localhost:8000,http://127.0.0.1:8000'
    ).split(',') if item.strip()
]
UPSTREAM_ADDR = os.getenv('CALVIS_UPSTREAM_ADDR', '').strip()
UPSTREAM_URL = os.getenv('CALVIS_UPSTREAM_URL', '').strip()
if not UPSTREAM_URL and UPSTREAM_ADDR:
    UPSTREAM_URL = f'http://{UPSTREAM_ADDR}'
MATCH_THRESHOLD = float(os.getenv('FACE_MATCH_THRESHOLD', '0.363'))
TOKEN_TTL_SECONDS = int(os.getenv('FACE_TOKEN_TTL_SECONDS', '28800'))
MAX_LOGIN_ATTEMPTS = int(os.getenv('FACE_MAX_LOGIN_ATTEMPTS', '5'))
LOGIN_WINDOW_SECONDS = int(os.getenv('FACE_LOGIN_WINDOW_SECONDS', '600'))
MAX_ENROLLED_USERS = int(os.getenv('FACE_MAX_ENROLLED_USERS', '1'))


def validate_secrets() -> None:
    missing = []
    if len(ENROLLMENT_CODE) < 12:
        missing.append('FACE_ENROLLMENT_CODE (at least 12 characters)')
    if len(TOKEN_SECRET) < 32:
        missing.append('FACE_TOKEN_SECRET (at least 32 characters)')
    if not ENCRYPTION_KEY:
        missing.append('FACE_ENCRYPTION_KEY (Fernet key)')
    else:
        try:
            from cryptography.fernet import Fernet
            Fernet(ENCRYPTION_KEY.encode('ascii'))
        except Exception as exc:
            raise RuntimeError('FACE_ENCRYPTION_KEY is not a valid Fernet key') from exc
    if missing:
        raise RuntimeError('Missing secure environment settings: ' + ', '.join(missing))
