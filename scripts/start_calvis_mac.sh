#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$ROOT/.env"
if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing .env. Run scripts/setup_mac.sh first."; exit 1
fi
set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

export CALVIS_API_BASE_URL="${CALVIS_API_BASE_URL:-http://127.0.0.1:31415/v1}"
export CALVIS_API_KEY="${CALVIS_API_KEY:-local}"
export OPENAI_BASE_URL="$CALVIS_API_BASE_URL"
export OPENAI_API_KEY="$CALVIS_API_KEY"
export OPENJARVIS_CONFIG="$ROOT/config/openjarvis.toml"
export WEBUI_NAME="C.A.L.V.I.S."
export WEBUI_AUTH="True"
export ENABLE_SIGNUP="True"
export ENABLE_OPENAI_API="True"
export OPENAI_API_BASE_URLS="http://127.0.0.1:8000/v1"
export OPENAI_API_KEYS="calvis-local"
export WEBUI_BACKEND_URL="http://127.0.0.1:8080"
export PYTHONPATH="$ROOT/interface/OpenWebUI/backend${PYTHONPATH:+:$PYTHONPATH}"

if [[ "${CALVIS_MODEL:-auto}" == "auto" || -z "${CALVIS_MODEL:-}" ]]; then
  echo "Discovering model from $CALVIS_API_BASE_URL/models ..."
  export CALVIS_MODEL="$(python3 "$ROOT/scripts/detect_model.py")" || {
    echo "Could not detect the model. Set CALVIS_MODEL to an ID from your FreeLLMAPI /v1/models response in .env."; exit 1;
  }
fi

# Make the chosen model visible to the OpenJarvis CloudEngine model catalogue.
export CALVIS_MODEL

PIDS=()
cleanup() {
  echo "Stopping C.A.L.V.I.S. services..."
  for pid in "${PIDS[@]:-}"; do kill "$pid" 2>/dev/null || true; done
  wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

# Start the OpenJarvis API/agent engine first.
(
  cd "$ROOT/engine/OpenJarvis"
  uv run --project "$ROOT/engine/OpenJarvis" jarvis serve --host 127.0.0.1 --port 8000 --engine cloud --model "$CALVIS_MODEL" --agent orchestrator
) >"$ROOT/logs/openjarvis.log" 2>&1 &
PIDS+=("$!")

# Wait for the engine health endpoint.
ready=0
for _ in $(seq 1 40); do
  if curl -fsS http://127.0.0.1:8000/health >/dev/null 2>&1; then ready=1; break; fi
  sleep 1
done
if [[ "$ready" != "1" ]]; then
  echo "OpenJarvis did not become healthy. See logs/openjarvis.log"; exit 1
fi

# Start the Open WebUI backend, connected to the OpenJarvis OpenAI-compatible API.
(
  cd "$ROOT/interface/OpenWebUI"
  uv run --project "$ROOT/interface/OpenWebUI" open-webui serve --host 127.0.0.1 --port 8080
) >"$ROOT/logs/openwebui-backend.log" 2>&1 &
PIDS+=("$!")

ready=0
for _ in $(seq 1 60); do
  if curl -fsS http://127.0.0.1:8080/health >/dev/null 2>&1; then ready=1; break; fi
  sleep 1
done
if [[ "$ready" != "1" ]]; then
  echo "Open WebUI backend did not become healthy. See logs/openwebui-backend.log"; exit 1
fi

# Start the Svelte/Vite frontend with API requests proxied to the local backend.
(
  cd "$ROOT/interface/OpenWebUI"
  npm run dev -- --host 127.0.0.1 --port 5173
) >"$ROOT/logs/frontend.log" 2>&1 &
PIDS+=("$!")

ready=0
for _ in $(seq 1 90); do
  if curl -fsS http://127.0.0.1:5173/ >/dev/null 2>&1; then ready=1; break; fi
  sleep 1
done
if [[ "$ready" != "1" ]]; then
  echo "Frontend did not become ready. See logs/frontend.log"; exit 1
fi

open "http://127.0.0.1:5173" || true
echo "C.A.L.V.I.S. is running at http://127.0.0.1:5173"
echo "Keep this Terminal window open. Press Control+C to stop all services."
wait
