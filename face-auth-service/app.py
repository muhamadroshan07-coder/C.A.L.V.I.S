from __future__ import annotations

import asyncio
import hmac
import os
import re
import secrets
import sqlite3
import threading
import time
import uuid
from collections import defaultdict, deque
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

import httpx
import numpy as np
from fastapi import Depends, FastAPI, Header, HTTPException, Request, Response, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse, StreamingResponse
from pydantic import BaseModel, Field, field_validator
from starlette.background import BackgroundTask

import settings
from face_engine import FaceEngine, FaceInputError
from security import create_access_token, decrypt_embedding, encrypt_embedding, hash_access_token

app = FastAPI(
    title='C.A.L.V.I.S. Secure Gateway',
    version='2.0.0',
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)

# The production browser app and face-auth API share this origin. CORS is kept
# configurable for local development, but should not be used to expose the
# private Open WebUI service directly.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allow_headers=['Authorization', 'Content-Type', 'X-Requested-With'],
    max_age=600,
)

FACE_ENGINE: FaceEngine | None = None
PROXY_CLIENT: httpx.AsyncClient | None = None
LOCK = threading.RLock()
CHALLENGES: dict[str, 'Challenge'] = {}
ATTEMPTS: dict[str, deque[float]] = defaultdict(deque)
USERNAME_RE = re.compile(r'^[a-zA-Z0-9_.-]{3,32}$')
BASE_DIR = Path(__file__).resolve().parents[1]
WEBSITE_DIR = BASE_DIR / 'face-auth-website'


@dataclass
class Challenge:
    steps: list[str]
    expires_at: float


class ChallengeResponse(BaseModel):
    challenge_id: str
    steps: list[str]
    expires_in: int
    instructions: dict[str, str]


class Sample(BaseModel):
    step: str
    image: str = Field(min_length=100, max_length=1_700_000)


class EnrollRequest(BaseModel):
    username: str = Field(min_length=3, max_length=32)
    enrollment_code: str = Field(min_length=12, max_length=256)
    challenge_id: str = Field(min_length=16, max_length=64)
    samples: list[Sample] = Field(min_length=3, max_length=3)
    consent: bool

    @field_validator('username')
    @classmethod
    def valid_username(cls, value: str) -> str:
        value = value.strip().lower()
        if not USERNAME_RE.fullmatch(value):
            raise ValueError('Use 3–32 letters, numbers, dots, underscores, or hyphens')
        return value


class LoginRequest(BaseModel):
    username: str = Field(min_length=3, max_length=32)
    challenge_id: str = Field(min_length=16, max_length=64)
    samples: list[Sample] = Field(min_length=3, max_length=3)

    @field_validator('username')
    @classmethod
    def valid_username(cls, value: str) -> str:
        value = value.strip().lower()
        if not USERNAME_RE.fullmatch(value):
            raise ValueError('Invalid username')
        return value


@contextmanager
def database():
    settings.DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(settings.DB_PATH, timeout=15)
    connection.row_factory = sqlite3.Row
    try:
        yield connection
        connection.commit()
    finally:
        connection.close()


def initialize_database() -> None:
    with database() as db:
        db.execute('''
            CREATE TABLE IF NOT EXISTS users (
                username TEXT PRIMARY KEY,
                encrypted_embedding BLOB NOT NULL,
                created_at TEXT NOT NULL,
                consented_at TEXT NOT NULL
            )
        ''')
        db.execute('''
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY,
                username TEXT NOT NULL,
                expires_at INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(username) REFERENCES users(username) ON DELETE CASCADE
            )
        ''')
        db.execute('CREATE INDEX IF NOT EXISTS idx_sessions_username ON sessions(username)')
        db.execute('CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at)')


def cleanup_challenges() -> None:
    now = time.time()
    expired = [key for key, value in CHALLENGES.items() if value.expires_at < now]
    for key in expired:
        CHALLENGES.pop(key, None)


def rate_limit(request: Request, username: str) -> None:
    client_ip = request.client.host if request.client else 'unknown'
    key = f'{client_ip}:{username}'
    now = time.time()
    queue = ATTEMPTS[key]
    while queue and now - queue[0] > settings.LOGIN_WINDOW_SECONDS:
        queue.popleft()
    if len(queue) >= settings.MAX_LOGIN_ATTEMPTS:
        raise HTTPException(status_code=429, detail='Too many attempts. Try again later.')
    queue.append(now)


def create_challenge() -> ChallengeResponse:
    with LOCK:
        cleanup_challenges()
        turn_order = ['left', 'right'] if secrets.randbelow(2) == 0 else ['right', 'left']
        steps = ['center', *turn_order]
        challenge_id = uuid.uuid4().hex
        CHALLENGES[challenge_id] = Challenge(steps, time.time() + 120)
    instructions = {
        'center': 'Look straight at the camera.',
        'left': 'Turn your head so your nose moves toward the LEFT edge of the video.',
        'right': 'Turn your head so your nose moves toward the RIGHT edge of the video.',
    }
    return ChallengeResponse(
        challenge_id=challenge_id,
        steps=steps,
        expires_in=120,
        instructions=instructions,
    )


def consume_and_analyze(challenge_id: str, samples: list[Sample], request: Request) -> np.ndarray:
    if FACE_ENGINE is None:
        raise HTTPException(status_code=503, detail='Face service is still starting')
    with LOCK:
        cleanup_challenges()
        challenge = CHALLENGES.pop(challenge_id, None)
    if challenge is None or challenge.expires_at < time.time():
        raise HTTPException(status_code=400, detail='Challenge expired. Start a new face check.')
    if [sample.step for sample in samples] != challenge.steps:
        raise HTTPException(status_code=400, detail='Challenge steps are missing or out of order')

    vectors: dict[str, np.ndarray] = {}
    yaw_values: dict[str, float] = {}
    try:
        for sample in samples:
            vector, yaw_proxy = FACE_ENGINE.analyze(sample.image)
            vectors[sample.step] = vector
            yaw_values[sample.step] = yaw_proxy
    except FaceInputError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    # This randomized head-turn heuristic is a basic liveness signal, not
    # certified presentation-attack detection. See docs/SECURITY.md.
    if abs(yaw_values['center']) > 0.18:
        raise HTTPException(status_code=422, detail='For the first frame, look straight at the camera and try again.')
    if yaw_values['left'] > -0.12:
        raise HTTPException(status_code=422, detail='The left-turn movement was not clear. Follow the on-screen direction and retry.')
    if yaw_values['right'] < 0.12:
        raise HTTPException(status_code=422, detail='The right-turn movement was not clear. Follow the on-screen direction and retry.')

    center = vectors['center']
    if min(float(np.dot(center, vectors['left'])), float(np.dot(center, vectors['right']))) < 0.20:
        raise HTTPException(status_code=422, detail='The face changed between challenge frames. Please retry.')
    return center


def username_for_token(token: str | None) -> str | None:
    if not token:
        return None
    token_hash = hash_access_token(token)
    now = int(time.time())
    with database() as db:
        row = db.execute(
            'SELECT sessions.username FROM sessions '
            'JOIN users ON users.username = sessions.username '
            'WHERE sessions.token_hash = ? AND sessions.expires_at > ?',
            (token_hash, now),
        ).fetchone()
    return str(row['username']) if row else None


def issue_session(username: str) -> str:
    token = create_access_token()
    now = int(time.time())
    with database() as db:
        db.execute('DELETE FROM sessions WHERE expires_at <= ?', (now,))
        db.execute(
            'INSERT INTO sessions(token_hash, username, expires_at, created_at) VALUES (?, ?, ?, ?)',
            (hash_access_token(token), username, now + settings.TOKEN_TTL_SECONDS,
             datetime.now(timezone.utc).isoformat()),
        )
    return token


def revoke_session(token: str | None) -> None:
    if not token:
        return
    with database() as db:
        db.execute('DELETE FROM sessions WHERE token_hash = ?', (hash_access_token(token),))


def current_session_username(request: Request) -> str | None:
    return username_for_token(request.cookies.get(settings.SESSION_COOKIE_NAME))


def get_current_user(
    request: Request,
    authorization: str | None = Header(default=None),
) -> str:
    token = request.cookies.get(settings.SESSION_COOKIE_NAME)
    if authorization and authorization.lower().startswith('bearer '):
        token = authorization[7:].strip()
    username = username_for_token(token)
    if not username:
        raise HTTPException(status_code=401, detail='Sign in with face authentication first')
    return username


def set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=settings.SESSION_COOKIE_NAME,
        value=token,
        max_age=settings.TOKEN_TTL_SECONDS,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite='lax',
        path='/',
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        key=settings.SESSION_COOKIE_NAME,
        path='/',
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite='lax',
    )


def origin_is_same_site(request: Request) -> bool:
    # Unsafe browser requests must carry an Origin header. Compare it with the
    # original Host header rather than trusting X-Forwarded-Host supplied by a
    # client. Render terminates TLS and supplies X-Forwarded-Proto.
    origin = request.headers.get('origin')
    if not origin:
        return False
    host = request.headers.get('host', '').split(',')[0].strip()
    scheme = request.headers.get('x-forwarded-proto', request.url.scheme).split(',')[0].strip()
    expected = f'{scheme}://{host}'.rstrip('/').lower()
    return hmac.compare_digest(origin.rstrip('/').lower(), expected)


PUBLIC_EXACT_PATHS = {
    '/health',
    '/',
    '/login',
    '/v1/auth/challenge',
    '/v1/auth/enroll',
    '/v1/auth/login',
    '/v1/auth/logout',
    '/v1/me',
    '/v1/me/face',
}


@app.middleware('http')
async def mandatory_face_gate(request: Request, call_next):
    path = request.url.path
    is_public = path in PUBLIC_EXACT_PATHS or path.startswith('/face-auth-static/')
    if is_public:
        if request.method in {'POST', 'PUT', 'PATCH', 'DELETE'} and not origin_is_same_site(request):
            return JSONResponse(status_code=403, content={'detail': 'Cross-origin request blocked'})
        return await call_next(request)

    if not current_session_username(request):
        accepts_html = 'text/html' in request.headers.get('accept', '').lower()
        if request.method == 'GET' and accepts_html and not path.startswith('/api/'):
            return RedirectResponse('/login', status_code=303)
        return JSONResponse(status_code=401, content={'detail': 'Face authentication is required'})

    if request.method in {'POST', 'PUT', 'PATCH', 'DELETE'} and not origin_is_same_site(request):
        return JSONResponse(status_code=403, content={'detail': 'Cross-origin request blocked'})
    return await call_next(request)


@app.on_event('startup')
def startup() -> None:
    global FACE_ENGINE, PROXY_CLIENT
    settings.validate_secrets()
    if not settings.UPSTREAM_URL:
        raise RuntimeError('CALVIS_UPSTREAM_ADDR or CALVIS_UPSTREAM_URL must point to the private Open WebUI service')
    initialize_database()
    FACE_ENGINE = FaceEngine()
    PROXY_CLIENT = httpx.AsyncClient(
        timeout=httpx.Timeout(connect=30.0, read=None, write=60.0, pool=30.0),
        follow_redirects=False,
    )


@app.on_event('shutdown')
async def shutdown() -> None:
    global PROXY_CLIENT
    if PROXY_CLIENT is not None:
        await PROXY_CLIENT.aclose()
        PROXY_CLIENT = None


@app.get('/health')
def health():
    return {
        'ok': True,
        'service': 'calvis-face-gateway',
        'model_loaded': FACE_ENGINE is not None,
        'upstream_configured': bool(settings.UPSTREAM_URL),
    }


@app.get('/login', include_in_schema=False)
def login_page():
    return FileResponse(WEBSITE_DIR / 'index.html', headers={'Cache-Control': 'no-store'})


@app.get('/face-auth-static/{asset:path}', include_in_schema=False)
def face_auth_asset(asset: str):
    # Resolve only files under the static portal directory to prevent traversal.
    target = (WEBSITE_DIR / asset).resolve()
    if WEBSITE_DIR.resolve() not in target.parents or not target.is_file():
        raise HTTPException(status_code=404, detail='Asset not found')
    return FileResponse(target, headers={'Cache-Control': 'no-store'})


@app.post('/v1/auth/challenge', response_model=ChallengeResponse)
def issue_challenge():
    return create_challenge()


@app.post('/v1/auth/enroll')
def enroll(payload: EnrollRequest, request: Request, response: Response):
    rate_limit(request, payload.username)
    if not payload.consent:
        raise HTTPException(status_code=400, detail='Consent is required before biometric enrollment')
    if not hmac.compare_digest(payload.enrollment_code, settings.ENROLLMENT_CODE):
        raise HTTPException(status_code=403, detail='Enrollment is disabled or the enrollment code is incorrect')
    with database() as db:
        user_count = db.execute('SELECT COUNT(*) AS n FROM users').fetchone()['n']
        existing = db.execute('SELECT 1 FROM users WHERE username = ?', (payload.username,)).fetchone()
    if not existing and user_count >= settings.MAX_ENROLLED_USERS:
        raise HTTPException(status_code=409, detail='This CALVIS deployment is configured for one enrolled face account')
    vector = consume_and_analyze(payload.challenge_id, payload.samples, request)
    encrypted = encrypt_embedding(vector.astype(np.float32).tobytes())
    now = datetime.now(timezone.utc).isoformat()
    try:
        with database() as db:
            db.execute(
                'INSERT INTO users(username, encrypted_embedding, created_at, consented_at) VALUES (?, ?, ?, ?)',
                (payload.username, encrypted, now, now),
            )
    except sqlite3.IntegrityError as exc:
        raise HTTPException(status_code=409, detail='That username is already enrolled') from exc
    token = issue_session(payload.username)
    set_session_cookie(response, token)
    return {'ok': True, 'message': 'Face enrolled successfully', 'username': payload.username,
            'expires_in': settings.TOKEN_TTL_SECONDS}


@app.post('/v1/auth/login')
def login(payload: LoginRequest, request: Request, response: Response):
    rate_limit(request, payload.username)
    vector = consume_and_analyze(payload.challenge_id, payload.samples, request)
    with database() as db:
        row = db.execute('SELECT encrypted_embedding FROM users WHERE username = ?', (payload.username,)).fetchone()
    if row is None:
        raise HTTPException(status_code=401, detail='Face authentication failed')
    stored = np.frombuffer(decrypt_embedding(row['encrypted_embedding']), dtype=np.float32)
    if stored.shape != vector.shape:
        raise HTTPException(status_code=503, detail='Stored face template is incompatible; re-enroll this account')
    similarity = float(np.dot(stored, vector))
    if similarity < settings.MATCH_THRESHOLD:
        raise HTTPException(status_code=401, detail='Face authentication failed')
    token = issue_session(payload.username)
    set_session_cookie(response, token)
    return {'ok': True, 'message': 'Face verified', 'username': payload.username,
            'expires_in': settings.TOKEN_TTL_SECONDS}


@app.post('/v1/auth/logout')
def logout(request: Request, response: Response):
    token = request.cookies.get(settings.SESSION_COOKIE_NAME)
    authorization = request.headers.get('authorization', '')
    if not token and authorization.lower().startswith('bearer '):
        token = authorization[7:].strip()
    revoke_session(token)
    clear_session_cookie(response)
    return {'ok': True, 'message': 'Signed out'}


@app.get('/v1/me')
def who_am_i(username: str = Depends(get_current_user)):
    return {'ok': True, 'username': username}


@app.delete('/v1/me/face')
def delete_face(response: Response, username: str = Depends(get_current_user)):
    with database() as db:
        db.execute('DELETE FROM sessions WHERE username = ?', (username,))
        db.execute('DELETE FROM users WHERE username = ?', (username,))
    clear_session_cookie(response)
    return {'ok': True, 'message': 'Face template deleted. Enroll again to use face authentication.'}


HOP_BY_HOP_HEADERS = {
    'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
    'te', 'trailers', 'transfer-encoding', 'upgrade', 'host', 'content-length',
}


def upstream_http_url(path: str, query: str) -> str:
    base = settings.UPSTREAM_URL.rstrip('/')
    url = f'{base}/{path.lstrip("/")}' if path else f'{base}/'
    return f'{url}?{query}' if query else url


async def proxy_http(request: Request, path: str) -> Response:
    if PROXY_CLIENT is None:
        raise HTTPException(status_code=503, detail='CALVIS chat service is not ready')
    target_url = upstream_http_url(path, request.url.query)
    headers = {
        key: value for key, value in request.headers.items()
        if key.lower() not in HOP_BY_HOP_HEADERS and key.lower() not in {'authorization', 'cookie'}
    }
    cookies = [f'{key}={value}' for key, value in request.cookies.items() if key != settings.SESSION_COOKIE_NAME]
    if cookies:
        headers['cookie'] = '; '.join(cookies)
    headers['x-forwarded-host'] = request.headers.get('x-forwarded-host', request.headers.get('host', ''))
    headers['x-forwarded-proto'] = request.headers.get('x-forwarded-proto', request.url.scheme)
    body = request.stream() if request.method not in {'GET', 'HEAD'} else None
    try:
        upstream_request = PROXY_CLIENT.build_request(
            request.method,
            target_url,
            headers=headers,
            content=body,
        )
        upstream_response = await PROXY_CLIENT.send(upstream_request, stream=True)
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail='Could not connect to the private CALVIS chat service') from exc

    response_headers = {
        key: value for key, value in upstream_response.headers.items()
        if key.lower() not in HOP_BY_HOP_HEADERS
    }
    return StreamingResponse(
        upstream_response.aiter_raw(),
        status_code=upstream_response.status_code,
        headers=response_headers,
        background=BackgroundTask(upstream_response.aclose),
    )


@app.api_route(
    '/{path:path}',
    methods=['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
    include_in_schema=False,
)
async def gateway_proxy(request: Request, path: str):
    # The root route serves the login page until face authentication is complete.
    if not path and not current_session_username(request):
        return FileResponse(WEBSITE_DIR / 'index.html', headers={'Cache-Control': 'no-store'})
    return await proxy_http(request, path)


@app.websocket('/{path:path}')
async def websocket_proxy(websocket: WebSocket, path: str):
    username = username_for_token(websocket.cookies.get(settings.SESSION_COOKIE_NAME))
    if not username:
        await websocket.close(code=4401, reason='Face authentication required')
        return
    if not settings.UPSTREAM_URL:
        await websocket.close(code=1011, reason='CALVIS upstream is not configured')
        return

    parsed = urlsplit(settings.UPSTREAM_URL)
    scheme = 'wss' if parsed.scheme == 'https' else 'ws'
    target = urlunsplit((scheme, parsed.netloc, '/' + path, websocket.url.query, ''))
    headers = []
    for key, value in websocket.headers.items():
        lower = key.lower()
        if lower in HOP_BY_HOP_HEADERS or lower.startswith('sec-websocket-') or lower in {'host', 'cookie', 'authorization', 'origin'}:
            continue
        headers.append((key, value))
    other_cookies = [f'{key}={value}' for key, value in websocket.cookies.items() if key != settings.SESSION_COOKIE_NAME]
    if other_cookies:
        headers.append(('Cookie', '; '.join(other_cookies)))
    origin = websocket.headers.get('origin')
    if not origin:
        await websocket.close(code=4403, reason='WebSocket Origin header required')
        return
    if origin:
        forwarded_proto = websocket.headers.get('x-forwarded-proto')
        expected_host = (websocket.headers.get('host') or '').split(',')[0].strip()
        expected_proto = (forwarded_proto or ('https' if websocket.url.scheme == 'wss' else 'http')).split(',')[0].strip()
        expected_origin = f'{expected_proto}://{expected_host}'.rstrip('/').lower()
        if not hmac.compare_digest(origin.rstrip('/').lower(), expected_origin):
            await websocket.close(code=4403, reason='Cross-origin WebSocket blocked')
            return

    try:
        from websockets.asyncio.client import connect

        async with connect(
            target,
            origin=origin,
            additional_headers=headers,
            subprotocols=websocket.scope.get('subprotocols') or None,
            max_size=None,
            ping_interval=20,
            ping_timeout=20,
        ) as upstream:
            await websocket.accept()

            async def client_to_upstream():
                while True:
                    message = await websocket.receive()
                    if message['type'] == 'websocket.disconnect':
                        break
                    if message.get('text') is not None:
                        await upstream.send(message['text'])
                    elif message.get('bytes') is not None:
                        await upstream.send(message['bytes'])

            async def upstream_to_client():
                async for message in upstream:
                    if isinstance(message, bytes):
                        await websocket.send_bytes(message)
                    else:
                        await websocket.send_text(message)

            tasks = {
                asyncio.create_task(client_to_upstream()),
                asyncio.create_task(upstream_to_client()),
            }
            done, pending = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            for task in pending:
                task.cancel()
            for task in done:
                try:
                    task.result()
                except Exception:
                    pass
    except Exception:
        try:
            await websocket.close(code=1011, reason='Unable to connect to CALVIS realtime service')
        except Exception:
            pass


@app.middleware('http')
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers['Cache-Control'] = response.headers.get('Cache-Control', 'no-store')
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['Referrer-Policy'] = 'no-referrer'
    response.headers['Permissions-Policy'] = 'camera=(self), microphone=()'
    response.headers['X-Frame-Options'] = 'DENY'
    response.headers['Cross-Origin-Opener-Policy'] = 'same-origin'
    return response
