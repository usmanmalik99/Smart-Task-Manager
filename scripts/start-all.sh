#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
LOG_DIR="$ROOT_DIR/logs"
PID_DIR="$ROOT_DIR/pids"
mkdir -p "$LOG_DIR" "$PID_DIR"

SERVICES=("discovery-server:8761:25:/actuator/health" "user-service:8081:25:/actuator/health" "notification-service:8083:25:/actuator/health" "task-service:8082:25:/actuator/health" "frontend-service:3000:25:/actuator/health" "api-gateway:8080:30:/actuator/health")

kill_port_if_busy() {
  local port="$1"
  local pids
  pids=$(lsof -ti tcp:"$port" || true)
  if [ -n "$pids" ]; then
    echo "Port $port is busy. Stopping process(es): $pids"
    kill -9 $pids || true
    sleep 1
  fi
}

echo "Stopping any old project processes..."
"$ROOT_DIR/scripts/stop-all.sh" >/dev/null 2>&1 || true

for spec in "${SERVICES[@]}"; do
  IFS=':' read -r _service port _wait _health <<< "$spec"
  kill_port_if_busy "$port"
done

start_service() {
  local service="$1"
  local port="$2"
  local wait_seconds="$3"
  local health_path="$4"

  echo "Starting $service on port $port..."
  cd "$ROOT_DIR/$service"
  chmod +x mvnw
  nohup ./mvnw spring-boot:run > "$LOG_DIR/$service.log" 2>&1 &
  local pid=$!
  echo "$pid" > "$PID_DIR/$service.pid"
  cd "$ROOT_DIR"

  local deadline=$((SECONDS + wait_seconds))
  while [ $SECONDS -lt $deadline ]; do
    if ! kill -0 "$pid" 2>/dev/null; then
      echo "$service failed to stay up. Last log lines:"
      tail -n 80 "$LOG_DIR/$service.log" || true
      exit 1
    fi

    if curl -fsS "http://localhost:$port$health_path" >/dev/null 2>&1; then
      echo "$service is healthy."
      return 0
    fi
    sleep 1
  done

  echo "$service did not become healthy in time. Last log lines:"
  tail -n 80 "$LOG_DIR/$service.log" || true
  exit 1
}

for spec in "${SERVICES[@]}"; do
  IFS=':' read -r service port wait_seconds health_path <<< "$spec"
  start_service "$service" "$port" "$wait_seconds" "$health_path"
done

echo
echo "All services started successfully."
echo "Open the app here: http://localhost:8080/login"
echo "Direct frontend (debug only): http://localhost:3000"
echo "Eureka: http://localhost:8761"
