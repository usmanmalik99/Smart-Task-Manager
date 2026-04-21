#!/bin/bash
set +e
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
echo "Port usage:"
for port in 8761 8081 8082 8083 3000 8080; do
  echo "--- $port ---"
  lsof -i tcp:"$port" || true
done

echo
echo "Health checks:"
for url in \
  http://localhost:8761/actuator/health \
  http://localhost:8081/actuator/health \
  http://localhost:8082/actuator/health \
  http://localhost:8083/actuator/health \
  http://localhost:3000/actuator/health \
  http://localhost:8080/actuator/health
do
  echo "$url"
  curl -i "$url" 2>/dev/null | head -n 5 || true
  echo
done
