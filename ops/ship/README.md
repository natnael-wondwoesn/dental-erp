# ship: update one clinic without GitHub Actions

Run on VPS 1 as root.

```bash
ship abiy              # newest main, Abiy only
ship control abiy      # control site first, then Abiy
ship all               # every site in ops/deploy/fleet.json
ship check my-branch   # test and build only; changes nothing
ship rollback abiy     # previous version back; the database is not changed
ship status            # version on every site
```

What happens:

1. VPS 2 fetches the commit from GitHub, installs packages once, then runs the tests, type check, lint and
   image build side by side. Any failure stops here and no clinic is touched.
2. The image goes to a private store on VPS 1 (`127.0.0.1:5000`). Only changed layers travel.
3. `/opt/deploy/deploy.sh` backs up, switches, checks health, and restores the old version on failure.
4. The result shows on the control site under Releases.

It refuses to ship a commit that is not on `main`, to move a clinic backwards (`--allow-older` overrides
this), or to put clinics ahead of a control backend change.

Limits: images are for the servers only (amd64). The Windows/offline bundle still comes from a `vX.Y.Z` tag.
The demo clinic on VPS 2 is not in the site list.

Install or update with `ops/ship/install.sh`.
