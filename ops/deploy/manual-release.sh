#!/usr/bin/env bash
# Release WITHOUT GitHub Actions (use while Actions is unavailable, e.g. billing).
# Does what release.yml + deploy-fleet.yml do: build the app and backend images,
# push them to GHCR, then run the same server-side deploy scripts per site
# (backup -> switch image -> migrate -> health -> automatic rollback on failure).
#
#   ops/deploy/manual-release.sh <version> [--ref <git-ref>] [--clients "a b"] [--build-only] --yes
#   ops/deploy/manual-release.sh 0.1.91-manual.1 --yes
#   ops/deploy/manual-release.sh 0.1.91-manual.1 --clients "berhanu-dental" --yes
#
# --build-only builds both images on the build host and stops: nothing is pushed or
# deployed (a safe proof that the build works; the images are removed again).
# <version> must be X.Y.Z-manual.N: plain X.Y.Z is reserved for tagged releases, so
# a later real tag never collides with an image built here. The ref must already be
# on origin/main (never a working tree). Builds run on the second VPS (amd64, 11 GB);
# the images are amd64 only, which is all the VPS needs. The issuer public-key ring
# embedded in the images is read from the control API that is running now, so it is
# identical to the deployed one. Sites default to ops/deploy/fleet.json, in order;
# the sites deployed one at a time (addis, goodnews...) are passed with --clients.
# Needs: ssh as root to the VPS and as deploy to the build host (key in your agent),
# gh logged in with write:packages, uv, jq. Secrets are never printed or stored.
set -euo pipefail

VPS_HOST=${VPS_HOST:-185.190.142.27}
BUILD_HOST=${BUILD_HOST:-185.209.229.214}
REPO=natnael-wondwoesn/dental-erp
SSH_OPTS=(-o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=15 -o ServerAliveCountMax=4)
die() { echo "error: $*" >&2; exit 1; }
vps()   { ssh "${SSH_OPTS[@]}" "root@$VPS_HOST" "$@"; }
build() { ssh "${SSH_OPTS[@]}" "deploy@$BUILD_HOST" "$@"; }

version=${1:-}; shift || true
ref=HEAD clients="" build_only=0 yes=0
while [ $# -gt 0 ]; do
  case $1 in
    --ref) ref=$2; shift 2;;
    --clients) clients=$2; shift 2;;
    --build-only) build_only=1; shift;;
    --yes) yes=1; shift;;
    *) die "unknown argument $1";;
  esac
done
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+-manual\.[0-9]+$ ]] || die "version must look like 0.1.91-manual.1"
[[ -z $clients || $clients =~ ^[a-z0-9\ -]+$ ]] || die "bad --clients"
[ $yes -eq 1 ] || die "refusing without --yes (this pushes images and can deploy to production)"
command -v jq >/dev/null && command -v uv >/dev/null && command -v gh >/dev/null || die "need jq, uv and gh"

sha=$(git rev-parse --verify "$ref^{commit}")
git fetch -q origin main
git merge-base --is-ancestor "$sha" origin/main || die "$sha is not on origin/main: merge it first"
APP=ghcr.io/$REPO BACKEND=ghcr.io/$REPO-backend
echo "==> $version from $sha ($(git log -1 --format=%s "$sha"))"

work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
git archive "$sha" | tar -x -C "$work"

echo "==> embedding the issuer public-key ring that is deployed now"
ring=$(vps 'docker exec dental-saas-api-1 /app/.venv/bin/python -c "import json; from app.licensing.trust_anchors import ISSUER_PUBLIC_KEYS as k; print(json.dumps(dict(k)))"')
(cd "$work" && uv run --quiet --with cryptography python scripts/embed_license_trust_anchors.py --require-nonempty --keys-json "$ring")

dir=/opt/clinic-cms/build/dental-$sha
echo "==> building on $BUILD_HOST"
tar -C "$work" -c . | build "rm -rf $dir && mkdir -p $dir && tar -x -C $dir"
if [ $build_only -eq 1 ]; then
  build "set -e; cd $dir
    docker build -q -t $APP:$version -t $APP:$sha . >/dev/null
    docker build -q -t $BACKEND:$version -t $BACKEND:$sha backend >/dev/null
    docker rmi $APP:$version $APP:$sha $BACKEND:$version $BACKEND:$sha >/dev/null; cd /; rm -rf $dir"
  echo "build-only: both images built and removed; nothing pushed or deployed"; exit 0
fi
gh auth token | build "docker login ghcr.io -u natnael-wondwoesn --password-stdin >/dev/null"
build "set -e; cd $dir
  docker build -q -t $APP:$version -t $APP:$sha . >/dev/null
  docker build -q -t $BACKEND:$version -t $BACKEND:$sha backend >/dev/null
  docker push -q $APP:$version >/dev/null; docker push -q $APP:$sha >/dev/null
  docker push -q $BACKEND:$version >/dev/null; docker push -q $BACKEND:$sha >/dev/null
  cd /; rm -rf $dir; docker logout ghcr.io >/dev/null" || { build 'docker logout ghcr.io >/dev/null 2>&1 || true'; die "build or push failed"; }
echo "==> pushed $APP:$version and $BACKEND:$version"

echo "==> syncing deploy scripts to $VPS_HOST"
for f in deploy.sh deploy-backend.sh record.sh; do
  git show "$sha:ops/deploy/$f" | vps "cat > /opt/deploy/$f && chmod 700 /opt/deploy/$f"
done
(cd "$work/ops/deploy" && tar -c clients) | vps 'tar -x -C /opt/deploy'
gh auth token | vps "docker login ghcr.io -u natnael-wondwoesn --password-stdin >/dev/null"
trap 'vps "docker logout ghcr.io >/dev/null 2>&1 || true"; rm -rf "$work"' EXIT

if [ -z "$clients" ]; then clients=$(jq -r '.sites[].client' "$work/ops/deploy/fleet.json" | tr '\n' ' '); fi
run="manual release from $(hostname -s)"
failed=""
for client in $clients; do
  backend=$(jq -r --arg c "$client" '[.sites[] | select(.client==$c) | .backend // false][0] // false' "$work/ops/deploy/fleet.json")
  echo "==> $client"
  status=0; out=$(mktemp)
  set +e
  if [ "$backend" = true ]; then
    vps "/opt/deploy/deploy-backend.sh '$client' '$BACKEND:$version'" </dev/null 2>&1 | tee "$out"; status=${PIPESTATUS[0]}
  fi
  if [ $status -eq 0 ]; then
    vps "/opt/deploy/deploy.sh '$client' '$APP:$version'" </dev/null 2>&1 | tee -a "$out"; status=${PIPESTATUS[0]}
  fi
  set -e
  previous=$(sed -n 's/.*previous: \([^,)]*\).*/\1/p' "$out" | tail -1); rm -f "$out"
  if [ $status -eq 0 ]; then
    vps "/opt/deploy/record.sh '$client' '$version' SUCCEEDED '$previous' '' '$run'" || true
  else
    vps "/opt/deploy/record.sh '$client' '$version' ROLLED_BACK '$previous' 'Rollout failed and the previous version was restored.' '$run'" || true
    failed=$client; break
  fi
done
[ -z "$failed" ] || die "rollout stopped at $failed (it restored its previous version); later sites were not touched"
echo "done: $version on: $clients"
