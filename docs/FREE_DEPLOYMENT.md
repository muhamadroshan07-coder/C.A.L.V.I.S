# C.A.L.V.I.S. free deployment

## Website

GitHub Pages:
https://muhamadroshan07-coder.github.io/C.A.L.V.I.S/

## AI endpoint

Supabase Edge Function in the separate THURSDAY project:
https://uvggaaxpqispqfcwukmr.supabase.co/functions/v1/calvis-ai

The function uses the existing OPENROUTER_API_KEY secret and the openrouter/free route. It does not use FORECASTRA's Supabase project.

## No-login model

The function has verify_jwt=false because this is a public no-login website. It restricts browser CORS origins and validates requests, but an Origin header is not authentication and can be spoofed by non-browser clients. Per-isolate rate limiting is best-effort; OpenRouter also applies its free capacity limits.

Messages are sent to OpenRouter for inference. No chat database is used; browser local storage keeps history on one device.

## Redeployment

Pages changes deploy from this repository when github-pages-site or the Pages workflow changes.

For Edge Function changes, push the updated source to C.A.L.V.I.S. and then run the Deploy THURSDAY AI gateway workflow in the THURSDAY repository. That workflow checks out the C.A.L.V.I.S. repository and deploys only the calvis-ai Edge Function in addition to its existing THURSDAY functions.
