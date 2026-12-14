#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ ! -f .env ]]; then
  echo "Missing face-auth-service/.env. Run: python3 generate_secrets.py"
  exit 1
fi
if [[ ! -d .venv ]]; then python3 -m venv .venv; fi
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python download_models.py
uvicorn app:app --host 127.0.0.1 --port 8001 --reload
