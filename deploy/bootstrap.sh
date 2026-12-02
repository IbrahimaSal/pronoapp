#!/bin/bash
# Prepares an Amazon Linux 2023 instance for the MatchFlair stack: swap, Docker, Compose plugin, working directory.
# Idempotent: running it again changes nothing once everything is in place.
# Usage: sudo bash bootstrap.sh (also used as the EC2 user-data of a fresh instance, where it runs as root).
set -euo pipefail

# Compose is not in the Amazon Linux 2023 repositories: pinned release, checked against its published sha256.
COMPOSE_VERSION="v5.8.1"
COMPOSE_SHA256="cf2713394ca63900da5d00e0be12045634cea93a504e1ab2f2ae24eed7f2d359"
SWAP_FILE=/swapfile
SWAP_SIZE_MB=2048
APP_DIR=/opt/matchflair
APP_USER=ec2-user

exec > >(tee -a /var/log/matchflair-bootstrap.log) 2>&1
echo "=== bootstrap start: $(date) ==="

# --- Swap (the t3.micro has 1 GB of RAM) ---
if ! swapon --show=NAME --noheadings | grep -qx "$SWAP_FILE"; then
  if [ ! -f "$SWAP_FILE" ]; then
    dd if=/dev/zero of="$SWAP_FILE" bs=1M count="$SWAP_SIZE_MB" status=none
    chmod 600 "$SWAP_FILE"
    mkswap "$SWAP_FILE" > /dev/null
  fi
  swapon "$SWAP_FILE"
fi
grep -q "^$SWAP_FILE " /etc/fstab || echo "$SWAP_FILE none swap sw 0 0" >> /etc/fstab

# --- Docker ---
if ! command -v docker > /dev/null; then
  dnf install -y docker
fi
systemctl enable --now docker
usermod -aG docker "$APP_USER"

# --- Compose plugin ---
if ! docker compose version 2> /dev/null | grep -q "$COMPOSE_VERSION"; then
  PLUGIN_DIR=/usr/local/lib/docker/cli-plugins
  TMP_FILE=$(mktemp)
  curl -fsSL "https://github.com/docker/compose/releases/download/${COMPOSE_VERSION}/docker-compose-linux-x86_64" -o "$TMP_FILE"
  echo "$COMPOSE_SHA256  $TMP_FILE" | sha256sum -c -
  mkdir -p "$PLUGIN_DIR"
  install -m 0755 "$TMP_FILE" "$PLUGIN_DIR/docker-compose"
  rm -f "$TMP_FILE"
fi

# --- Working directory ---
install -d -o "$APP_USER" -g "$APP_USER" "$APP_DIR"

echo "=== bootstrap done: $(date) ==="
free -m
docker compose version
