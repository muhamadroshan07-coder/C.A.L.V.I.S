#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
export PATH="$HOME/.local/bin:$PATH"

if [[ "${CODESPACES:-}" != "true" ]]; then
  echo "This launcher is intended for GitHub Codespaces."
  exit 1
fi

if [[ -z "${CALVIS_API_BASE_URL:-}" ]]; then
  echo "Missing CALVIS_API_BASE_URL. Add it as a Codespaces secret and restart the Codespace."
  exit 1
fi
if [[ -z "${CALVIS_API_KEY:-}" ]]; then
  echo "Missing CALVIS_API_KEY. Add it as a Codespaces secret and restart the Codespace."
  exit 1
fi

CALVIS_API_BASE_URL="${CALVIS_API_BASE_URL%/}"
case "$CALVIS_API_BASE_URL" in
  http://localhost*|https://localhost*|http://127.0.0.1*|https://127.0.0.1*|http://\[::1\]*|https://\[::1\]*)
    echo "CALVIS_API_BASE_URL points to this container's localhost."
    echo "Codespaces cannot reach the model service running only on your Mac."
    echo "Use an externally reachable, secured OpenAI-compatible API URL ending in /v1."
    exit 1
    ;;
esac

export CALVIS_API_BASE_URL
export CALVIS_MODEL="${CALVIS_MODEL:-auto}"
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

if [[ "$CALVIS_MODEL" == "auto" || -z "$CALVIS_MODEL" ]]; then
  echo "Discovering model from ${CALVIS_API_BASE_URL}/models ..."
  CALVIS_MODEL="$(python3 "$ROOT/scripts/detect_model.py")" || {
    echo "Model discovery failed. Check the API URL, API key, and provider's /v1/models endpoint."
    exit 1
  }
fi
export CALVIS_MODEL
echo "Using configured model: $CALVIS_MODEL"

PIDS=()
cleanup() {
  echo "Stopping C.A.L.V.I.S. services..."
  for pid in "${PIDS[@]:-}"; do
    kill "$pid" 2>/dev/null || true
  done
  wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

(
  cd "$ROOT/engine/OpenJarvis"
  uv run --project "$ROOT/engine/OpenJarvis" jarvis serve \
    --host 127.0.0.1 --port 8000 --engine cloud --model "$CALVIS_MODEL" --agent orchestrator
) >"$ROOT/logs/openjarvis.log" 2>&1 &
PIDS+=("$!")

ready=0
for _ in $(seq 1 90); do
  if curl -fsS http://127.0.0.1:8000/health >/dev/null 2>&1; then ready=1; break; fi
  sleep 1
done
if [[ "$ready" != "1" ]]; then
  echo "OpenJarvis did not become healthy. Inspect logs/openjarvis.log."
  exit 1
fi

(
  cd "$ROOT/interface/OpenWebUI"
  uv run --project "$ROOT/interface/OpenWebUI" open-webui serve --host 127.0.0.1 --port 8080
) >"$ROOT/logs/openwebui-backend.log" 2>&1 &
PIDS+=("$!")

ready=0
for _ in $(seq 1 120); do
  if curl -fsS http://127.0.0.1:8080/health >/dev/null 2>&1; then ready=1; break; fi
  sleep 1
done
if [[ "$ready" != "1" ]]; then
  echo "Open WebUI backend did not become healthy. Inspect logs/openwebui-backend.log."
  exit 1
fi

(
  cd "$ROOT/interface/OpenWebUI"
  npm run dev -- --host 0.0.0.0 --port 5173 --strictPort
) >"$ROOT/logs/frontend.log" 2>&1 &
PIDS+=("$!")

ready=0
for _ in $(seq 1 120); do
  if curl -fsS http://127.0.0.1:5173/ >/dev/null 2>&1; then ready=1; break; fi
  sleep 1
done
if [[ "$ready" != "1" ]]; then
  echo "Frontend did not become ready. Inspect logs/frontend.log."
  exit 1
fi

echo
echo "C.A.L.V.I.S. is running on Codespaces port 5173."
echo "Open the PORTS tab and use the forwarded URL for port 5173."
echo "Keep this terminal session running. Press Control+C to stop all services."
wait
