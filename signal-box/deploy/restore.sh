#!/usr/bin/env bash
# Restore a Signal Box dump made by backup.sh, replacing current contents:
#   signal-box/deploy/restore.sh <file.dump>
# Set COMPOSE_PROJECT_NAME if the stack runs under another project name.
# Stop the Node service first so no writes race the restore.
set -euo pipefail
file=${1:?usage: restore.sh <file.dump>}
here=$(cd "$(dirname "$0")" && pwd)
docker compose -f "$here/compose.yaml" exec -T postgres \
  pg_restore -U signalbox -d signalbox --clean --if-exists --no-owner --single-transaction < "$file"
echo "restored $file"
