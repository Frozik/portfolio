# syntax=docker/dockerfile:1.7
#
# Communication server — multi-stage build.
#
# Recommended invocation (read-only root, ephemeral /tmp):
#   docker run --read-only --tmpfs /tmp:rw,nosuid,size=64m \
#     -p 4445:4445 -p 4446:4446 \
#     -e GOOGLE_OAUTH_CLIENT_ID=... \
#     -e TURN_SHARED_SECRET=... \
#     communication:local
#
# Notes:
# - HTTP/3 is served by the Go gateway (apps/transport-gateway), so nothing
#   native is left here.
# - Carries the compose file it is deployed with (/deploy), so the deploy of a
#   commit always starts that commit's stack — rollback included.
# - Runs as non-root user `communication` (uid 1001).
# - Builder pulls full deps; runtime stage installs --prod only.
# - Build with: bash apps/communication/scripts/docker-build.sh

# -----------------------------------------------------------------------------
# Stage 1: builder
# -----------------------------------------------------------------------------
FROM node:26-alpine AS builder

ENV PNPM_HOME=/root/.local/share/pnpm \
    PATH=/root/.local/share/pnpm:$PATH \
    CI=true

# Node 25 stopped shipping corepack, so pnpm comes from npm, pinned to the root packageManager.
RUN apk add --no-cache git \
 && npm install --global pnpm@11.25.0

WORKDIR /workspace

# Workspace metadata (lockfile + every workspace's package.json) so that
# pnpm install can resolve the dependency graph deterministically.
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/communication/package.json apps/communication/package.json
COPY libs/utils/package.json libs/utils/package.json
COPY libs/communication-protocol/package.json libs/communication-protocol/package.json
COPY libs/transport/package.json libs/transport/package.json
COPY libs/proto/package.json libs/proto/package.json
COPY libs/typescript-config/package.json libs/typescript-config/package.json
# The root manifest depends on it; `pnpm deploy` resolves the whole workspace.
COPY libs/tooling/package.json libs/tooling/package.json

# --ignore-scripts: the root `prepare` (lefthook install) needs a git checkout, and
# nothing here needs an install script.
RUN pnpm install --frozen-lockfile --ignore-scripts --filter '@frozik/communication...'

# Copy only the workspace sources required to build communication.
COPY libs/utils libs/utils
COPY libs/communication-protocol libs/communication-protocol
COPY libs/transport libs/transport
COPY libs/proto libs/proto
COPY libs/typescript-config libs/typescript-config
COPY apps/communication apps/communication

RUN pnpm --filter @frozik/communication build

# A minimal prod node_modules tree for the runtime stage. Hoisted (flat), because
# the bundle keeps the workspace libs' npm dependencies external and Node must
# find them from dist/. Scripts stay off: the root `prepare` needs git.
RUN pnpm --filter @frozik/communication deploy --legacy --prod --ignore-scripts --config.node-linker=hoisted /out

# -----------------------------------------------------------------------------
# Stage 2: runtime
# -----------------------------------------------------------------------------
FROM node:26-alpine AS runtime

RUN addgroup -g 1001 -S communication \
 && adduser  -u 1001 -S -G communication -h /app -s /sbin/nologin communication

WORKDIR /app

# Bring across the deployed app — already contains dist/, config/ and
# a flat prod-only node_modules.
COPY --from=builder --chown=communication:communication /out/dist        ./dist
COPY --from=builder --chown=communication:communication /out/config      ./config
COPY --from=builder --chown=communication:communication /out/node_modules ./node_modules
COPY --from=builder --chown=communication:communication /out/package.json ./package.json
# Read by the deploy (infra/roles/communication/communication-deploy), never by the app.
COPY apps/communication/deploy/docker-compose.yml /deploy/docker-compose.yml

ENV NODE_ENV=production \
    NODE_CONFIG_DIR=/app/config \
    NODE_CONFIG_ENV=production

USER communication

# 8443/tcp: HTTPS, Socket.IO and the transport's WebSocket fallback (behind HAProxy).
# 4448/tcp: the HTTP/3 gateway's WebSocket listener, reached only on the compose network.
EXPOSE 8443 4448

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "require('https').get({host:'127.0.0.1',port:process.env.PORT||8443,path:'/health/live',rejectUnauthorized:false},r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"

ENTRYPOINT ["node", "dist/main.js"]
