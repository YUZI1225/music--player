# Music Player

A minimal cover-flow music player using NetEase Cloud Music data and QR-code login.

## Requirements

- Node.js 20+
- A running instance of [NeteaseCloudMusicApi](https://github.com/Binaryify/NeteaseCloudMusicApi) (default: `http://127.0.0.1:3001`)

## Run locally

```bash
npm install
# Start NeteaseCloudMusicApi separately on port 3001
npm run server
npm run dev
```

Open the Vite URL printed in the terminal.

If the API service runs elsewhere, set `NETEASE_API_BASE` before starting the server.

## Scope

- Cover-flow presentation based on the supplied reference.
- NetEase Cloud Music QR-code login.
- Song artwork, metadata and playable URLs fetched from the NetEase API.
- No generated artwork or unrelated extra features.

The QR login and playback depend on a reachable, compatible NeteaseCloudMusicApi instance. This repository does not bundle that third-party service.
