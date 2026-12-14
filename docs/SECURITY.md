# C.A.L.V.I.S. security model

## Request path

All public browser traffic must enter through `calvis-gateway`. The gateway:

1. Serves the same-origin camera enrollment/login portal.
2. verifies an opaque, high-entropy session cookie whose keyed digest and expiry are stored in SQLite; the browser cookie is `Secure`, `HttpOnly`, and `SameSite=Lax`;
3. rejects unauthenticated HTTP requests and WebSocket handshakes;
4. proxies authenticated requests to the private Open WebUI service;
5. keeps Open WebUI and OpenJarvis on Render private networking with no public URL.

Do not create a separate public route to either private service. Do not expose the private service's internal hostname in browser JavaScript.

## Biometric data

The browser sends three camera frames to the gateway for immediate processing. The code does not write raw frames to disk. It stores an encrypted SFace mathematical embedding in SQLite on a persistent disk. `FACE_ENCRYPTION_KEY` must be backed up separately; losing it makes existing templates unreadable. Users must be told how the template is used and given a deletion route.

The default cloud deployment allows one enrolled face account because Open WebUI runs in single-user mode. Do not increase `FACE_MAX_ENROLLED_USERS` unless you first implement per-user mapping and isolated chat storage.

## Liveness limits

A cryptographically random, one-time challenge ID expires after two minutes. The randomized center/left/right sequence checks that the face landmarks move in the expected direction across three submitted images. It is not certified PAD, does not establish a cryptographically trusted camera path, and can be defeated by sufficiently capable replay or synthetic-media attacks. Do not claim spoof-proof or unlimited security. For high-assurance use, use an independently evaluated presentation-attack-detection solution and another factor.

## Deployment controls

- Keep `FACE_ENROLLMENT_CODE`, `FACE_ENCRYPTION_KEY`, `FACE_TOKEN_SECRET`, `OPENAI_API_KEY`, and `OPENJARVIS_API_KEY` in the hosting provider's secret store only.
- Keep the private services in the same private network and region as the gateway.
- Keep one gateway instance/worker while challenge and rate-limit state is in process memory. The gateway's persistent SQLite DB must survive redeploys.
- The default session lasts eight hours; shorten `FACE_TOKEN_TTL_SECONDS` for stricter deployments. Session records are revocable: logout deletes the current session digest, and deleting a face template revokes all sessions for that account.
- Keep WebUI single-user mode: the gateway is the public authentication boundary. Do not add a public route or alternate host that bypasses it.
- HTTPS is required for production camera access and secure cookies.
