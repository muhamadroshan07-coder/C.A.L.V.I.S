# C.A.L.V.I.S. Local Agent Runtime

This optional local service adds a bounded multi-agent pipeline, independent read-only code review, and a local SQLite FTS5 knowledge index. It is deliberately separate from the public no-login Edge Function. The Agent Lab panel in the browser workspace calls this service over loopback when it is running.

## Start

1. Add your OpenRouter API key to the local, Git-ignored root .env file as OPENROUTER_API_KEY=...
2. Optionally configure specialist model IDs in that same local file:
   - CALVIS_MODEL_PLANNER
   - CALVIS_MODEL_RESEARCHER
   - CALVIS_MODEL_CODER
   - CALVIS_MODEL_REVIEWER
3. Run `bash scripts/start_agent_runtime_mac.sh` from the repository root.
4. The service listens only on 127.0.0.1:8765. Check GET /health.

Every specialist defaults to openrouter/free if its own environment variable is unset. If a configured model is unavailable because of a supported transient/model error, the service falls back to openrouter/free. Free models and their tool/capability availability can change. Requests to the Decisions API for Jev are separate from this runtime and may be billed independently.

## Agent endpoints

- POST /v1/agent/run: planner -> researcher or coder -> independent reviewer. Maximum three model calls per request. It retrieves matching chunks from the local knowledge index and checks for repeated outputs to stop a loop.
- POST /v1/review: read-only code review of up to 10 source files supplied in the request.
- POST /v1/knowledge/index: split and index user-submitted text into local SQLite FTS5.
- POST /v1/knowledge/search: retrieve relevant local chunks.
- GET /health: local runtime and model configuration status.

Example multi-agent request:

```json
{
  "task": "Review this project plan and identify missing validation steps",
  "mode": "research",
  "context": "Paste relevant project notes here."
}
```

Example code-review request:

```json
{
  "task": "Find correctness issues and explain the impact",
  "files": [
    { "path": "src/example.ts", "content": "export function total(values: number[]) { return values[0]; }" }
  ]
}
```

Index a document by sending its name and full text to /v1/knowledge/index. The index is stored under ~/.calvis/knowledge.sqlite3. It uses keyword retrieval (SQLite FTS5), not vector embeddings. The retrieved chunks are included as reference context in the multi-agent workflow.

## Limits and privacy

- This service binds to 127.0.0.1 only and allows browser CORS only from the C.A.L.V.I.S. GitHub Pages origin and the two local development origins. The browser may ask you to allow local network access.
- It accepts only text explicitly submitted in each request. It does not crawl folders, read Mac files, execute shell commands, change files, control the desktop, browse websites, or access Google/Apple accounts.
- The local index and its source text remain on this Mac. Prompts submitted to agent/review endpoints are sent to OpenRouter for model inference.
- Diary/calendar/mood records in the public app are separate browser-local data. They are not included in agent prompts unless the user explicitly inserts them into a chat or request.
- A three-stage workflow is bounded by design. Repeated outputs stop the pipeline; no autonomous infinite loop is allowed.
- The reviewer reports suggestions only. It does not auto-apply patches.
- Do not index passwords, API keys, private account exports or other secrets. Do not expose this service on 0.0.0.0 or a public network.

## API costs

The default openrouter/free route has no model-token price while free capacity is available, but the model may change, be rate-limited or unavailable. Configured specialist models can have different prices. Each agent workflow makes up to three completion requests; code review makes one. Check current OpenRouter model pricing and limits before configuring paid model IDs.
