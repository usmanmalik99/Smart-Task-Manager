#!/bin/bash
set -e
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SERVICES=(discovery-server api-gateway user-service task-service notification-service frontend-service)
for service in "${SERVICES[@]}"; do
  echo "
=== Building $service ==="
  cd "$ROOT_DIR/$service"
  chmod +x mvnw
  ./mvnw clean install -DskipTests
  cd "$ROOT_DIR"
done

echo "
All services built successfully."
