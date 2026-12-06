#!/usr/bin/env bash
# Run on the Oracle server (Ubuntu/Debian): bash setup.sh
set -euo pipefail
command -v docker >/dev/null || { curl -fsSL https://get.docker.com | sudo sh; sudo usermod -aG docker "$USER"; }
# 2 GB swap so the 1 GB free machines do not run out of memory
if ! swapon --show | grep -q swapfile; then
  sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi
mkdir -p ~/hideout && cd ~/hideout
BASE=https://raw.githubusercontent.com/arijal1/hidden-nepal/main/deploy/oracle
curl -fsSL $BASE/docker-compose.yml -o docker-compose.yml
[ -f .env ] || curl -fsSL $BASE/.env.example -o .env
echo "Now edit ~/hideout/.env (nano .env), then run: cd ~/hideout && sudo docker compose up -d"
