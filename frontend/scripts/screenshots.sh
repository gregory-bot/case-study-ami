#!/bin/sh
# Screenshots of the React site for the README (docs/images/). Needs Google Chrome.
#   cd frontend && npm run build && sh scripts/screenshots.sh
# Mobile views are rendered inside a fixed-width iframe, because headless Chrome
# will not shrink its window below ~500px.
set -e
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
OUT="$(cd .. && pwd)/docs/images"
PORT=4179
mkdir -p "$OUT"

cat > dist/__frame.html <<'HTML'
<!doctype html><html><body style="margin:0">
<script>const p=new URLSearchParams(location.search);
document.write(`<iframe src="${p.get('u')}" style="border:0;width:${p.get('w')}px;height:${p.get('h')}px"></iframe>`)</script>
</body></html>
HTML

npx vite preview --port $PORT --strictPort >/dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null; rm -f dist/__frame.html' EXIT
i=0; until curl -s -o /dev/null "http://localhost:$PORT/"; do i=$((i+1)); [ $i -gt 50 ] && exit 1; sleep 0.2; done

desktop() { # name path height
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1440,$3 \
    --virtual-time-budget=15000 --screenshot="$OUT/$1.png" "http://localhost:$PORT$2" 2>/dev/null
}
mobile() { # name path
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=390,844 \
    --virtual-time-budget=15000 --screenshot="$OUT/$1.png" \
    "http://localhost:$PORT/__frame.html?w=390&h=844&u=$2" 2>/dev/null
}

desktop home                   /                                   1000
desktop dashboard-overview     /dashboard                          1250
desktop dashboard-groups       "/dashboard?tab=groups"             1250
desktop dashboard-participants "/dashboard?tab=participants"       1100
desktop dashboard-quality      "/dashboard?tab=quality"            1100
desktop findings               /findings                           1500
desktop docs                   /docs/metric-definitions            1000
mobile  mobile-home            /
mobile  mobile-dashboard       /dashboard
mobile  mobile-findings        /findings
echo "screenshots -> docs/images"
