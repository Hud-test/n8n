#!/bin/sh
set -e

# Fly.io mounts a volume with root as the owner. Give it to the `node` user first.
if [ "$(id -u)" = 0 ]; then
  chown node:node "$N8N_USER_FOLDER"
  export HOME=/home/node
  exec setpriv --reuid=node --regid=node --init-groups n8n "$@"
fi

exec n8n "$@"
