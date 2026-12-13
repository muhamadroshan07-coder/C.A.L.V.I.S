#!/usr/bin/env bash
set -euo pipefail
for url in http://127.0.0.1:8000/health http://127.0.0.1:8080/health http://127.0.0.1:5173/; do
  if curl -fsS "$url" >/dev/null; then echo "OK  $url"; else echo "NO  $url"; fi
done
