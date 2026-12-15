#!/usr/bin/env bash
# Create (or update) the Render web service from this repo and trigger a deploy.
#   RENDER_API_KEY=... ./deploy_render.sh
# The service builds the repo's Dockerfile; the front end is built inside that image.
set -euo pipefail

: "${RENDER_API_KEY:?set RENDER_API_KEY}"
API="https://api.render.com/v1"
OWNER="$(curl -s -H "Authorization: Bearer $RENDER_API_KEY" "$API/owners?limit=1" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d[0]["owner"]["id"])')"
echo "owner: $OWNER"

BODY=$(cat <<JSON
{
  "type": "web_service",
  "name": "invisibility-cloak",
  "ownerId": "$OWNER",
  "repo": "https://github.com/mostafaa963/invisibility-cloak",
  "branch": "main",
  "autoDeploy": "yes",
  "serviceDetails": {
    "env": "docker",
    "plan": "free",
    "region": "frankfurt",
    "healthCheckPath": "/api/health",
    "envSpecificDetails": { "dockerfilePath": "./Dockerfile" }
  }
}
JSON
)

curl -s -X POST -H "Authorization: Bearer $RENDER_API_KEY" -H "Content-Type: application/json" \
  "$API/services" -d "$BODY" | python3 -c 'import json,sys; d=json.load(sys.stdin); s=d.get("service",d); print("service id:", s.get("id")); print("url:", s.get("serviceDetails",{}).get("url") or s.get("url"))'
