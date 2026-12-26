#!/bin/sh
set -eu
pnpm --filter api-ts build
CLOUDFLARE_PREVIEW_BUILD=true VITE_RENDER_ORIGIN=https://laxiriir-dev.onrender.com pnpm --dir apps/web exec vite build --mode sandbox
RENDER_EXTERNAL_URL=https://laxiriir-dev.onrender.com \
SANDBOX_SECRET="$(node -p 'crypto.randomUUID()')" \
SANDBOX_DATABASE_URL=postgresql://laxiriir_dev@invalid.neon.tech/laxiriir_dev \
node apps/api-ts/sandbox.mjs --check
