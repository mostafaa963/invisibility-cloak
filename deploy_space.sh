#!/usr/bin/env bash
# Create the Hugging Face Space (Docker) and push this repo to it.
#
#   HF_TOKEN=... ./deploy_space.sh [space-name]
#
# The Space runs the Dockerfile at the repo root: node builds web/, python runs
# uvicorn on 7860. The Space's README.md carries the front matter HF reads, so the
# push goes from a throwaway `space` branch and the repo's own README stays as is.
set -euo pipefail

NAME="${1:-invisibility-cloak}"
: "${HF_TOKEN:?set HF_TOKEN}"

USER="$(curl -s -H "Authorization: Bearer $HF_TOKEN" https://huggingface.co/api/whoami-v2 | python3 -c 'import json,sys; print(json.load(sys.stdin)["name"])')"
echo "user: $USER"

curl -s -X POST -H "Authorization: Bearer $HF_TOKEN" -H "Content-Type: application/json" \
  https://huggingface.co/api/repos/create \
  -d "{\"name\":\"$NAME\",\"type\":\"space\",\"sdk\":\"docker\",\"private\":false}" | head -c 300
echo

BRANCH="space-push-$$"
git branch -f "$BRANCH"
git checkout -q "$BRANCH"
cp README_SPACE.md README.md
git add README.md
git commit -qm "Space README (front matter for Hugging Face)"

ASKPASS="$(mktemp)"
printf '#!/bin/sh\ncase "$1" in *sername*) echo %s;; *) echo %s;; esac\n' "$USER" "$HF_TOKEN" > "$ASKPASS"
chmod +x "$ASKPASS"

GIT_TERMINAL_PROMPT=0 git -c credential.helper= -c core.askpass="$ASKPASS" \
  push -q -f "https://huggingface.co/spaces/$USER/$NAME" "HEAD:main"
rm -f "$ASKPASS"

git checkout -q -
git branch -D "$BRANCH" >/dev/null

echo "space: https://huggingface.co/spaces/$USER/$NAME"
echo "app:   https://$USER-$NAME.hf.space"
