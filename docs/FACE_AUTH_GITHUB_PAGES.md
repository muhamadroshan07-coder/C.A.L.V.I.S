# GitHub Pages and C.A.L.V.I.S.

GitHub Pages publishes only the static landing page in `github-pages-site/`. The live application is the public Render gateway. The gateway serves the face enrollment/login portal at the same origin as the C.A.L.V.I.S. chat application and proxies all authenticated HTTP and WebSocket traffic to private Open WebUI.

Follow [`DEPLOYMENT_GATEWAY.md`](DEPLOYMENT_GATEWAY.md) for the full deployment process. Do not deploy `face-auth-website/` as a standalone GitHub Pages login page: the production login needs the gateway's same-origin HttpOnly cookie and protected reverse proxy.
