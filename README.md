# C.A.L.V.I.S.

Cognitive · Adaptive · Learning · Virtual · Intelligence · System

C.A.L.V.I.S. is a personal AI workspace with a public, no-login website.

## Live website

https://muhamadroshan07-coder.github.io/C.A.L.V.I.S/

## Free hosting architecture

- GitHub Pages serves the browser website.
- A Supabase Edge Function provides the server-side AI gateway.
- The Edge Function is deployed through the existing THURSDAY GitHub Actions workflow into the separate THURSDAY Supabase project.
- OpenRouter's free-model router is used for inference. No paid fallback is configured.
- Chat history is saved in the current browser only.

No Render service or new Supabase project is used. FORECASTRA's Supabase project, tables and data are not used or changed.

## No-login and privacy

The website has no user login. Chat history is stored in browser local storage and does not sync across devices. The Edge Function does not store conversation text in a database.

The OpenRouter API key remains in Supabase Function secrets and is never shipped to the browser or committed to GitHub. The public Edge Function restricts browser origins, limits payload size and applies best-effort per-IP limits. A browser Origin restriction is not identity verification; non-browser clients can spoof Origin. Provider-side limits are also applied.

Conversation text and optional text/code/CSV/JSON attachments are sent to the AI provider to generate replies. Do not upload passwords, API keys, private information or sensitive documents.

The OpenRouter free router uses only free model capacity. Availability and rate limits vary, and it may be busy. The website displays a retry message rather than switching to a paid model.

## Current free website features

Responsive chat interface, Assistant/Study/Coding/Research modes, local conversation history, text/code/CSV/JSON attachments, copy responses and export conversations.

## Not included in this static deployment

The full Python OpenJarvis service, the Open WebUI Python backend, desktop/system automation, voice services, cloud-synced accounts and the camera face-authentication prototype are not active in this no-login static deployment. Their source files remain in the repository as optional project material. GitHub Pages and Supabase Edge Functions do not run that Docker/Python stack.

## Deployment

The Pages workflow publishes the website from github-pages-site. The canonical Edge Function source is supabase/functions/calvis-ai/index.ts. The THURSDAY repository's existing Deploy THURSDAY AI gateway workflow checks out this repository and deploys that function to the dedicated THURSDAY Supabase project using the already-configured Supabase and OpenRouter secrets.

For future Edge Function changes, run the Deploy THURSDAY AI gateway workflow in the THURSDAY repository after pushing the change to this repository.
