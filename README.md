# C.A.L.V.I.S.

**Cognitive · Adaptive · Learning · Virtual · Intelligence · System**

A personal AI workspace assembled from the three source repositories supplied for this project. This is a local-first integration build, not a claim that the upstream projects have become one monolithic codebase.

## What this build uses

| C.A.L.V.I.S. layer | Source | Role in this build |
|---|---|---|
| Cognitive / Learning | OpenJarvis | Agent orchestration, model gateway, tools, memory primitives, model/agent learning and evaluation code |
| Virtual workspace | Open WebUI | Chat UI, history, provider management, knowledge, voice features, tool interface, inline visualizations and Chart.js renderer |
| Adaptive desktop extension | Mark LVIII | Kept as an optional, separate reference extension for voice, screen/computer actions, reminders, and system interaction; it is not auto-started |
| System integration | C.A.L.V.I.S. scripts/config | Local launch, OpenAI-compatible API wiring, identity/prompt, security defaults and Mac setup |

## Run C.A.L.V.I.S. in GitHub Codespaces

This repository includes a Codespaces development-container configuration. It installs Python 3.12, Node.js 22, the OpenJarvis and Open WebUI dependencies, and forwards the C.A.L.V.I.S. browser interface on port `5173`.

**Important:** Codespaces runs in GitHub's cloud, not on your Mac. The model API must therefore be reachable from the internet over a secured URL. The existing Mac-only endpoint `http://127.0.0.1:31415/v1` will not work from Codespaces. Do not expose your Mac's local API server directly to the internet.

### 1. Create the GitHub repository

Upload the contents of this project to a GitHub repository (the `CALVIS` folder should be at the repository root). Keep `.env` and all credentials out of GitHub.

### 2. Add Codespaces secrets

In GitHub, open **Settings → Codespaces → Secrets** and add these secrets. Grant access to the C.A.L.V.I.S. repository:

- `CALVIS_API_BASE_URL` — the externally reachable OpenAI-compatible API base URL, ending in `/v1`.
- `CALVIS_API_KEY` — the API key for that model provider.

The `.devcontainer/devcontainer.json` file also declares these as recommended secrets. You can provide them when creating a Codespace using **New with options**. GitHub injects Codespaces secrets into the Codespace environment; they are not stored in this repository. See [GitHub's Codespaces secrets documentation](https://docs.github.com/en/codespaces/managing-your-codespaces/managing-your-account-specific-secrets-for-github-codespaces).

`CALVIS_MODEL` defaults to `auto`, which discovers a model from the provider's `/v1/models` endpoint. To select one explicitly, set `CALVIS_MODEL` in the Codespace terminal before launching, for example `export CALVIS_MODEL='your-model-id'`.

### 3. Create a Codespace

On the repository page, select **Code → Codespaces → Create codespace on main**. The `.devcontainer` configuration automatically prepares the environment. The first setup installs a sizeable Python and JavaScript dependency set, so allow the setup command to finish and check its output for errors.

### 4. Start C.A.L.V.I.S.

In the Codespaces terminal, run:

```bash
bash scripts/start_calvis_codespaces.sh
```

Open the **Ports** tab and select the forwarded port `5173` (C.A.L.V.I.S. web interface). The port is configured as **Private** by default. Keep it private unless you have reviewed the app's access settings and intentionally want to share it.

On first launch, create the Open WebUI administrator account. Signup is enabled by this prototype launcher to allow initial account creation. Do not make the port public for an untrusted audience while open signup is enabled.

### What this setup does and does not do

- The browser frontend is exposed through the forwarded Codespaces port; the OpenJarvis and Open WebUI backend ports remain internal to the Codespace.
- The model provider must be a separate reachable service. A model service running only on your Mac cannot be reached at `127.0.0.1` from the Codespace.
- This is a cloud development environment, not an always-on production hosting service. The Codespace can be stopped and its forwarded URL is not a permanent production website.
- The bundled dependency set and all three services have not yet been end-to-end validated inside a newly created Codespace. Check the `logs/` files if a service does not start.

For more detail, see [`docs/CODESPACES.md`](docs/CODESPACES.md).

---

## Mac installation

This build is designed to be tested on macOS with Python 3.11 and Node.js 22. The current Open WebUI source declares Python 3.11–3.12 and Node 18.13–22; OpenJarvis declares Python 3.11–3.13. A current Intel Mac running Monterey may need compatible Homebrew/Python/Node installers. The code is not yet verified on your exact Mac.

1. Extract the `CALVIS` folder from the ZIP into Downloads (or another folder).
2. Install `uv` and Node.js 22. For Homebrew users:

   ```bash
   brew install uv node@22
   ```

3. Open Terminal and enter the project folder. For example:

   ```bash
   cd "$HOME/Downloads/CALVIS"
   ```

4. Install dependencies by double-clicking `INSTALL_CALVIS.command`, or from Terminal run:

   ```bash
   bash scripts/setup_mac.sh
   ```

5. Open `.env` and check the local model endpoint and model ID. The default endpoint is the FreeLLMAPI-compatible URL previously used in this project: `http://127.0.0.1:31415/v1`. Keep your FreeLLMAPI service running. `CALVIS_MODEL=auto` discovers the first model returned by `/v1/models`; you can set an exact model ID instead.
6. Start C.A.L.V.I.S.:

   ```bash
   bash scripts/start_calvis_mac.sh
   ```

   Or double-click `START_CALVIS.command` in Finder. Keep the Terminal window open while using the app.
7. Open `http://127.0.0.1:5173`. On first launch, create the local administrator account.

## Ports and processes

- `31415`: your existing FreeLLMAPI-compatible model service (upstream)
- `8000`: OpenJarvis API/agent gateway
- `8080`: Open WebUI backend
- `5173`: Open WebUI Vite development frontend

All C.A.L.V.I.S. services bind to `127.0.0.1` and are intended for this computer only. Do not change bind addresses to `0.0.0.0` without configuring authentication and reviewing the security settings.

## Graph generation

The Open WebUI frontend bundled here contains an inline visualization renderer and Chart.js integration. Ask C.A.L.V.I.S. to create a bar, line, pie, or other suitable chart from a table or an uploaded CSV. The model must support the necessary tool/visualization workflow; availability depends on the selected model and tool configuration. This package includes the renderer but chart generation has not been end-to-end tested against your local FreeLLMAPI model yet.

## Important boundaries

- OpenJarvis is wired as an OpenAI-compatible gateway using `OPENAI_BASE_URL` and `OPENAI_API_KEY`. C.A.L.V.I.S. adds model discovery for arbitrary model IDs exposed by that endpoint.
- The Open WebUI app shell is rebranded as C.A.L.V.I.S. for the private deployment exception in its licence; original upstream notices and licence files remain in the source tree.
- Mark LVIII is preserved in `extensions/Mark-LVIII` as a separate optional source extension. It is **not** automatically loaded or allowed to control your Mac. Review its code and permissions before enabling any computer-control capability.
- Shell execution, destructive file operations, app control, email sending, and external actions must remain approval-gated. A model instruction alone is not authorisation.
- No local model is bundled. Model quality, memory use and network behaviour depend on the model behind FreeLLMAPI.
- The Open WebUI frontend is started in development mode. This is a local prototype/developer launch, not a signed Mac desktop application or production deployment.

## Logs and data

Logs are written under `logs/`. Open WebUI data is stored using its normal data directory behaviour. OpenJarvis memory/config data is configured under `~/.calvis/` and `config/openjarvis.toml`. Do not put credentials in prompts, memory, or log files. The `.env` file is excluded from source control and should stay private.

## Updating

The upstream repositories are vendored snapshots from the archives supplied for this build. Do not run upstream auto-updaters over this project without checking compatibility and licences. Keep a backup before updating the vendor source.

## Camera face authentication and cloud hosting

The project includes a camera-based enrollment and sign-in flow built with OpenCV YuNet/SFace. The current cloud deployment blueprint adds a **mandatory server-side gateway** in front of the C.A.L.V.I.S. chat application:

- `face-auth-website/` — same-origin camera enrollment and sign-in page served by the gateway.
- `face-auth-service/` — FastAPI face matching API, encrypted face-template storage, one-time movement challenges, and HttpOnly session cookies.
- `Dockerfile.calvis-gateway` — public gateway image that serves the login page and reverse-proxies authenticated HTTP and WebSocket traffic.
- `interface/OpenWebUI/` — deployed as a private Render service, not directly exposed to the internet.
- `engine/OpenJarvis/` — deployed as a private cloud-model orchestrator.
- `render.yaml` — deploys the three-service topology and private network references.
- `github-pages-site/` — a static GitHub Pages landing page that links to the live application.

See [`docs/DEPLOYMENT_GATEWAY.md`](docs/DEPLOYMENT_GATEWAY.md) for the full deployment sequence. GitHub Pages can host the static landing page, but the actual face-authenticated assistant requires the cloud services defined in `render.yaml`. The Open WebUI service runs in single-user mode behind the gateway; the default face enrollment cap is one account so multiple enrolled people do not share a single-user chat workspace.

**Security note:** the three-frame randomized head-turn check is a basic liveness heuristic, not certified presentation-attack detection. It is not spoof-proof and must not be treated as a guarantee against printed photos, replay, masks, or deepfakes. For high-risk use, add a specialist liveness/PAD provider and independent recovery factor.
