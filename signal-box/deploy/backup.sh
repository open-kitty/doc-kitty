#!/usr/bin/env bash
# Back up the Signal Box database (pg_dump custom format) into an
# operator-chosen directory: signal-box/deploy/backup.sh <dir>
# Set COMPOSE_PROJECT_NAME if the stack was started under another project name.
set -euo pipefail
dir=${1:?usage: backup.sh <directory>}
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$dir"
out="$dir/signalbox-$(date -u +%Y%m%dT%H%M%SZ).dump"
# Write to a temporary name first so a failed dump never leaves a file that
# looks like a usable backup.
trap 'rm -f "$out.partial"' EXIT
docker compose -f "$here/compose.yaml" exec -T postgres pg_dump -U signalbox -d signalbox -Fc > "$out.partial"
mv "$out.partial" "$out"
echo "wrote $out"
