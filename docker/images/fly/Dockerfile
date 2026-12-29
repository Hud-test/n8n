# syntax=docker/dockerfile:1

# Builds n8n from this checkout for Fly.io. `fly.toml` in the repository root points here.
# The release images in docker/images/n8n need a bundle that CI builds on the host.
# Fly.io builds from a clean checkout, so this file builds the bundle in a stage.

ARG NODE_VERSION=26
FROM node:${NODE_VERSION}-bookworm AS build

ARG PNPM_VERSION=12.29.0
RUN npm install -g pnpm@${PNPM_VERSION}

WORKDIR /src
COPY . .

# CI=true skips the git hooks and leaves the end-to-end test routes out of the bundle.
ENV CI=true DOCKER_BUILD=true DOCKER_BUILD_TARGET=n8n TURBO_TELEMETRY_DISABLED=1
RUN pnpm install --frozen-lockfile
RUN N8N_BUILD_DEPS_INSTALLED=true node scripts/build-n8n.mjs

# The bundle has no isolated-vm binary, and n8n does not start without one.
# Compile outside the bundle, so that no build files stay in it.
RUN cp -rL compiled/node_modules/.pnpm/isolated-vm@*/node_modules/isolated-vm /tmp/isolated-vm \
    && cd /tmp/isolated-vm \
    && node /usr/local/lib/node_modules/npm/node_modules/node-gyp/bin/node-gyp.js \
        rebuild --release --nodedir=/usr/local \
    && cd /src/compiled/node_modules/.pnpm/isolated-vm@*/node_modules/isolated-vm \
    && mkdir -p build/Release \
    && cp /tmp/isolated-vm/build/Release/isolated_vm.node build/Release/

FROM node:${NODE_VERSION}-bookworm-slim

RUN apt-get update \
    && apt-get install --no-install-recommends -y ca-certificates git openssl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /src/compiled /usr/local/lib/node_modules/n8n
COPY docker/images/fly/entrypoint.sh /entrypoint.sh
RUN ln -s /usr/local/lib/node_modules/n8n/bin/n8n /usr/local/bin/n8n \
    && chmod 755 /entrypoint.sh \
    && mkdir -p /data \
    && chown node:node /data

ENV NODE_ENV=production N8N_USER_FOLDER=/data
WORKDIR /home/node
EXPOSE 5678/tcp
ENTRYPOINT ["/entrypoint.sh"]
