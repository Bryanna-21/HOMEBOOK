# Homebook search service

This service is a small Node.js 22 HTTP gateway for the mobile and desktop clients. It does not crawl Bilibili, discover hidden endpoints, extract protected media URLs, or download provider content.

## Run locally

```sh
cp server/.env.example server/.env
npm run server
```

The server reads environment variables from the process environment. Load `server/.env` with your deployment platform's secret manager or shell environment; do not commit real values.

- `GET /health` reports service health and whether the provider endpoint is configured.
- `GET /v1/media/search?source=bilibili&q=<title>` returns the client contract documented in `docs/IN-APP-SEARCH-CONTRACT.md`.

## Authorized provider connection

Configure both:

- `HOMEBOOK_BILIBILI_AUTHORIZED_ENDPOINT`: HTTPS endpoint supplied or explicitly approved for your Bilibili integration. It must accept `q` and `source=bilibili` query parameters and return the normalized `results` and `related` arrays from the client contract.
- `HOMEBOOK_BILIBILI_AUTHORIZED_TOKEN`: server-side bearer token. Never expose this value in an Expo `EXPO_PUBLIC_*` variable or commit it to Git.

The gateway validates the configured endpoint, refuses redirects, uses a 12-second timeout, limits output size, validates all media links as HTTPS, and applies basic per-IP rate limiting. Configure `HOMEBOOK_ALLOWED_ORIGINS` as a comma-separated allowlist of exact application origins. Requests without an Origin header are accepted for native clients; deployment-level rate limiting and abuse protection are still recommended.

**Important:** these environment variables do not grant Bilibili permission. Do not populate them with an unofficial scraper, undocumented endpoint, or service that bypasses provider restrictions. Until an authorized endpoint and token are provided, searches correctly return HTTP 503.

## Deploy with Docker

The repository includes a minimal Node.js 22 Alpine image. It runs as the unprivileged `node` user, contains only the server code, exposes port `8787`, and has a `/health` container health check.

```sh
docker build -t homebook-search-service .
docker run --rm -p 8787:8787 \
  -e PORT=8787 \
  -e HOMEBOOK_ALLOWED_ORIGINS=https://your-homebook-domain.example \
  -e HOMEBOOK_BILIBILI_AUTHORIZED_ENDPOINT=https://authorized.example/search \
  -e HOMEBOOK_BILIBILI_AUTHORIZED_TOKEN=replace-me \
  homebook-search-service
```

Supply real secrets through your host's secret manager, not shell history or committed files. The example endpoint and token above are placeholders, not a Bilibili integration. The Docker image can be deployed to any platform that runs OCI containers and provides a public HTTPS ingress. Configure the app's `EXPO_PUBLIC_HOMEBOOK_API_URL` to that public service base URL. Mobile clients cannot reach a backend running only on a developer's laptop; use a deployed HTTPS endpoint for Expo Go on physical devices.

Do not publish the service with an empty or unofficial provider integration and describe it as live. Until an authorized endpoint and token are configured, searches correctly return HTTP 503.

## Tests

```sh
npm run test:server
```
