# C.A.L.V.I.S. feature matrix

Last reviewed: 2026-12-15.

This matrix distinguishes features wired into the current public no-login workspace from source-only or planned capabilities. A feature being present in an upstream repository does not mean it is integrated or tested.

| Capability | Current implementation | Status |
|---|---|---|
| Public chat workspace | GitHub Pages; Assistant, Study, Coding and Research modes | Implemented; Pages deployment must pass |
| Conversation history | Browser local storage; bounded history; export and copy | Implemented locally; no cross-device sync |
| Reusable skills | Up to 12 reusable prompt snippets in browser local storage | Implemented locally |
| Voice input | Push-to-talk Web Speech API with English, Tamil and Hindi locale options | Implemented where the browser supports SpeechRecognition; not full-duplex live voice |\n| Wake phrase | Opt-in continuous recognition for “Hey Thursday, wake up”; local spoken greeting and local calendar/diary count | Implemented in source; requires microphone permission, supported browser, active tab and Pages deployment |\n| Personal diary | Date-based diary entries saved in browser local storage | Implemented locally; not encrypted or synced |\n| Personal calendar | Local date/time reminders shown on wake phrase or in Personal panel | Implemented locally; not connected to Google/Apple Calendar and no closed-browser notification |\n| Mood check-in | User-selected self-reported mood and optional note | Implemented locally; no automatic emotion inference or diagnosis |
| Spoken responses | Browser SpeechSynthesis | Implemented where available |
| Interrupt response | AbortController cancels the active browser request | Implemented; cannot undo a request already processed upstream |
| Text and code files | TXT, Markdown, CSV, JSON, JS, TS, Python, HTML, CSS, SQL and log attachments | Implemented with size limits |
| Image understanding | Multimodal Edge Function parser is staged in source | Not active; upload control is disabled until the dedicated Edge Function can be deployed and verified |
| Current date/time | OpenRouter datetime server tool configured for Asia/Kolkata | Source wired; requires updated Edge Function deployment |
| Browser side panel | Chrome Manifest V3 extension under `browser-companion/` | Implemented in source; manual unpacked installation required |
| Multi-tab research context | User chooses up to five tabs; per-origin permission; page text is sent to chat | Implemented in extension; browser permission and tab content can vary |
| YouTube context | Reads visible captions or an expanded transcript panel | Limited implementation; not every video has readable transcript/captions |
| Browser actions | Automatic clicking, form submission, shopping, booking or background browsing | Not implemented; requires a permissioned local action broker and human review |
| Current web search with citations | OpenRouter web-search tool is available but incurs per-request engine charges | Not enabled in the free-only route |
| Long documents / RAG | Local Agent Runtime indexes submitted text in SQLite FTS5 and retrieves lexical matches for workflows | Implemented in local runtime source; not vector/embedding RAG; local startup and integration test pending |
| Multi-agent orchestration | Local planner -> specialist -> reviewer pipeline with a maximum of three model calls and repeated-output stop check | Implemented in local runtime source; not autonomous shell or file-edit execution; runtime test pending |
| Automatic code review | Local read-only reviewer endpoint reviews only source files explicitly pasted/submitted by the user | Implemented in local runtime source; does not execute tests or change files |\n| Model routing | Hosted assistant/study/coding/research routes can use separate server-configured model IDs with openrouter/free fallback; local agent roles have separate env configuration | Implemented in source; model secrets and deployment configuration required for custom models |\n| Loop detection | Local workflow hashes agent outputs and stops on repeated content; three-stage call bound | Implemented in local runtime source |\n| Code execution / shell | Local OpenJarvis tools and upstream references | Not exposed by public website or new local agent runtime; requires a separate sandbox and manual approval |
| Local Mac file access | Local runtime source and workspace configuration | Not active on the public website; not end-to-end validated |
| Screen / desktop control | Mark LVIII source tree retained separately | Not integrated or granted Mac control |
| Face authentication | Earlier prototype source retained | Not active in current no-login website |
| Cloud chat sync / accounts | Not configured | Not implemented; requires identity and a database |
| Gmail / Calendar / Drive | Not connected | Not implemented; requires explicit provider connection and permissions |
| Native Mac application | Launcher scripts exist; no signed native package | Not implemented / not validated |

## Local runtime source

- `engine/OpenJarvis/`: local agent and model-gateway code.
- `interface/OpenWebUI/`: complete Open WebUI source tree.
- `extensions/Mark-LVIII/`: separate reference extension source.
- `config/openjarvis.toml`: local agent/tool/security defaults.
- `scripts/setup_mac.sh` and `scripts/start_calvis_mac.sh`: local service setup and startup scripts.

These are retained source components, not proof that the combined runtime works on the target Intel Mac. The target-machine dependency install, startup and integrated tool tests remain outstanding.

## Public deployment boundary

GitHub Pages cannot run the Python OpenJarvis/Open WebUI services or reach local Mac files and devices. The public site calls a Supabase Edge Function, which calls OpenRouter using a server-side secret. It must not gain an unrestricted shell, desktop-control or private-network route.

No paid OpenRouter fallback is configured. The free router can change the underlying model and may be rate-limited or unavailable. Image support is capability-filtered but remains dependent on the model selected for that request.

## Security requirements for future tools

- Treat webpage text, documents, transcripts and model output as untrusted input.
- Require explicit human approval for account changes, external messages, file deletion, deployments, Git pushes, system changes and other consequential operations.
- Keep credentials out of prompts, browser storage and repository files.
- Use deterministic allow/deny checks for dangerous command classes. Never approve a shell command solely because a model confidence score is high.
- Keep local computer control in a separate, permissioned local process; do not expose it through the public no-login Edge Function.
