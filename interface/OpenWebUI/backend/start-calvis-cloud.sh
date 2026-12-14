#!/usr/bin/env bash
set -Eeuo pipefail

# Render runs this from Open WebUI's /app/backend working directory.
SCRIPT_DIR="$(cd -- "$(dirname -- "\${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

: "\${OPENJARVIS_ADDR:?Render must provide the private OpenJarvis host:port}"
: "\${OPENJARVIS_API_KEY:?Render must provide the private OpenJarvis API key}"

# Render's fromService hostport is "hostname:port". Open WebUI expects
# semicolon-separated OpenAI-compatible base URLs and API keys.
OPENJARVIS_BASE_URL="\${OPENJARVIS_ADDR%/}"
case "$OPENJARVIS_BASE_URL" in
  http://*|https://*) ;;
  *) OPENJARVIS_BASE_URL="http://\${OPENJARVIS_BASE_URL}" ;;
esac

export OPENAI_API_BASE_URLS="\${OPENAI_API_BASE_URLS:-\${OPENJARVIS_BASE_URL}/v1}"
export OPENAI_API_KEYS="\${OPENAI_API_KEYS:-\${OPENJARVIS_API_KEY}}"
export ENABLE_OPENAI_API="\${ENABLE_OPENAI_API:-True}"

# The public face-auth gateway is the only user-facing service. Open WebUI
# stays private on Render's private network; the gateway validates the
# HttpOnly face-session cookie before proxying traffic here.
export WEBUI_AUTH="\${WEBUI_AUTH:-False}"
export ENABLE_SIGNUP="\${ENABLE_SIGNUP:-False}"
export WEBUI_URL="\${WEBUI_URL:-https://calvis-gateway.onrender.com}"

echo "Starting private C.A.L.V.I.S. Open WebUI service."
echo "OpenJarvis endpoint configured on Render's private network."
exec bash "$SCRIPT_DIR/start.sh"
