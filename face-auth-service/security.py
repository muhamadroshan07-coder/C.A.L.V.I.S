from __future__ import annotations

import hashlib
import hmac
import secrets
from cryptography.fernet import Fernet, InvalidToken

from settings import ENCRYPTION_KEY, TOKEN_SECRET


def create_access_token() -> str:
    """Create a high-entropy opaque session token; expiry/revocation live in SQLite."""
    return secrets.token_urlsafe(32)


def hash_access_token(token: str) -> str:
    """Keyed digest so a database leak does not expose usable session cookies."""
    return hmac.new(
        TOKEN_SECRET.encode('utf-8'), token.encode('utf-8'), hashlib.sha256
    ).hexdigest()


def encrypt_embedding(vector_bytes: bytes) -> bytes:
    return Fernet(ENCRYPTION_KEY.encode('ascii')).encrypt(vector_bytes)


def decrypt_embedding(ciphertext: bytes) -> bytes:
    try:
        return Fernet(ENCRYPTION_KEY.encode('ascii')).decrypt(ciphertext)
    except (InvalidToken, ValueError) as exc:
        raise RuntimeError('Could not decrypt stored face template; check FACE_ENCRYPTION_KEY') from exc
