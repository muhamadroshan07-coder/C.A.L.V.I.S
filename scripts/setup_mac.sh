#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "This setup script is for macOS."; exit 1
fi
if ! command -v uv >/dev/null 2>&1; then
  echo "uv is required. Install it with: brew install uv"; exit 1
fi
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 22 is required. Install Node.js 22, then rerun this script."; exit 1
fi
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [[ "$NODE_MAJOR" -lt 18 || "$NODE_MAJOR" -gt 22 ]]; then
  echo "Open WebUI's source requires Node >=18.13 and <=22.x; found $(node -v)."; exit 1
fi

if [[ ! -f "$ROOT/.env" ]]; then
  cp "$ROOT/.env.example" "$ROOT/.env"
  echo "Created .env from .env.example. Review it before starting C.A.L.V.I.S."
fi

# Python 3.11 is within both source projects' declared compatibility ranges.
echo "Installing OpenJarvis engine dependencies (Python 3.11)..."
uv sync --project "$ROOT/engine/OpenJarvis" --python 3.11 --extra server --extra inference-cloud

echo "Installing Open WebUI backend dependencies (Python 3.11)..."
uv sync --project "$ROOT/interface/OpenWebUI" --python 3.11

echo "Installing Open WebUI frontend dependencies (Node $(node -v))..."
(cd "$ROOT/interface/OpenWebUI" && npm ci)

mkdir -p "$HOME/CALVIS_WORKSPACE" "$HOME/.calvis"
echo
echo "C.A.L.V.I.S. dependencies installed. Next run:"
echo "  $ROOT/START_CALVIS.command"
