#!/bin/sh
# Screenshots of the offline (single-file) dashboard tabs (needs Google Chrome). Used by the deck and docs.
set -e
cd "$(dirname "$0")/.."
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
mkdir -p outputs/dashboard_screenshots
for tab in overview funder participants dq; do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1320,900 \
    --screenshot="$PWD/outputs/dashboard_screenshots/$tab.png" "file://$PWD/offline_dashboard/index.html#$tab" 2>/dev/null
done
echo "screenshots -> outputs/dashboard_screenshots"
