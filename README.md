# coder-ntfy-webhook

Lightweight Bun server that receives Coder webhooks and forwards them to ntfy. Returns the ntfy response payload and status to the caller on success for easier debugging.

## Environment
- `NTFY_URL` (default `https://ntfy.sh`)
- `NTFY_TOPIC` (default `coder-alerts`)
- `NTFY_USERNAME` / `NTFY_PASSWORD` (optional Basic Auth)
- `PORT` (default `3000`)

## Run locally
```bash
bun install
bun run src/index.ts
```

## Docker
```bash
docker build -t coder-ntfy-webhook .
docker run --rm -p 3000:3000 \
  -e NTFY_URL=https://ntfy.sh \
  -e NTFY_TOPIC=coder-alerts \
  coder-ntfy-webhook
```

## Docker Compose
```yaml
version: "3.9"
services:
  coder-ntfy-webhook:
    image: ghcr.io/shekohex/coder-ntfy-webhook:latest
    ports:
      - "3000:3000"
    environment:
      NTFY_URL: https://ntfy.sh
      NTFY_TOPIC: coder-alerts
      # NTFY_USERNAME: ""
      # NTFY_PASSWORD: ""
```

## Webhook
- Endpoint: `POST /`
- Body: Coder webhook JSON (per Coder docs)
- Response: Proxies ntfy status/body when forwarding succeeds; returns 502 with ntfy error text on failure.

## References
- Coder webhook docs: https://coder.com/docs/latest/admin/monitoring/notifications#webhook
- ntfy publish docs: https://docs.ntfy.sh/publish/

## License
MIT
