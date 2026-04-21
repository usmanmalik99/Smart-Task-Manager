#!/bin/bash
set -e
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SERVICES=(discovery-server user-service notification-service task-service frontend-service api-gateway)
for service in "${SERVICES[@]}"; do
  osascript <<OSA
  tell application "Terminal"
    do script "cd $ROOT_DIR/$service && chmod +x mvnw && ./mvnw spring-boot:run"
  end tell
OSA
  sleep 2
done
