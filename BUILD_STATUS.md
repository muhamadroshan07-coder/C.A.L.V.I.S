# Build and validation status

**Package stage:** integration starter / alpha.

Validated in the build environment:
- Python syntax parsing for the C.A.L.V.I.S. model-discovery helper and patched Python integration files.
- TOML configuration parsing.
- Shell syntax for setup, start, health-check and Finder launcher scripts.
- Presence of the three upstream source trees and their retained licence/notice files.
- Branding values and the rebranded app manifest.

Not validated here:
- Installing dependencies from package registries.
- Running the three services together.
- Vite production build.
- Runtime compatibility with the user's local FreeLLMAPI endpoint/model.
- End-to-end chart generation, voice, or computer control.

See `docs/FEATURE_MATRIX.md` for capability-by-capability status.
