# C.A.L.V.I.S. on GitHub Codespaces

## Required provider configuration

Codespaces cannot use a service bound to your Mac's `127.0.0.1`. You must configure a remotely reachable OpenAI-compatible provider endpoint and key.

Create these GitHub Codespaces secrets and enable access for this repository:

| Secret | Value |
|---|---|
| `CALVIS_API_BASE_URL` | A reachable HTTPS API base URL ending in `/v1` |
| `CALVIS_API_KEY` | The provider API key |

Do not commit credentials, paste them into the README, or put them in a tracked `.env` file. The Codespaces configuration declares the same secret names as recommended secrets so GitHub can prompt for them when creating a Codespace with advanced options.

`CALVIS_MODEL` defaults to `auto`. The launcher requests `<CALVIS_API_BASE_URL>/models` using the configured bearer key and selects the first model ID. If your provider does not support model listing, set a model ID in the terminal before starting:

```bash
export CALVIS_MODEL='your-model-id'
```

## Environment setup

The `.devcontainer/devcontainer.json` configuration:

- uses a Linux development container with Python 3.12;
- installs Node.js 22;
- runs `scripts/setup_codespaces.sh` after the container is created;
- forwards only port `5173`, marked Private by default;
- recommends the two required API secrets.

The setup script installs `uv`, syncs the OpenJarvis and Open WebUI Python projects, and runs `npm ci` for the Open WebUI frontend.

## Start and stop

Start the services from the Codespaces terminal:

```bash
bash scripts/start_calvis_codespaces.sh
```

Use the forwarded `5173` URL from the Ports tab. The launcher keeps ports `8000` and `8080` bound to loopback inside the Codespace; only the frontend port is forwarded.

Press `Control+C` in the terminal to stop the services. Stop the Codespace when you are finished using it.

## Security notes

- Keep port `5173` Private by default. A public forwarded port can be reached by anyone who has its URL.
- The prototype launcher enables signup so the first administrator account can be created. Do not set the port to Public while open signup is enabled for an audience you do not trust.
- Do not set `CALVIS_API_BASE_URL` to `http://127.0.0.1:31415/v1`; that address refers to the Codespace itself, not your Mac.
- Do not expose the model provider's API port without provider-side authentication and TLS.

## Current validation boundary

The Codespaces configuration and launcher are prepared in this source package, but a real Codespace has not been created from this repository in this session. Dependency installation and the combined service startup therefore remain to be verified in GitHub's environment. If startup fails, inspect:

- `logs/openjarvis.log`
- `logs/openwebui-backend.log`
- `logs/frontend.log`
