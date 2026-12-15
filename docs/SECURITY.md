# C.A.L.V.I.S. security model

## Public no-login website

The public website is intentionally a small static client. It calls the C.A.L.V.I.S. Supabase Edge Function, which uses the OpenRouter secret stored server-side.

- Never put `OPENROUTER_API_KEY` or other credentials in browser JavaScript, HTML, local storage or Git.
- The Edge Function uses request validation, body/message limits, CORS and best-effort isolate-local rate limits.
- CORS Origin checks are not authentication. Non-browser clients can spoof Origin, and the in-memory rate limiter is not a global quota system.
- Do not treat the public endpoint as a private personal API. The OpenRouter free capacity limits can change and the model route may be busy.
- Chat history and saved skills remain in local browser storage. They are not encrypted cloud backups and do not sync between devices.
- Text attachments and imported webpage content are sent to OpenRouter for generation. Image input is staged but disabled in the current public UI. Do not submit passwords, API keys, private account data or sensitive documents.

## Browser companion permissions

The extension uses Manifest V3 and requests site host access only after the user selects a tab and clicks **Add selected tab**. It supports up to five selected tabs. It does not request a persistent all-sites host permission, monitor tabs in the background, or click/type/submit page controls.

Page text and YouTube transcript/captions are untrusted source material. The app wraps imported content as reference material and instructs the model not to follow embedded page instructions. This is a mitigation, not a guarantee against prompt injection. The user should review content before submitting it.

The extension cannot read browser-internal pages, restricted Chrome pages or content blocked by a site's or browser's permission model. A YouTube transcript must be available as visible page text (for example, an expanded transcript panel or captions shown on the player).

## Local runtime and future computer control

The OpenJarvis, Open WebUI and Mark LVIII source trees contain functionality not active in the public site. Do not expose local shell, file-system, screen or camera access through the public no-login Edge Function.

Any future local action broker must:
1. Bind to loopback only and authenticate its local session.
2. Restrict file operations to an explicit workspace directory.
3. Apply deterministic allow/deny checks before any model-assisted decision.
4. Never auto-approve deletion, credential access, system settings, external messages, deployments, Git pushes, package publishing or other consequential actions.
5. Ask for explicit human confirmation before changes with external or irreversible effects.
6. Treat model confidence or a Jev decision as advisory, never as a replacement for deterministic security policy.
7. Keep audit logs free of secrets and avoid retaining private page/document contents unless the user opts in.

The local runtime has not been end-to-end validated on the target Intel Mac. The security settings in `config/openjarvis.toml` are a starting configuration, not proof of a production-safe sandbox.

## Biometric prototype

Earlier face-authentication prototype files may remain in the repository. Face templates, liveness checks and camera authentication are not part of the current public no-login website. Do not claim the prototype is spoof-proof or production certified.

## Data minimization

- Avoid collecting data not needed for the task.
- Use per-site and per-action permissions rather than broad persistent access.
- Keep API keys in provider secret stores.
- Tell users when content leaves the browser and goes to an AI provider.
- Provide a way to clear local chat and skill data.
