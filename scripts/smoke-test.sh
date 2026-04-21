#!/bin/bash
set -euo pipefail
ROOT_GATEWAY="http://localhost:8080"

echo "Checking gateway health..."
curl -fsS "$ROOT_GATEWAY/actuator/health" >/dev/null

echo "Signing up demo user..."
SIGNUP=$(curl -fsS -X POST "$ROOT_GATEWAY/api/auth/signup" \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Demo User","email":"demo@example.com","password":"Demo@123","confirmPassword":"Demo@123","role":"USER"}')
echo "$SIGNUP"

CODE=$(python3 - <<'PYCODE' "$SIGNUP"
import json, sys
print(json.loads(sys.argv[1]).get("demoCode", ""))
PYCODE
)
[ -n "$CODE" ] || { echo "Failed to get verification code"; exit 1; }

echo "Verifying email..."
curl -fsS -X POST "$ROOT_GATEWAY/api/auth/verify-email" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"demo@example.com\",\"code\":\"$CODE\"}"
echo

echo "Logging in..."
LOGIN=$(curl -fsS -X POST "$ROOT_GATEWAY/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"Demo@123"}')
echo "$LOGIN"

ACCESS=$(python3 - <<'PYCODE' "$LOGIN"
import json, sys
print(json.loads(sys.argv[1]).get("accessToken", ""))
PYCODE
)
[ -n "$ACCESS" ] || { echo "Failed to get access token"; exit 1; }

echo "Creating a task..."
curl -fsS -X POST "$ROOT_GATEWAY/api/tasks" \
  -H "Authorization: Bearer $ACCESS" \
  -H "Content-Type: application/json" \
  -d '{"title":"Smoke test task","description":"Created from smoke-test.sh","priority":"HIGH"}'
echo

echo "Fetching notifications..."
curl -fsS -H "Authorization: Bearer $ACCESS" "$ROOT_GATEWAY/api/notifications"
echo

echo "Smoke test completed."
