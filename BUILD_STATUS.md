# Build and validation status

**Package stage:** browser workspace feature upgrade / alpha.

## Implemented in source

- Public no-login chat workspace with Assistant, Study, Coding and Research modes.
- Browser-local conversation history, export and copy.
- Text/code/CSV/JSON attachments.
- Push-to-talk speech recognition (browser-dependent) and speech-synthesis playback.
- Cancel current generation with an AbortController.
- Up to 12 locally saved reusable prompt skills.
- Optional Chrome Manifest V3 companion with user-selected tabs, per-site permission prompts and a five-source batch limit.
- YouTube page text capture, including a visible transcript panel or player captions when available.
- Image-understanding Edge Function code staged; the public image-upload control is disabled until an authorized backend deployment is verified.
- OpenRouter datetime server tool configured for Asia/Kolkata.
- Updated architecture, feature matrix, deployment and security documentation.

## Checks completed in the code-edit environment

- JavaScript syntax checks passed for the public app.js and Chrome companion sidepanel.js.
- Chrome companion manifest.json parsed successfully as JSON.
- Static source checks confirmed image message payload validation, voice hooks, saved skills, request cancellation, selected-tab flow and transcript selectors.
- No changes were made to the THURSDAY repository.
- No changes were made to FORECASTRA's Supabase project.

## Deployment status that must be checked

- GitHub Pages deployment succeeded in run #12 (commit ae772721ebdd94e253c30364f930811d5b201a55). Both validation and publish jobs passed: https://github.com/muhamadroshan07-coder/C.A.L.V.I.S/actions/runs/49532828403.
- The updated Edge Function source is committed here, but the Supabase connector denied access to the THURSDAY project during verification. No backend redeployment was attempted. Image understanding and datetime support must be considered staged, not live.
- The Chrome companion is not in the Chrome Web Store. It requires local Load unpacked installation from browser-companion/.

## Not end-to-end validated

- The public website could not be visually exercised in a real browser in this build session.
- Browser permission prompts and extension execution must be checked in the target Chrome profile.
- Voice capabilities depend on browser/platform SpeechRecognition and SpeechSynthesis support.
- Image compatibility will depend on the free model selected for each OpenRouter request once server deployment is authorized.
- Edge Function runtime deployment and an actual image/date request must be verified after deployment.
- Installing OpenJarvis/Open WebUI dependencies, starting all services, and testing local tools on the Intel Mac remain outstanding.
- Full duplex live voice, local Mac file access, shell/code execution, screen/desktop automation, RAG, multi-agent execution, cloud history sync, external app connectors and automatic web search are not part of this build.

See docs/FEATURE_MATRIX.md, docs/FEATURE_AUDIT_2026-12-15.md, and docs/SECURITY.md for capability and safety details.
