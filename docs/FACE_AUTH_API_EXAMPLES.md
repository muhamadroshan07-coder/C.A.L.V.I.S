# Face-auth gateway API examples

The browser portal uses these same-origin endpoints. Authentication is established by a `Secure`, `HttpOnly`, `SameSite=Lax` cookie; the API does not return the session secret in JSON. In production, send requests over HTTPS and preserve the cookie jar.

All request bodies are JSON. Camera frame values are base64-encoded JPEGs without the `data:image/jpeg;base64,` prefix. The included browser frontend creates the requests automatically and sends the `Origin` header expected by the gateway's CSRF check.

## 1. Request a one-time challenge

```http
POST /v1/auth/challenge
Origin: https://YOUR_CALVIS_HOST
Content-Type: application/json
```

Example response:

```json
{
  "challenge_id": "server-generated-id",
  "steps": ["center", "right", "left"],
  "expires_in": 120,
  "instructions": {
    "center": "Look straight at the camera.",
    "left": "Turn your head so your nose moves toward the LEFT edge of the video.",
    "right": "Turn your head so your nose moves toward the RIGHT edge of the video."
  }
}
```

The challenge ID expires after two minutes and is consumed by one enrollment/login attempt.

## 2. Enroll the first face

```http
POST /v1/auth/enroll
Origin: https://YOUR_CALVIS_HOST
Content-Type: application/json
```

```json
{
  "username": "calvis-user",
  "enrollment_code": "YOUR_PRIVATE_ENROLLMENT_CODE",
  "challenge_id": "server-generated-id",
  "consent": true,
  "samples": [
    {"step": "center", "image": "BASE64_JPEG_1"},
    {"step": "right", "image": "BASE64_JPEG_2"},
    {"step": "left", "image": "BASE64_JPEG_3"}
  ]
}
```

The `samples` array must use the exact order returned by the challenge endpoint. A successful response sets the HttpOnly session cookie. The response body does not include a reusable token.

## 3. Sign in

Request a fresh challenge, capture all three frames in its returned order, then call `POST /v1/auth/login` with `username`, `challenge_id`, and `samples`. Do not send an enrollment code for login. A successful response refreshes the HttpOnly session cookie.

## 4. Verify the current browser session

```http
GET /v1/me
Cookie: calvis_face_session=... (sent automatically by the browser)
```

## 5. Sign out

```http
POST /v1/auth/logout
Origin: https://YOUR_CALVIS_HOST
Cookie: calvis_face_session=... (sent automatically by the browser)
```

The server revokes the session record and clears the cookie.

## 6. Delete the enrolled face template

```http
DELETE /v1/me/face
Origin: https://YOUR_CALVIS_HOST
Cookie: calvis_face_session=... (sent automatically by the browser)
```

Deleting the face also revokes all active sessions for that username. Enrollment again requires the private enrollment code.
