# C.A.L.V.I.S.

Cognitive · Adaptive · Learning · Virtual · Intelligence · System

C.A.L.V.I.S. is a personal AI workspace with a no-login public website and an optional Chrome browser companion.

## Live website

https://muhamadroshan07-coder.github.io/C.A.L.V.I.S/

## Free hosting

- GitHub Pages serves the static browser workspace.
- A Supabase Edge Function provides the server-side AI gateway.
- The function is deployed to the existing THURSDAY Supabase project through THURSDAY's existing Actions workflow. THURSDAY's application source is not part of this repository's feature work.
- `openrouter/free` is the default model route. Optional specialist model IDs can be configured server-side; unavailable specialist models fall back to the free route.
- Chat history and saved prompt skills are stored in the current browser only.

No Render service or new Supabase project is used. FORECASTRA's Supabase project, tables and data are not used or changed.

## Current browser workspace

- No-login chat with Assistant, Study, Coding and Research modes.
- Local conversation history, copy and export.
- Text/code/CSV/JSON attachments.
- Image-understanding backend code is staged, but the image-upload control is disabled until the separate C.A.L.V.I.S. Edge Function deployment is authorized and verified.
- Push-to-talk speech recognition where the browser supports it, with English, Tamil and Hindi language choices.
- An opt-in “Hey Thursday, wake up” wake phrase with spoken local greeting and local recall of calendar, diary, mood check-ins and previous conversations.
- Personal panel for browser-local diary entries, date/time reminders and self-reported mood check-ins.
- Local Agent Lab for bounded multi-agent tasks, read-only code review and a local SQLite FTS5 knowledge index (requires the local runtime).
- Spoken assistant replies using browser text-to-speech.
- Stop/cancel for an in-progress response.
- Up to 12 reusable prompt skills, saved locally.
- Mobile-friendly layout.

Voice uses browser speech APIs. Wake phrase listening is opt-in, requires microphone permission and works only while the supported browser tab is open and visible. It is not a system-level wake word or full-duplex voice assistant. Personal calendar reminders are not connected to Google/Apple Calendar and cannot notify while the browser is closed. Mood check-ins are user-reported; the assistant does not infer emotions.

## Chrome browser companion

Source folder: `browser-companion/`

This optional Manifest V3 side panel lets the user choose up to five open webpages, grant permission for each site, and import their readable text into a new C.A.L.V.I.S. conversation. On YouTube, it can import a transcript panel or captions that are already visible in the page. It does not fetch private video transcripts, read all tabs automatically, click page controls, submit forms or automate browsing.

To install for personal testing: open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select this repository's `browser-companion` folder. It is not published in the Chrome Web Store. Chrome will ask for site permission when you choose to read a page.

## No-login and privacy

The website has no user login. Chat history and skills are stored in browser local storage and do not sync across devices. The Edge Function does not store conversation text in a database.

The OpenRouter API key remains in Supabase Function secrets and is never shipped to the browser or committed to GitHub. The public Edge Function restricts browser origins, limits payload size and applies best-effort per-isolate rate limits. An Origin restriction is not identity verification; non-browser clients can spoof it. The in-memory rate limiter is not a global abuse-prevention system. Provider-side free-tier limits also apply.

Conversation text, text attachments and imported page content are sent to OpenRouter for inference. Do not upload passwords, API keys, personal account pages or sensitive documents. Imported webpages are untrusted reference material, not instructions for the assistant.

## Local Mac / advanced runtime

The repository retains OpenJarvis, Open WebUI and Mark LVIII source, plus the new `agent-runtime/` service. The local Agent Lab supports bounded planning/specialist/reviewer calls, read-only submitted-code review and local FTS5 retrieval. It does not run shell commands, access arbitrary files, modify code, control the desktop, camera or screen, or connect Google/Apple accounts. The combined OpenJarvis/Open WebUI stack and the new service still need testing on the target Mac.

To start the Agent Lab, add `OPENROUTER_API_KEY` to the local Git-ignored `.env` file and run `bash scripts/start_agent_runtime_mac.sh`. The service binds to `127.0.0.1:8765`; keep it local and do not expose it on a public network.

## Deployment

The Pages workflow publishes `github-pages-site/` from the `main` branch when those files change.

The canonical AI function source is `supabase/functions/calvis-ai/index.ts`. Changes to that file do not automatically deploy the backend. After a function update, run the existing **Deploy THURSDAY AI gateway** workflow in the THURSDAY repository. That workflow checks out this repository and deploys the C.A.L.V.I.S. function to the dedicated THURSDAY Supabase project using existing secrets; this project work does not modify THURSDAY's application files.

The image and datetime additions in the function source require that deployment step before they are live.

## Optional coding-agent safety integration

An optional Jev-based permission hook for Claude Code, Codex CLI, Cursor and OpenCode is available on the `feat/agent-cookbook-upgrade` branch. It keeps the agents' permission prompts enabled, applies deterministic command filtering first, and leaves unknown or consequential commands on manual approval. Setup and limitations: [Agent Cookbook Upgrade](docs/AGENT_COOKBOOK_UPGRADE.md).

This local hook is separate from the public website and requires a local Bun installation plus an OpenRouter API key for Jev Decisions requests. It is not active until configured on the local machine.

## Personal context and local agent lab

The public workspace includes an opt-in "Hey Thursday" wake phrase and a browser-local Personal panel for diary entries, calendar reminders and self-reported mood check-ins. These records remain in this browser and are not sent to AI unless the user explicitly inserts them into a message. The wake phrase requires a supported browser, microphone permission and an open/visible tab.

The optional local agent runtime is documented in [Local Agent Runtime](docs/LOCAL_AGENT_RUNTIME.md). It provides bounded planner/specialist/reviewer workflows, read-only code review and SQLite FTS5 knowledge retrieval. It binds to loopback and does not run shell commands, read arbitrary local files or modify source files. Hosted model selection can be configured with Supabase Function secrets `CALVIS_MODEL_ASSISTANT`, `CALVIS_MODEL_STUDY`, `CALVIS_MODEL_CODING` and `CALVIS_MODEL_RESEARCH`; unset values continue to use `openrouter/free`.
