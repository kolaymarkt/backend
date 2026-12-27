# syntax=docker/dockerfile:1

# ---------- Build stage: install the pnpm workspace and compile Medusa ----------
FROM node:26-trixie-slim AS build
# Node 25+ no longer ships corepack — install pnpm directly. npm 11 blocks
# install scripts by default; pnpm's script fetches its native binary.
RUN npm install -g --allow-scripts=pnpm pnpm@12.18.0
WORKDIR /repo

# The whole monorepo is the build context: pnpm needs every workspace
# package.json present to resolve the workspace, even ones we don't run here.
COPY . .

# Full install (dev deps included — medusa build needs swc/vite), then build.
RUN pnpm install --frozen-lockfile

# The admin dashboard (Vite) build exceeds V8's default heap cap on a 2 GB box —
# Node self-limits to ~940 MB and aborts with exit 134 regardless of free RAM or
# swap. Raise the cap; the 4 GB swap file of the server backs it.
RUN NODE_OPTIONS=--max-old-space-size=3072 pnpm --filter @grocery/backend build

# `medusa build` emits a self-contained server here. Install ITS production deps
# with npm — npm ignores the pnpm-workspace.yaml above it, so there's no
# resolution conflict with the monorepo root.
#
# apps/backend/package.json pins the peer versions (@medusajs/ui, react-router-dom) to
# exactly what @medusajs/dashboard requires, so this resolves cleanly.
# Do NOT add --legacy-peer-deps here: it silences ERESOLVE by installing a tree
# npm knows is inconsistent, which produced a runtime that hung during migrations.
WORKDIR /repo/apps/backend/.medusa/server
RUN npm install --omit=dev

# ---------- Runtime stage: ship only the compiled server ----------
FROM node:26-trixie-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/backend/.medusa/server ./

# Run as the normal user "node", not as root. If someone breaks into Medusa, they get few rights.
USER node

EXPOSE 9000
# Starts only Medusa, not the migration. Two containers must never migrate the same database at the
# same time, so the migration is a separate step, run by hand on the server:
#   docker compose run --rm backend npx medusa db:migrate
# The whole guide: docs/handbook/reference/infra/Aws-backend-deployment.md
CMD ["npm", "run", "start"]
