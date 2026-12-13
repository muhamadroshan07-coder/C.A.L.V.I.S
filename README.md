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
