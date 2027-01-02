#!/usr/bin/env bash
# Tests `ship` with pretend servers. Needs Linux tools, so run it in a container:
#   docker run --rm -v "$PWD/ops/ship:/s:ro" debian:bookworm-slim sh -c 'apt-get -qq update && apt-get -qq install -y jq >/dev/null 2>&1; bash /s/test-ship.sh'
set -uo pipefail
t=$(mktemp -d); export PATH=$t/bin:$PATH SHIP_DEPLOY_DIR=$t/deploy CALLS=$t/calls
mkdir -p "$t/bin" "$t/deploy/clients" "$t/abiy" "$t/control" /opt/clients/melody
sha=$(printf 'a%.0s' {1..40}); store=127.0.0.1:5000/dental-erp
echo '{"sites":[{"client":"control","backend":true},{"client":"lemlem"},{"client":"melody"}]}' > "$t/deploy/fleet.json"
for s in lemlem:abiy control:control; do
  echo "DIR=$t/${s#*:}" > "$t/deploy/clients/${s%:*}.conf"
  printf 'services:\n  web:\n    image: ghcr.io/x/dental-erp:0.1.95\n' > "$t/${s#*:}/.deploy-image.yml"
done
echo APP_IMAGE=ghcr.io/x/dental-erp:0.1.95 > /opt/clients/melody/.env
echo "20270101 ok melody ghcr.io/x/dental-erp:0.1.94 -> ghcr.io/x/dental-erp:0.1.95" > /opt/clients/melody/deployments.log
printf '#!/bin/bash\n[[ $1 == exec && $3 == du ]] && echo "5 /x"; exit 0\n' > "$t/bin/docker"
printf '#!/bin/bash\necho "build ${@: -1}" >> $CALLS; [[ -n ${BUILD_FAILS:-} ]] && exit 1; echo "SHA %s"\n' "$sha" > "$t/bin/ssh"
for f in deploy deploy-backend; do printf '#!/bin/bash\necho "%s $*" >> $CALLS; [[ $1 != "${FAIL:-}" ]]\n' $f > "$t/deploy/$f.sh"; done
printf '#!/bin/bash\necho "record $1 $3" >> $CALLS\n' > "$t/deploy/record.sh"
chmod +x "$t"/bin/* "$t"/deploy/*.sh
bad=0
expect() { # name, expected exit (0 or 1), expected calls, command...
  local name=$1 want=$2 calls=$3 got; shift 3; : > "$CALLS"
  "$@" >"$t/out" 2>&1; got=$(( $? != 0 ))
  if [[ $got == "$want" && $(<"$CALLS") == "$calls" ]]; then echo "ok   $name"; else bad=1; echo "FAIL $name"; cat "$t/out" "$CALLS"; fi
}
ship="bash $(dirname "$0")/ship"
expect "one clinic only" 0 "build main app push 0.1.95 control=0.1.95
deploy lemlem $store:$sha
record lemlem SUCCEEDED" $ship abiy
expect "control goes first, with its backend" 0 "build main app+backend push 0.1.95 0.1.95
deploy-backend control $store-backend:$sha
deploy control $store:$sha
record control SUCCEEDED
deploy melody $store:$sha
record melody SUCCEEDED" $ship melody control
expect "a failed site stops the rest" 1 "build main app push 0.1.95 0.1.95 control=0.1.95
deploy lemlem $store:$sha
record lemlem ROLLED_BACK" env FAIL=lemlem $ship melody abiy
expect "a failed build touches nobody" 1 "build main app push 0.1.95 control=0.1.95" env BUILD_FAILS=1 $ship abiy
expect "unknown clinic" 1 "" $ship nobody
expect "rollback" 0 "deploy melody ghcr.io/x/dental-erp:0.1.94
record melody SUCCEEDED" $ship rollback melody
expect "rollback without history" 1 "" $ship rollback abiy
expect "check changes nothing" 0 "build my-branch app+backend check-only" $ship check my-branch
exit $bad
