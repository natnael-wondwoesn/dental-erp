# Manual release (no GitHub Actions)

For when Actions cannot run (for example the account's billing is blocked: jobs fail in
seconds with "recent account payments have failed"). `ops/deploy/manual-release.sh`
does what `release.yml` + `deploy-fleet.yml` do, from a laptop. The safety logic is
unchanged because it lives on the server: `deploy.sh` / `deploy-backend.sh` take a
database backup, switch the image, run migrations, wait for health, and restore the
previous image on failure.

```bash
ops/deploy/manual-release.sh 0.1.91-manual.1 --build-only --yes     # prove the build; pushes/deploys nothing
ops/deploy/manual-release.sh 0.1.91-manual.1 --yes                  # build, push to GHCR, roll out fleet.json
ops/deploy/manual-release.sh 0.1.91-manual.1 --clients "addis goodnews" --yes   # chosen sites only
```

- **Version** is `X.Y.Z-manual.N`. A plain `X.Y.Z` is reserved for tagged releases, so a
  later `git push origin vX.Y.Z` never collides with an image built here.
- **The ref** (default `HEAD`) must already be on `origin/main`. Never a working tree.
- **Build** runs on the second VPS (185.209.229.214, amd64, 11 GB); both images are
  amd64 only, which is all the VPS runs. The issuer public-key ring is read from the
  control API that is running now, so the new image embeds exactly the deployed ring.
- **Sites**: default is `ops/deploy/fleet.json` in order (control first, with its
  backend). Sites that are deployed one at a time (addis, goodnews, btfana, megenagna,
  golden, melody, ...) are passed with `--clients`. A failure stops the run; that site
  restores its own previous version and later sites are untouched.
- **Records**: each result is recorded on the control site (Releases), same as the workflow.
- **Needs**: `ssh root@185.190.142.27` and `ssh deploy@185.209.229.214` from your
  machine (key in your agent), `gh` logged in with `write:packages`, `uv`, `jq`. The
  GitHub token is piped over stdin and logged out again; nothing is stored.
- **Database is not rolled back** when a deploy rolls back: migrations must stay additive.
- **Rollback**: a failed deploy rolls itself back. To go back later, run the server script
  with an older image that still exists in GHCR:
  `ssh root@185.190.142.27 /opt/deploy/deploy.sh <client> ghcr.io/natnael-wondwoesn/dental-erp:<old-version>`
  (the control site also needs `deploy-backend.sh <client> ...-backend:<old-version>`).
- When Actions works again, release normally (`git push origin vX.Y.Z`); do not run both at once.

## Prompt to paste into another Claude chat

> You may release the dental ERP to the production VPS (185.190.142.27), but only
> without GitHub Actions (it is blocked by billing). Rules: (1) Ask me which sites and
> which commit, and wait for my explicit yes before running anything that pushes or
> deploys. (2) Read `docs/MANUAL_RELEASE.md` in `natnael-wondwoesn/dental-erp` and use
> only `ops/deploy/manual-release.sh <X.Y.Z-manual.N> [--clients "..."] --yes`, from a
> clean git worktree, on a commit that is merged to `main`. Run it with `--build-only`
> first. Never edit files on the VPS, never run `docker system prune`, `compose down -v`
> or `rm -rf` under `/opt`. (3) Never print, log or commit secrets or `.env` contents.
> (4) Do not `git push` or merge unless I ask. (5) Afterwards verify and report: each
> site's `/api/ready`, and the version on `https://control.clinic-cms.cc/owner/releases`;
> say plainly what you verified and what you could not. If a site rolls back, show the
> log and stop. (6) Keep replies short.
