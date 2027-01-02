#!/usr/bin/env bash
# Install or update `ship`. Run from the repository on a computer that can log in to both servers.
#   ops/ship/install.sh
# VPS 1 gets the `ship` command and a private image store that only VPS 1 itself can reach.
# VPS 2 gets the builder. VPS 1 gets one new key for VPS 2 that can start a build and nothing else.
set -euo pipefail
cd "$(dirname "$0")/../.."
VPS1=${VPS1:-root@185.190.142.27} VPS2=${VPS2:-root@185.209.229.214}
on() { ssh -o BatchMode=yes -o ConnectTimeout=20 "$@"; }

on "$VPS2" 'cat > /usr/local/sbin/ship-build.new && chmod 755 /usr/local/sbin/ship-build.new && mv /usr/local/sbin/ship-build.new /usr/local/sbin/ship-build; install -d -m 700 /opt/ship' < ops/ship/ship-build
on "$VPS1" 'cat > /usr/local/sbin/ship.new && chmod 755 /usr/local/sbin/ship.new && mv /usr/local/sbin/ship.new /usr/local/sbin/ship' < ops/ship/ship
tar -C ops/deploy -cf - deploy.sh deploy-backend.sh record.sh fleet.json clients | on "$VPS1" 'tar -C /opt/deploy --no-same-owner -xf - && chmod 700 /opt/deploy/*.sh'

on "$VPS1" 'docker inspect ship-store >/dev/null 2>&1 || docker run -d --name ship-store --restart always --memory 256m \
  -p 127.0.0.1:5000:5000 -v ship-store:/var/lib/registry registry:2 >/dev/null
  [ -f /root/.ssh/ship-build ] || ssh-keygen -q -t ed25519 -N "" -C ship-from-vps1 -f /root/.ssh/ship-build'
key=$(on "$VPS1" 'cat /root/.ssh/ship-build.pub')
host=$(on "$VPS2" 'cut -d" " -f1,2 /etc/ssh/ssh_host_ed25519_key.pub')
on "$VPS1" "grep -qF '10.77.0.2 $host' /root/.ssh/known_hosts 2>/dev/null || echo '10.77.0.2 $host' >> /root/.ssh/known_hosts"
line="restrict,port-forwarding,permitlisten=\"127.0.0.1:5000\",permitopen=\"127.0.0.1:1\",from=\"10.77.0.1\",command=\"/usr/local/sbin/ship-build\" $key"
printf '%s\n' "$line" | on "$VPS2" 'read -r line; f=/root/.ssh/authorized_keys; grep -qxF "$line" $f || { cp -p $f $f.bak-$(date +%s); [ -z "$(tail -c1 $f)" ] || echo >> $f; echo "$line" >> $f; }'
on "$VPS1" 'ship status'
