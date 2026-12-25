#!/bin/bash
# Takes every picture of the app on the site again, and the app's own cards to compare the live ones with.
#   scripts/pictures/retake.sh ~/gregory [ref] [only this picture]
# It works on a copy in a temporary folder and never touches the app's own folder. Needs uv, node and about three minutes.
set -euo pipefail
app=${1:?where the app repository is}; ref=${2:-origin/main}; only=${3:-}
here=$(cd "$(dirname "$0")" && pwd); port=${PORT:-8047}; copy=$(mktemp -d)
server=""; trap '[ -n "$server" ] && kill "$server" 2>/dev/null; rm -rf "$copy"' EXIT
if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null; then echo "port $port is taken: PORT=8048 $0 ..."; exit 1; fi

git -C "$app" archive "$ref" | tar -x -C "$copy"
cd "$copy"
echo "building $(git -C "$app" log -1 --format='%h, %cd' "$ref")"
uv sync --quiet
(cd ui && npm ci --no-audit --no-fund --silent && npm run build >/dev/null)

# a throwaway database, no AI model, and toy app ids so that every sign-in shows. Nothing is ever connected
mkdir -p .data/pictures
export GREGORY_DB_URL=sqlite:///./.data/pictures/gregory.db STORAGE_DIR=./.data/pictures/storage API_KEYS=dev-key LLM_PROVIDER=null LLM_STARTUP_PROBE=false
for one in QUICKBOOKS XERO SHOPIFY SQUARE STRIPE_CONNECT; do export "${one}_CLIENT_ID=toy" "${one}_CLIENT_SECRET=toy"; done
ids=$(uv run python "$here/seed.py" 2>/dev/null | tail -1)
.venv/bin/python -m uvicorn gregory.api.app:app --host 127.0.0.1 --port "$port" --log-level error >/dev/null 2>&1 & server=$!
for _ in $(seq 40); do curl -sf "http://127.0.0.1:$port/healthz" >/dev/null && break; sleep 1; done

uv run --with playwright==1.56.0 --with pillow python "$here/shoot.py" --base "http://127.0.0.1:$port" --ids "$ids" ${only:+--only "$only"}

# the Excel panel, from the app's own harness
if [ -z "$only" ] || [ "$only" = excel ]; then
  make --silent pane-harness SCENARIO=play ARGS="--schemes dark --office-look" >/dev/null
  uv run --with pillow python -c "from PIL import Image; Image.open('.data/pane-harness/pane-play-cell-320-dark.png').convert('RGB').crop((0, 0, 640, 1310)).save('$here/../../media/app/excel.webp', 'WEBP', quality=88, method=6)"
  echo excel.webp
fi
