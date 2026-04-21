#!/bin/bash
set +e

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
PID_DIR="$ROOT_DIR/pids"

stop_pid() {
  local pid="$1"
  if kill -0 "$pid" 2>/dev/null; then
    kill "$pid" 2>/dev/null
    sleep 1
    kill -9 "$pid" 2>/dev/null || true
  fi
}

if [ -d "$PID_DIR" ]; then
  for pidfile in "$PID_DIR"/*.pid; do
    [ -e "$pidfile" ] || continue
    pid=$(cat "$pidfile" 2>/dev/null)
    [ -n "$pid" ] && stop_pid "$pid"
    rm -f "$pidfile"
  done
fi

for port in 8761 8081 8082 8083 3000 8080; do
  pids=$(lsof -ti tcp:"$port" || true)
  [ -n "$pids" ] && kill -9 $pids 2>/dev/null || true
done

echo "All matching service processes stopped."
