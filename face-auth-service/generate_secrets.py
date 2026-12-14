from __future__ import annotations

import base64
import secrets
from pathlib import Path

folder = Path(__file__).resolve().parent
env_file = folder / '.env'
if env_file.exists():
    raise SystemExit('.env already exists. Keep it and do not overwrite your existing secrets.')

# Fernet keys are URL-safe base64-encoded 32-byte keys. This generator uses only
# Python's standard library so secrets can be created without installing OpenCV.
fernet_key = base64.urlsafe_b64encode(secrets.token_bytes(32)).decode('ascii')
values = {
    'FACE_ENROLLMENT_CODE': secrets.token_urlsafe(24),
    'FACE_ENCRYPTION_KEY': fernet_key,
    'FACE_TOKEN_SECRET': secrets.token_hex(48),
    'FACE_ALLOWED_ORIGINS': 'http://localhost:8000,http://127.0.0.1:8000',
    'FACE_DB_PATH': './data/face_auth.sqlite3',
    'FACE_MODELS_DIR': './models',
    'FACE_MATCH_THRESHOLD': '0.363',
    'FACE_TOKEN_TTL_SECONDS': '28800',
    'FACE_COOKIE_SECURE': 'false',
    'FACE_MAX_ENROLLED_USERS': '1',
    'FACE_MAX_LOGIN_ATTEMPTS': '5',
    'FACE_LOGIN_WINDOW_SECONDS': '600',
}
env_file.write_text('\n'.join(f'{key}={value}' for key, value in values.items()) + '\n', encoding='utf-8')
try:
    env_file.chmod(0o600)
except OSError:
    pass
print('Created face-auth-service/.env with fresh secrets.')
print('Copy values into your backend host secret settings. Never commit or share .env.')
print('The enrollment code is stored in .env; use it only for people you authorize to enroll.')
