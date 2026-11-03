#!/usr/bin/env bash
# One-time setup of the Dalian booking bot. Run it in YOUR terminal; the token is typed
# hidden, is never printed, and goes straight into a root-only file on the VPS.
set -euo pipefail
VPS=185.190.142.27
RELAY="$(cd "$(dirname "$0")/.." && pwd)/ops/landing/booking-relay/server.py"
[ -f "$RELAY" ] || { git -C "$(dirname "$0")/.." show origin/main:ops/landing/booking-relay/server.py >/tmp/booking-server.py && RELAY=/tmp/booking-server.py; }

echo "1) In Telegram open @BotFather -> /newbot -> pick a name and a username ending in 'bot'."
echo "   BotFather then gives you a token."
read -r -s -p "Paste the bot token (hidden), then Enter: " TOKEN; echo
BOT=$(curl -s "https://api.telegram.org/bot$TOKEN/getMe" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d['result']['username'] if d.get('ok') else '')")
[ -n "$BOT" ] || { echo "That token was not accepted. Nothing was changed."; exit 1; }
echo "Bot found: @$BOT"
echo
echo "2) Open https://t.me/$BOT with the Telegram account (or add the bot to the group) that should"
echo "   RECEIVE the booking requests, and send it the message: /start"
read -r -p "Press Enter after you sent it... " _
CHAT=$(curl -s "https://api.telegram.org/bot$TOKEN/getUpdates" | python3 -c "
import sys,json
d=json.load(sys.stdin)
ids=[(u.get('message') or u.get('channel_post') or {}).get('chat',{}).get('id') for u in d.get('result',[])]
ids=[i for i in ids if i is not None]
print(ids[-1] if ids else '')")
[ -n "$CHAT" ] || { echo "No message found. Send /start to the bot and run this script again."; exit 1; }
echo "Requests will be delivered to chat $CHAT."

printf 'BOT_TOKEN=%s\nCHAT_ID=%s\nALLOWED_ORIGIN=https://dalian.dental.clinic-cms.cc\nCLINIC_NAME=Dalian Speciality Dental Clinic\n' "$TOKEN" "$CHAT" \
  | ssh "root@$VPS" 'umask 077; cat > /etc/sunny-smile/dalian-bot.env'
ssh "root@$VPS" 'mkdir -p /opt/booking-relay'
scp -q "$RELAY" "root@$VPS:/opt/booking-relay/server.py"
ssh "root@$VPS" 'docker rm -f dalian-booking >/dev/null 2>&1 || true
docker run -d --name dalian-booking --restart unless-stopped --network kora_default \
  --env-file /etc/sunny-smile/dalian-bot.env -v /opt/booking-relay:/app:ro python:3.12-slim python /app/server.py >/dev/null
sleep 2; docker ps --filter name=dalian-booking --format "{{.Names}} {{.Status}}"'
curl -s "https://api.telegram.org/bot$TOKEN/sendMessage" -d chat_id="$CHAT" -d text="Dalian booking bot is connected. Appointment requests will arrive here." >/dev/null
echo "Done. A test message was sent to the chat. Tell Claude 'bot ready' and it will switch the website over."
