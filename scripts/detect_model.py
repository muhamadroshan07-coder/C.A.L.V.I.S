#!/usr/bin/env python3
"""Discover the first model ID exposed by a local OpenAI-compatible endpoint."""
import json, os, sys, urllib.request, urllib.error

base = os.environ.get("CALVIS_API_BASE_URL", "http://127.0.0.1:31415/v1").rstrip("/")
key = os.environ.get("CALVIS_API_KEY", "local")
req = urllib.request.Request(base + "/models", headers={"Authorization": f"Bearer {key}"})
try:
    with urllib.request.urlopen(req, timeout=5) as response:
        data = json.loads(response.read().decode("utf-8"))
    models = data.get("data", [])
    model_id = next((item.get("id") for item in models if item.get("id")), None)
    if not model_id:
        raise RuntimeError("The /models response contained no model IDs.")
    print(model_id)
except Exception as exc:
    print(f"Could not discover a model at {base}/models: {exc}", file=sys.stderr)
    sys.exit(1)
