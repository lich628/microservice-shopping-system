#!/bin/bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
PID_DIR="$ROOT_DIR/.pids"

echo "Stopping Spring Boot, Vite, and related local processes..."

if [ -d "$PID_DIR" ]; then
  for PID_FILE in "$PID_DIR"/*.pid; do
    [ -e "$PID_FILE" ] || continue
    PID="$(cat "$PID_FILE")"
    if kill -0 "$PID" >/dev/null 2>&1; then
      kill "$PID" || true
    fi
    rm -f "$PID_FILE"
  done
fi

pkill -f "spring-boot:run" || true
pkill -f "vite" || true

echo "Stopping Docker dependencies..."
docker compose down

echo "All services stopped."
