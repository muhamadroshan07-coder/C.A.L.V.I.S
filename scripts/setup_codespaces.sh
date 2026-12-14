#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ "$(uname -s)" != "Linux" || "${CODESPACES:-}" != "true" ]]; then
  echo "This setup script is intended for GitHub Codespaces (Linux)."
  exit 1
fi

if ! command -v python3.12 >/dev/null 2>&1 && ! python3 -c 'import sys; assert sys.version_info[:2] == (3, 12)' >/dev/null 2>&1; then
  echo "Python 3.12 is required by the bundled Open WebUI source."
  exit 1
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [[ "$NODE_MAJOR" != "22" ]]; then
  echo "Node.js 22 is required; found $(node -v)."
  exit 1
fi

if ! command -v curl >/dev/null 2>&1; then
  echo "curl is required but was not found in the Codespace image."
  exit 1
fi

if ! command -v uv >/dev/null 2>&1; then
  echo "Installing uv..."
  curl -LsSf https://astral.sh/uv/install.sh | sh
fi
export PATH="$HOME/.local/bin:$PATH"

if ! command -v uv >/dev/null 2>&1; then
  echo "uv installation did not complete successfully."
  exit 1
fi

mkdir -p "$ROOT/logs" "$HOME/CALVIS_WORKSPACE" "$HOME/.calvis"

echo "Installing OpenJarvis API dependencies (Python 3.12)..."
uv sync --project "$ROOT/engine/OpenJarvis" --python 3.12 --extra server --extra inference-cloud

echo "Installing Open WebUI backend dependencies (Python 3.12)..."
uv sync --project "$ROOT/interface/OpenWebUI" --python 3.12

echo "Installing Open WebUI frontend dependencies (Node.js $(node -v))..."
(
  cd "$ROOT/interface/OpenWebUI"
  npm ci
)

echo
echo "C.A.L.V.I.S. Codespaces dependencies are installed."
echo "Next: add CALVIS_API_BASE_URL and CALVIS_API_KEY as Codespaces secrets, then run:"
echo "  bash scripts/start_calvis_codespaces.sh"
