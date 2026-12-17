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

## iOS app build

The iOS project is generated on the GitHub macOS runner with Capacitor 8. Generated Xcode files are not committed to this repository.

Before running the iOS workflow, add these repository Actions secrets:

- `IOS_P12_BASE64`: Base64-encoded contents of the signing `.p12` file.
- `IOS_P12_PASSWORD`: Password for that `.p12`.
- `IOS_MOBILEPROVISION_BASE64`: Base64-encoded contents of the matching `.mobileprovision` file.
- `VITE_API_BASE_URL`: Public HTTPS base URL of the deployed Express API, without a trailing slash.

Do not commit certificates, provisioning profiles, passwords, or NetEase Cookies. The workflow reads the profile to determine the app bundle identifier, Apple Team ID, signing identity, and export method.

After adding the secrets, open **Actions → Build Music Player → Run workflow**. The signed IPA is uploaded as the `music-player-ipa` artifact.

## Backend hosting requirement

The Express service in `server/index.js` must be deployed separately to a public HTTPS Node.js host. An iOS app cannot reach the Vite development proxy or a server running on the GitHub build machine. Set `VITE_API_BASE_URL` to that service's HTTPS URL. The backend keeps each NetEase Cookie server-side and returns only an opaque session token to the app. In-memory sessions are cleared when the backend restarts.
