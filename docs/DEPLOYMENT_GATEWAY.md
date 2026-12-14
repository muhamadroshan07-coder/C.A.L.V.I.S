# Deploy C.A.L.V.I.S. with mandatory camera face authentication

This deployment uses a public gateway plus two private services on Render. GitHub stores the source and hosts a static landing page; the live assistant itself runs on Render because GitHub Pages cannot run the Python backend.

## 1. Push the project

Push the complete repository root, including `render.yaml`, `Dockerfile.calvis-gateway`, `face-auth-service/`, `face-auth-website/`, `interface/OpenWebUI/`, and `engine/OpenJarvis/`. Do not upload `.env`, database files, downloaded `.onnx` models, or API keys.

## 2. Create a Render Blueprint

1. Open the Render dashboard and choose **New → Blueprint**.
2. Connect the GitHub repository containing this project.
3. Render reads the root `render.yaml` and defines three services: `calvis-openjarvis` (private), `calvis-webui` (private), and `calvis-gateway` (public).
4. Keep all services in Singapore. The gateway reaches Open WebUI using the private host/port reference.
5. Review the selected service plans and persistent-disk sizes before applying. This blueprint uses paid Render compute for all three services (currently about US$57/month for compute plus about US$2.75/month for the 11 GB of disks, before taxes/other charges; verify the live pricing before confirming). Render's persistent disks are single-instance and prevent zero-downtime deploys.

## 3. Supply secrets

The Blueprint prompts for the following secrets. Never commit them to GitHub.

- `OPENAI_API_KEY`: provider key for the OpenJarvis cloud engine.
- `OPENJARVIS_API_KEY` on the OpenJarvis service. The Blueprint passes this secret to Open WebUI over Render's service reference; you only set it once.
- `FACE_ENROLLMENT_CODE`: long random value shared only with the owner who is allowed to enroll.
- `FACE_ENCRYPTION_KEY`: a Fernet key. Generate locally with `python3 face-auth-service/generate_secrets.py` or `python3 -c 'from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())'`.
- `FACE_TOKEN_SECRET`: at least 64 random hex characters. Generate with `python3 -c 'import secrets; print(secrets.token_hex(48))'`.

The Blueprint initially uses `OPENAI_BASE_URL=https://api.openai.com/v1` and `CALVIS_MODEL=gpt-4o-mini`. The OpenJarvis service is intentionally stateless and stores its transient config/cache under `/tmp`; user conversations and face templates are persisted by the other two services. For a compatible third-party provider, change `OPENAI_BASE_URL` and `CALVIS_MODEL` on the `calvis-openjarvis` service to the provider's documented HTTPS base URL and exact model ID. Do not add a provider key to frontend config.

## 4. Confirm deployment

Wait for all three services to finish building. The public gateway health endpoint should return `ok: true`, `model_loaded: true`, and `upstream_configured: true`. The private services must not have public URLs. Test face enrollment, sign-in, chat streaming, file uploads, and WebSocket chat before using it with real accounts.

The generated gateway URL is the live C.A.L.V.I.S. application. If the Render service name was changed or the generated URL differs, update the link in `github-pages-site/index.html` to that exact public URL.

## 5. Publish the GitHub Pages landing page

1. In GitHub, open **Settings → Pages**.
2. Set **Build and deployment → Source** to **GitHub Actions**.
3. Push the repository's `.github/workflows/deploy-face-auth-pages.yml` workflow (it deploys `github-pages-site/`).
4. Open the Pages URL and click **Open C.A.L.V.I.S.**. The camera sign-in page is served by the gateway on the same origin as the protected app, not directly from GitHub Pages.

## 6. First enrollment

Open the gateway URL, choose **Enroll face**, enter an allowed username and the private `FACE_ENROLLMENT_CODE`, grant camera permission, complete the randomized prompts, and accept the biometric consent. The gateway stores an encrypted face template. On subsequent visits, choose **Sign in**. The session cookie is HttpOnly and is not exposed to page JavaScript.

## 7. Security model and operations

- Every non-public HTTP route and WebSocket route passes through the face-auth gate before the gateway proxies it to private Open WebUI.
- Open WebUI is configured in single-user mode and has no public URL. Keep `FACE_MAX_ENROLLED_USERS=1` unless per-user workspace isolation is implemented.
- The gateway currently uses in-process challenge and rate-limit state and is configured for one worker/one instance. Do not scale horizontally until these states are moved to shared storage such as Redis.
- The camera movement heuristic is not certified liveness/PAD and is not spoof-proof. It should not be described as having no limitations. Use a specialist anti-spoof solution and independent recovery factor for high-risk applications.
- Test actual webcam enrollment, login, chat completion, file uploads, streaming, and WebSocket chat after deployment. A local syntax check is not equivalent to a live cloud deployment test.
