# C.A.L.V.I.S. feature audit — 2026-12-15

## Scope

This review compares the project's current public website and retained local source trees with publicly documented capabilities from current AI browser and assistant products, plus the uploaded OpenRouter Agent Cookbook.

It is a focused product/technical review, not a claim that every YouTube video or every product feature on the internet was exhaustively reviewed. Public product examples used as references include:

- Google Gemini in Chrome: current-tab context, user-shared multi-tab comparisons, skills, selected content, summaries and certain multi-step browser actions. Availability and account/region requirements vary. https://support.google.com/chrome/answer/16283624
- Google's Chrome AI overview: Skills, summarize content/YouTube videos, selected page content and Auto Browse; some Auto Browse plans are paid/market-limited. https://www.google.com/intl/en_in/chrome/ai-innovations/gemini-in-chrome/
- YouTube's Ask YouTube announcement: conversational video discovery with follow-up questions and structured results. This is a YouTube product capability, not an API that this project can assume is freely available. https://blog.youtube/news-and-events/youtube-news-google-io-2026/
- OpenAI Work and Codex: desktop/local-folder permissions, voice, browser tasks and project workflows. Local access depends on the desktop app and explicit user permission. https://help.openai.com/en/articles/20001275-chatgpt-work-and-codex
- OpenRouter server tools and free router: current date/time, web search, image input and tool-capability routing. Pricing differs by tool; web-search engines can charge per request. https://openrouter.ai/tools and https://openrouter.ai/openrouter/free
- The uploaded OpenRouter Agent Cookbook includes recipes for multi-agent workflows, voice push-to-talk, image understanding, RAG, delegating to cheaper models and permission hooks with deterministic risky-command rules.

## What this review added to C.A.L.V.I.S.

| Product capability pattern | C.A.L.V.I.S. implementation in this branch |
|---|---|
| Ask questions about current pages | Chrome side-panel companion imports a page the user chooses |
| Compare several open tabs | The extension can queue up to five selected tabs, one at a time |
| Selected page content | The extension imports selected text when a text selection exists; otherwise it imports readable page text |
| YouTube media context | It imports a visible transcript panel or player captions when available; it does not extract arbitrary/private video streams |
| Reusable skills | The web app stores up to 12 prompt snippets locally and lets the user reuse/delete them |
| Talk to the assistant | Push-to-talk browser speech recognition where supported, with English, Tamil and Hindi language selections |
| Hear assistant replies | Browser speech synthesis on each assistant response |
| Interrupt an answer | The active fetch can be aborted from the stop control or Escape |
| Image understanding | Bounded PNG/JPEG/WebP input and multimodal request validation in the Edge Function source |
| Current time awareness | OpenRouter datetime server tool configured for Asia/Kolkata in the Edge Function source |
| File and code context | Existing text/code/data attachment flow retained |

Image and datetime support are staged in the Edge Function source and require redeployment through the existing THURSDAY GitHub Actions workflow before they are live.

## What is deliberately not enabled

### Live internet search

OpenRouter's hosted web-search server tool can search during a response and return sources, but its published engine prices are per request. It is not switched on in this free-only endpoint. The Chrome companion can bring in the pages the user has explicitly selected; that is not a replacement for full web search.

### Autonomous browser actions

Current premium browser assistants may fill forms, click controls or perform multi-step actions. C.A.L.V.I.S. does not do that. The extension is read-only. Adding actions would require a separate permissioned broker, a visible action preview and explicit human confirmation for submissions or consequential changes.

### Full-duplex live voice

This upgrade provides push-to-talk speech recognition and browser text-to-speech. It does not provide continuous simultaneous speech/listening, interruption-aware conversational audio streaming or voice-driven tool execution. Those need a dedicated audio streaming pipeline and stronger browser/platform integration.

### Full YouTube discovery and video understanding

The extension can import available transcript/captions from an opened YouTube page. It does not crawl all of YouTube, search YouTube's catalogue, download videos, or process arbitrary video/audio files. YouTube's conversational search experience is a separate product and no free public API for reproducing it is assumed.

### Local Mac coding/computer agent

The repository already contains OpenJarvis, Open WebUI and Mark LVIII source trees. They are not automatically active just because the code is present. The public GitHub Pages website cannot access the Mac's folders, terminal, screen or camera. A local companion service is needed, and it must remain loopback-only, workspace-restricted and approval-gated.

### Long-term memory, RAG and external apps

Local browser history is not cloud-synced memory. RAG requires an indexing/storage pipeline and document lifecycle. Gmail, Calendar, Drive and similar tools need explicit OAuth/provider connection and data permissions. They are not enabled in this no-login deployment.

### Multi-agent orchestration and Jev permissions

The OpenJarvis agent source and the Cookbook's orchestration recipes are useful foundations, but multi-agent coordination is not wired into the public Edge Function. Jev's confidence score must never be the security boundary. Dangerous/irreversible commands must be blocked by deterministic rules and must keep manual confirmation.

## Recommended next build order

1. **Deploy and validate the updated Edge Function**: test text, image and Asia/Kolkata date/time requests against the free route.
2. **Test the Chrome companion in the target Chrome profile**: verify per-site permission prompts, page capture, five-tab comparison and available YouTube captions.
3. **Add a local C.A.L.V.I.S. bridge**: start with read-only access to a user-selected workspace folder; then add a preview-and-confirm code patch workflow. No arbitrary shell commands or background control.
4. **Add grounded research**: only enable web search with a clear per-query cost limit and sources/citations, or use a separate genuinely free public data source.
5. **Add local RAG and project memory**: explicit folder selection, local index, clear/delete controls and documented retention.
6. **Add specialist agents**: planner, researcher, implementer and reviewer with shared task state, bounded turns, and explicit approval points.
7. **Upgrade voice**: streaming speech input/output, stop/interrupt behavior and visible transcript review, subject to browser/platform capability.

## Free-tier constraints

- `openrouter/free` has zero token price but its model availability, per-model rate limits and request capacity can change.
- The router filters for supported capabilities such as image input and tool calling; a particular request still depends on the compatible model currently available.
- OpenRouter's datetime utility has no separate tool fee beyond model usage; web-search engines can charge per request.
- GitHub Pages and Supabase free quotas apply. No paid fallback or new hosting service is configured.

## Preservation

This project update changes only the C.A.L.V.I.S. repository. It does not edit THURSDAY application files, secrets, workflows or data. The existing THURSDAY workflow is only the already-established delivery path for the C.A.L.V.I.S. Edge Function. FORECASTRA's Supabase project remains separate and untouched.
