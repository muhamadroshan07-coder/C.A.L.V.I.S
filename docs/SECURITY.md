# Security defaults

- Localhost binding only: OpenJarvis `127.0.0.1:8000`, Open WebUI backend `127.0.0.1:8080`, Vite `127.0.0.1:5173`.
- OpenJarvis personal security profile, input/output scanning, rate limiting and tool confirmation are enabled by its config defaults; this build explicitly selects the `personal` profile and limits file tools to `~/CALVIS_WORKSPACE`.
- The Mark LVIII source is isolated and not run by the launcher.
- Keep `.env` private. The local API key setting is for a localhost inference service only; do not reuse a personal cloud API key in a shared environment.
- Do not expose these ports to the LAN or internet as-is.
- Review each tool permission before allowing shell, filesystem mutation, browser, app, email, or device-control operations.
