# C.A.L.V.I.S. architecture

## Public no-login workspace

```text
Chrome / Safari / Firefox browser
        |
        v
GitHub Pages static workspace
        |
        | HTTPS request; browser-origin CORS
        v
Supabase Edge Function: calvis-ai
        |
        | server-side OPENROUTER_API_KEY
        v
OpenRouter openrouter/free
        |
        v
Free model selected for available request capabilities
```

The static site provides chat, local conversation history, saved skills, browser speech APIs and text attachments. Image-understanding support is staged in the Edge Function source but disabled in the public UI until backend deployment is verified. It does not run Python or access local computer resources.

The optional Chrome Manifest V3 side panel is a separate extension under `browser-companion/`. Users choose up to five tabs, grant each site's host permission, review page text, and open that content in the website. The extension only reads user-selected page text and visible YouTube transcript/captions. It does not navigate, click or submit forms.

## Local advanced-runtime source (not the public site)

```text
Local browser (localhost:5173)
        |
        v
Open WebUI frontend + backend (localhost:8080)
        |
        | OpenAI-compatible API
        v
OpenJarvis API / agent gateway (localhost:8000)
        |
        | OpenAI-compatible model endpoint
        v
Configured local or remote model API
```

OpenJarvis remains under `engine/OpenJarvis/`; Open WebUI remains under `interface/OpenWebUI/`. The local scripts are an experimental startup path. Dependency installation, service startup, tool calls and the combined experience have not been end-to-end verified on the target Intel Mac.

Mark LVIII remains a separate reference extension under `extensions/Mark-LVIII/`. It is not imported into the public app, granted screen access or authorized to control the Mac.

## Capability boundaries

- OpenRouter API key stays in the Edge Function secret store; it is not sent to browser JavaScript.
- The public free router can dynamically select different models, so tool and multimodal support depends on the route's selected compatible model.
- Image and datetime handling exist in the current Edge Function source. They are not active until the existing THURSDAY deployment workflow is run for the updated function.
- Web search, document indexing/RAG, cross-app connectors, cloud chat sync and local shell execution are not enabled in the public website.
- Local computer actions must use a separate permissioned local process; they must never be proxied through the public Edge Function.

See `docs/FEATURE_MATRIX.md` and `docs/SECURITY.md` for feature status and security requirements.
