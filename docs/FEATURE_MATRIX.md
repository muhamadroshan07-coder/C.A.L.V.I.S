# C.A.L.V.I.S. feature status

This is an integration starter assembled from the three supplied repositories. The items below distinguish source capabilities from integration work that has and has not been verified.

| Capability | Included source / current wiring | Status in this package |
|---|---|---|
| Chat interface, conversation history, accounts and workspace | Open WebUI | Included; backend/frontend startup not yet verified on the target Mac |
| OpenAI-compatible model gateway | OpenJarvis cloud engine, routed to `CALVIS_API_BASE_URL` | Adapted for custom model IDs and model discovery; requires a working local endpoint |
| C.A.L.V.I.S. identity | Engine prompt, UI name, page title, onboarding and icon | Configured |
| Agents, tool orchestration and memory primitives | OpenJarvis | Source included and configured; individual tools depend on provider keys/dependencies |
| Knowledge/files and document workflows | Open WebUI and OpenJarvis document tools | Source included; full cross-layer workflows require target-machine testing |
| Inline charts | Open WebUI Chart.js visualization renderer/tool | Renderer enabled by default; end-to-end generation depends on provider/model tool-call support and is not yet verified |
| Voice features | Open WebUI voice support; Mark LVIII reference source | UI/source included; external speech services and full integration are not configured |
| Desktop/screen automation | Mark LVIII | Separate reference extension only; not imported, launched or granted control of the Mac |
| Mac desktop app packaging | Not included as a native signed app | Not implemented; starts as a local browser app |

## What is not verified yet

- Dependency installation and service startup on the user's Intel Mac / macOS Monterey.
- Compatibility of the user's exact FreeLLMAPI model with tool calls, streaming, images and chart workflows.
- Full end-to-end chart generation and data-file workflows.
- Mark LVIII integration with the CALVIS permissions model.

Do not describe these items as production-ready until tested in the target environment.
