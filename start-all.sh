#!/bin/bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
LOG_DIR="$ROOT_DIR/logs"
PID_DIR="$ROOT_DIR/.pids"

mkdir -p "$LOG_DIR"
mkdir -p "$PID_DIR"

wait_for_port() {
  local NAME=$1
  local PORT=$2
  local ATTEMPTS=${3:-90}

  echo "Waiting for $NAME on port $PORT..."
  for ((i = 1; i <= ATTEMPTS; i++)); do
    if (echo > "/dev/tcp/127.0.0.1/$PORT") >/dev/null 2>&1; then
      echo "$NAME is reachable on port $PORT."
      return 0
    fi
    sleep 1
  done

  echo "WARNING: $NAME did not become reachable on port $PORT after ${ATTEMPTS}s."
  echo "Check logs in: $LOG_DIR"
  return 1
}

echo "Starting Docker dependencies..."
cd "$ROOT_DIR"
docker compose up -d

echo "Waiting for Docker services to initialize..."
sleep 10

start_service() {
  SERVICE_NAME=$1
  SERVICE_DIR=$2
  LOG_FILE=$3

  echo "Starting $SERVICE_NAME..."
  cd "$ROOT_DIR/$SERVICE_DIR"
  nohup ./mvnw spring-boot:run > "$LOG_DIR/$LOG_FILE" 2>&1 &
  echo $! > "$PID_DIR/$SERVICE_NAME.pid"
  echo "$SERVICE_NAME started. Log: logs/$LOG_FILE"
}

start_service "account-service" "account-service" "account-service.log"
wait_for_port "account-service" 8081
start_service "item-service" "item-service" "item-service.log"
wait_for_port "item-service" 8082
start_service "order-service" "order-service" "order-service.log"
wait_for_port "order-service" 8083
start_service "payment-service" "payment-service" "payment-service.log"
wait_for_port "payment-service" 8084
start_service "ai-assistant-service" "ai-assistant-service" "ai-assistant-service.log"
wait_for_port "ai-assistant-service" 8085

echo "Starting frontend..."
cd "$ROOT_DIR/frontend"
nohup npm run dev -- --host 0.0.0.0 > "$LOG_DIR/frontend.log" 2>&1 &
echo $! > "$PID_DIR/frontend.pid"
wait_for_port "frontend" 5173
echo "frontend started. Log: logs/frontend.log"

cd "$ROOT_DIR"

echo ""
echo "All services are running or reachable."
echo ""
echo "URLs:"
echo "  account-service:      http://localhost:8081"
echo "  item-service:         http://localhost:8082"
echo "  order-service:        http://localhost:8083"
echo "  payment-service:      http://localhost:8084"
echo "  ai-assistant-service: http://localhost:8085"
echo "  frontend:             http://localhost:5173"
echo ""
echo "Use './stop-all.sh' to stop services if you create the stop script."
