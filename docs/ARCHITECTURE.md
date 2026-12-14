# C.A.L.V.I.S. architecture

```text
Browser (localhost:5173)
        |
        v
Open WebUI frontend + backend (localhost:8080)
        |
        | OpenAI-compatible API
        v
OpenJarvis API / agent gateway (localhost:8000)
        |
        | OpenAI SDK with OPENAI_BASE_URL
        v
FreeLLMAPI-compatible service (localhost:31415/v1)

Optional, isolated extension source:
Mark LVIII (voice / screen / desktop actions) — disabled by default
```

OpenJarvis remains an independent upstream package under `engine/OpenJarvis`. Open WebUI remains an independent upstream package under `interface/OpenWebUI`, with only the C.A.L.V.I.S. product identity changed in the main app shell and runtime name. Mark LVIII remains a separate source tree under `extensions/Mark-LVIII` and is not imported by the launcher.

The OpenJarvis OpenAI client honours `OPENAI_BASE_URL`; this build extends the CloudEngine routing and model listing so custom model identifiers exposed by a compatible gateway can be selected. The Open WebUI backend is configured to point at the OpenJarvis `/v1` API.

The chat frontend has its own tool orchestration and visualization support. OpenJarvis's managed-agent routes, direct model requests, and frontend-selected tools should be treated as separate capabilities; not every upstream feature is automatically cross-wired into every other project.
