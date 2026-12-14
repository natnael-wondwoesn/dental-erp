#!/usr/bin/env bash
# Run on YOUR machine. Asks for the Melody bot token (hidden) and connects the bot to the Melody ERP on the
# VPS. First create the bot in Telegram: open @BotFather, send /newbot, choose a name and a username ending
# in "bot", and copy the token it gives you. The token goes over SSH on stdin only: never a file, never the
# screen, never a command line.
set -euo pipefail
VPS="${VPS:-root@185.190.142.27}"
APP="${APP:-client-melody-app-1}"
here="$(cd "$(dirname "$0")" && pwd)"

read -r -s -p "Melody bot token: " token
echo
[[ "$token" =~ ^[0-9]+:[A-Za-z0-9_-]{30,}$ ]] || { echo "That does not look like a bot token." >&2; exit 1; }

# The script goes into the container, runs with the token on stdin, and is removed again.
ssh "$VPS" "cat > /tmp/connect-bot.cjs && docker cp /tmp/connect-bot.cjs $APP:/tmp/connect-bot.cjs && rm /tmp/connect-bot.cjs" < "$here/connect-bot.cjs"
printf '{"slug":"melody","token":"%s"}' "$token" \
  | ssh "$VPS" "docker exec -i -w /app -e NODE_PATH=/app/node_modules $APP node /tmp/connect-bot.cjs"
ssh "$VPS" "docker exec $APP rm -f /tmp/connect-bot.cjs"
unset token
echo "Done. Open the bot in Telegram and send /start to try it."
