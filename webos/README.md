# CineVault TV — LG webOS 5.0 Packaging Guide

This folder contains the LG webOS hosted-app manifest (`appinfo.json`), launcher (`index.html`), and application icons (`icon.png`, `largeIcon.png`) for **LG UN7300PTC (webOS 5.0)**.

## Prerequisites

Install the LG webOS TV CLI (`@webosose/ares-cli`):

```bash
npm install -g @webosose/ares-cli
```

## Build the `.ipk` Package

From inside `cinevalut/`:

```bash
ares-package webos -o dist-webos
```

This generates `dist-webos/com.cinevault.tv_1.0.0_all.ipk`.

## Install on Your LG TV (Developer Mode / Homebrew)

1. Enable **Developer Mode** on your LG UN7300PTC (or use webOS Dev Manager / Homebrew Channel).
2. Add your TV target if using `ares-cli`:
   ```bash
   ares-setup-device
   ```
3. Install and launch:
   ```bash
   ares-install --device tv dist-webos/com.cinevault.tv_1.0.0_all.ipk
   ares-launch --device tv com.cinevault.tv
   ```
4. Or upload `com.cinevault.tv_1.0.0_all.ipk` directly using **webOS Dev Manager** (`Install` button).

## Hosting Note

`webos/index.html` points to `https://cinevalut-ashy.vercel.app/tv`. Deploy the updated CineVault site to Vercel first so `/tv` is live before launching the `.ipk` on your TV.
