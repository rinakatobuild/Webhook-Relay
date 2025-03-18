# Webhook Relay

Lightweight personal tool to receive webhooks locally and forward them to multiple targets with simple filtering and transformation rules. Designed for solo hacking sessions where you want to inspect payloads, replay them, and fan-out to dev services without exposing your machine directly.

## Features
- Local HTTP server to accept incoming webhooks
- Fan-out to one or more destinations
- Optional header/body filters and small JS transforms
- Simple replay queue from saved payload files
- CLI-first; no external DB

## Status
Early WIP. Expect breaking changes.

## Usage (sketch)
```bash
webhook-relay serve --port 8787 --dest http://localhost:3000/hook --dest http://localhost:4000/ingest \
  --match-header "X-Event=push" --transform transforms/sample.js

webhook-relay replay ./saved/2025-03-09/*.json --dest http://localhost:3000/hook
```

## Config notes
- `--quiet` suppresses JSON body in responses.
- Files are written under `saved/` with timestamped filenames.

## Why
I got tired of juggling ngrok tabs and ad-hoc scripts. This condenses my usual workflow into one small CLI.
