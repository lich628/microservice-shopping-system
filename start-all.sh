#!/bin/bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
LOG_DIR="$ROOT_DIR/logs"
PID_DIR="$ROOT_DIR/.pids"

mkdir -p "$LOG_DIR"
mkdir -p "$PID_DIR"

if [ -f "$ROOT_DIR/.env" ]; then
  echo "Loading local environment from .env..."
  set -a
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env"
  set +a
fi

if [ -z "${GEMINI_API_KEY:-}" ]; then
  echo "ERROR: GEMINI_API_KEY is not set."
  echo "Create a local .env file from .env.example before running start-all.sh."
  echo "Example: cp .env.example .env"
  exit 1
fi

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

retry_command() {
  local NAME=$1
  local ATTEMPTS=${2:-60}
  shift 2

  echo "Preparing $NAME..."
  for ((i = 1; i <= ATTEMPTS; i++)); do
    if "$@" >/dev/null 2>&1; then
      echo "$NAME is ready."
      return 0
    fi
    sleep 2
  done

  echo "ERROR: $NAME was not ready after $((ATTEMPTS * 2))s."
  echo "Check Docker status and logs before starting application services."
  return 1
}

ensure_mysql_databases() {
  retry_command "MySQL databases" 60 \
    docker exec chuwa-mysql mysql -uroot -proot -e "CREATE DATABASE IF NOT EXISTS account_db; CREATE DATABASE IF NOT EXISTS payment_db; GRANT ALL PRIVILEGES ON account_db.* TO 'chuwa'@'%'; GRANT ALL PRIVILEGES ON payment_db.* TO 'chuwa'@'%'; FLUSH PRIVILEGES;"
}

ensure_cassandra_keyspace() {
  retry_command "Cassandra keyspace" 90 \
    docker exec chuwa-cassandra cqlsh -e "CREATE KEYSPACE IF NOT EXISTS order_keyspace WITH replication = {'class': 'SimpleStrategy', 'replication_factor': 1};"
}

ensure_kafka_topics() {
  retry_command "Kafka order-events topic" 60 \
    docker exec chuwa-kafka kafka-topics --bootstrap-server localhost:9092 --create --if-not-exists --topic order-events --partitions 1 --replication-factor 1
  retry_command "Kafka payment-events topic" 60 \
    docker exec chuwa-kafka kafka-topics --bootstrap-server localhost:9092 --create --if-not-exists --topic payment-events --partitions 1 --replication-factor 1
}

echo "Starting Docker dependencies..."
cd "$ROOT_DIR"
docker compose up -d

wait_for_port "mysql" 3307
wait_for_port "mongodb" 27018
wait_for_port "cassandra" 9042
wait_for_port "kafka" 9092

ensure_mysql_databases
ensure_cassandra_keyspace
ensure_kafka_topics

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

echo "Seeding demo catalog items..."
if ! "$ROOT_DIR/scripts/seed-demo-items.sh"; then
  echo "WARNING: demo catalog seed failed. You can retry with: ./scripts/seed-demo-items.sh"
fi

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
echo "Use './stop-all.sh' to stop services."
