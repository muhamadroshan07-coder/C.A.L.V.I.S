# Publish C.A.L.V.I.S. with mandatory face authentication

This is a three-service deployment. GitHub stores the source and GitHub Pages hosts a small public landing page. Render runs the actual camera login, protected C.A.L.V.I.S. chat gateway, Open WebUI, and OpenJarvis services.

## 1. Push this project to GitHub

1. Download and extract `CALVIS_FaceAuth_Gateway_Integrated.zip`.
2. Create a new empty GitHub repository named `CALVIS` (do not initialize it with a README or license).
3. In Terminal, change to the extracted `CALVIS` folder and run:

```bash
git init
git add .
git status --short
```

Review the staged file list. Do not commit `.env`, face databases, `.onnx` files, API keys, or private credentials. Then run:

```bash
git commit -m "Deploy CALVIS with mandatory face authentication"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/CALVIS.git
git push -u origin main
```

Replace `YOUR_GITHUB_USERNAME`. If the repository already has an `origin` remote, use `git remote set-url origin https://github.com/YOUR_GITHUB_USERNAME/CALVIS.git` instead of `git remote add origin ...`.

## 2. Deploy the backend services

1. Create or sign in to a Render account.
2. Choose **New → Blueprint** and connect the GitHub repository.
3. Render reads `render.yaml` and creates three services in Singapore:
   - `calvis-openjarvis` — private model/API service.
   - `calvis-webui` — private chat interface service.
   - `calvis-gateway` — the only public service; it serves camera login and proxies all authenticated chat traffic.
4. Review service plans and storage charges before approving. The current Blueprint uses paid compute resources and persistent disks.

## 3. Set secret values in Render

Render asks for these secret values when applying the Blueprint. Do not put them in GitHub files or frontend JavaScript:

- `OPENAI_API_KEY`: a valid API key from your chosen AI provider.
- `OPENJARVIS_API_KEY`: a long random private key. Render passes it from OpenJarvis to Open WebUI internally.
- `FACE_ENROLLMENT_CODE`: a random one-time enrollment code of at least 12 characters.
- `FACE_ENCRYPTION_KEY`: a valid Fernet key.
- `FACE_TOKEN_SECRET`: a random secret of at least 32 characters; use 64 or more random bytes/hex characters.

Generate the face-authentication secrets locally from the extracted project folder with:

```bash
python3 face-auth-service/generate_secrets.py
```

This creates `face-auth-service/.env`. Open it locally and copy the values into the matching Render prompts. Do not upload that file. Generate the OpenJarvis key with:

```bash
python3 -c 'import secrets; print("oj_sk_" + secrets.token_urlsafe(32))'
```

The default provider settings are `OPENAI_BASE_URL=https://api.openai.com/v1` and `CALVIS_MODEL=gpt-4o-mini`. For another OpenAI-compatible provider, enter its public HTTPS base URL and exact model name in the `calvis-openjarvis` service settings. A Mac-only URL such as `http://127.0.0.1:31415/v1` is not reachable from Render.

## 4. Publish the GitHub Pages landing page

1. In the GitHub repository, open **Settings → Pages**.
2. Set the source to **GitHub Actions**.
3. The included `.github/workflows/deploy-face-auth-pages.yml` workflow publishes `github-pages-site/` when it is pushed to `main`.
4. The page links to `https://calvis-gateway.onrender.com/`. After Render creates the gateway, confirm the actual URL. If Render assigns a different URL, edit the `href` in `github-pages-site/index.html` to match, then push the change.

## 5. Enroll the first face

Open the Render gateway URL (or the GitHub Pages landing page and click **Open C.A.L.V.I.S.**). Select **Enroll face**, enter a username and the private `FACE_ENROLLMENT_CODE`, grant camera permission, complete the randomized movements, and accept the consent statement. The service stores an encrypted face embedding. On later visits choose **Sign in**.

## 6. Security and validation

- Every proxied Open WebUI HTTP route and WebSocket handshake requires a valid face-session cookie. Open WebUI and OpenJarvis are private Render services, so their public bypass URLs are not created.
- This default deployment is for one enrolled owner because Open WebUI is in single-user mode. Do not increase `FACE_MAX_ENROLLED_USERS` without adding per-user chat isolation.
- The random head-turn challenge is a basic liveness signal, not certified presentation-attack detection. It is not spoof-proof. Use an independently evaluated anti-spoofing system and another recovery factor for high-risk accounts.
- Test real webcam enrollment/login, chat completion and streaming, WebSocket chat, file uploads, and restart persistence after deployment. The included local tests use a simulated face engine and do not replace real-device or cloud testing.

GitHub Pages alone cannot run the Python services. It serves the landing page; the live assistant requires the Render backend described above.
