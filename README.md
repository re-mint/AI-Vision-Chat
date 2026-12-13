# AI Vision Chat

<p align="center">
  <img src="assets/app-icon.png" alt="AI Vision Chat app icon" width="160">
</p>

AI Vision Chat is a desktop app for asking questions about text and screenshots. Capture a screen, preview it, then send it with your prompt to a configured OpenAI-compatible chat completions API. Assistant replies support GitHub-flavored Markdown.

![AI Vision Chat screenshot](assets/app-screenshot.png)

## Features

- Capture and preview a screenshot before sending it.
- Send text and image input to a vision-capable model.
- Render assistant replies with headings, lists, code, links, and GitHub-flavored Markdown tables.
- Configure the API base URL and model name in the app.
- Build Windows and macOS desktop packages with platform-specific app icons.

## Requirements

- Node.js 22 or newer (Node.js 22 LTS is recommended).
- Yarn Classic 1.22.22.
- An OpenAI-compatible API endpoint. Screenshot questions require a vision-capable model.

Electron is currently pinned to `46.0.0-beta.3` to match the runtime used during development. This is a pre-release Electron version.

## Run locally

Install dependencies and start the Vite development server and Electron app:

```sh
yarn install --frozen-lockfile
yarn start
```

Open the settings with the gear button and enter:

- **API Base URL** — for example, `http://localhost:1234/v1` for LM Studio.
- **Model Name** — the exact model identifier provided by your API server.

The app sends requests to `<API Base URL>/chat/completions` from Electron's main process, so browser CORS settings are not required. It sends the current prompt and any attached screenshot; it does not send earlier chat messages as conversation history. Messages and settings are kept in memory and are not saved after the app closes.

If LM Studio runs on the same Mac, use `http://127.0.0.1:1234/v1`. If it runs on another computer, use that computer's LAN address instead of `localhost`, and enable network access in LM Studio. An `ENETUNREACH` error means macOS has no route to the configured host; it is not a CORS error.

## Screenshots and privacy

The screenshot is captured locally when you press the camera button. It is previewed in the composer and is sent only when you submit the prompt. The request goes to the API endpoint configured in the app; the app does not provide its own hosted AI service.

On macOS, allow **Screen Recording** for AI Vision Chat in **System Settings → Privacy & Security** when prompted, or before taking a screenshot.

## Build

Build the frontend assets:

```sh
yarn build
```

### Windows

On Windows, build the app and create the default Windows installer:

```sh
yarn build
yarn electron-builder --win --x64
```

### macOS

Run the macOS build on macOS (macOS packages cannot be built on Windows). This creates DMG and ZIP packages for Intel (`x64`) and Apple Silicon (`arm64`) Macs:

```sh
yarn install --frozen-lockfile
yarn dist:mac
```

Build outputs are written to `release/`. Alternatively, run the **macOS package** workflow manually from GitHub Actions or push a `v*` tag, then download the `macOS-installers` workflow artifact.

For distribution without Gatekeeper warnings, configure the workflow with an Apple Developer ID Application certificate and notarization credentials:

- `MAC_CSC_LINK` — base64-encoded `.p12` certificate.
- `MAC_CSC_KEY_PASSWORD` — certificate password.
- `APPLE_ID` — Apple ID email.
- `APPLE_APP_SPECIFIC_PASSWORD` — app-specific password.
- `APPLE_TEAM_ID` — Apple Developer team ID.

Without signing and notarization credentials, macOS may block the app until the user explicitly allows it.

## App icons

The transparent artwork shown above is used for both platforms:

- macOS: [`build/icon.icns`](build/icon.icns)
- Windows: [`build/icon.ico`](build/icon.ico)
