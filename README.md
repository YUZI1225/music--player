# Music Player

A cover-flow music player using NetEase Cloud Music data and QR-code login.

## Requirements

- Node.js 20+

## Run locally

```bash
npm install
npm run server
```

In another terminal, run:

```bash
npm run dev
```

Open the Vite URL printed in the terminal. The Express backend includes the NetEase request implementation; no separately hosted or locally installed NetEase API service is required.

## Login and privacy

- Scan the QR code with the NetEase Cloud Music app.
- The backend receives and keeps the login Cookie in server memory.
- The Cookie is not returned to the browser or committed to the repository.
- Restarting the backend clears the in-memory login; scan again to sign in.

## Scope

- Cover-flow presentation based on the supplied reference.
- NetEase Cloud Music QR-code login.
- Song artwork, metadata and playable URLs fetched through the bundled Node.js client.
- No generated artwork or unrelated extra features.

Availability of individual tracks depends on NetEase service, account permissions, region and copyright restrictions.
