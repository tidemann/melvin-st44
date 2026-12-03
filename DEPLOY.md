# Deploying melvin-st44

Same pattern as ibs-st44 and pt-st44: the `Deploy` workflow calls
`tidemann/deploy-workflows/.github/workflows/build-and-deploy.yml@v1`, which builds
`ghcr.io/tidemann/melvin-st44:<commit sha>` from the `Dockerfile`, sends
`infra/docker-compose.yml` (with the image filled in) to `/srv/apps/melvin-st44/deploy.sh`
on spzmf, and checks `https://melvin.st44.no/healthz`.

It runs after every green `check` run on `main` (and by hand with `workflow_dispatch`)
**once the repository variable `MELVIN_DEPLOY` is `on`**. Until then the job is skipped.

## What the host needs

| Item | Value |
|---|---|
| Image | `ghcr.io/tidemann/melvin-st44:<commit sha>` (nginx-unprivileged + `site/`) |
| Container / service name | `melvin-st44` (compose project `melvin-st44`) |
| Port | `8080` inside the container, HTTP, non-root. No host port is published. |
| Network | external `st44_default`; nginx proxies `melvin.st44.no` to `http://melvin-st44:8080` |
| Health | `GET /healthz` answers `ok` (200) |
| Volumes, env file | none: the page is static and keeps no data |
| Repo secrets | `DEPLOY_KEY`, `SERVER_HOST`, `SERVER_USER`; repo variable `MELVIN_DEPLOY=on` |

One-time host setup (Bob): DNS `melvin.st44.no` (done, ST-3340), the certificate
(`sudo agent-nginx cert melvin.st44.no`), the nginx site `melvin-st44`
(`sudo agent-nginx install-site melvin-st44 <file>`), the app folder and `deploy.sh`
(`sudo agent-docker mkapp melvin-st44 --deploy`), the health gate on port 8080
(`sudo agent-deploy-script --health melvin-st44 8080`) and the deploy key
(`sudo agent-deploy-key tidemann/melvin-st44`).

## Cache

Set inside the container (`infra/nginx.conf`): `no-cache` for the page and `app.js` (text and
the booking date are always fresh), 7 days for `img/` and `fonts/`, `no-store` for `/healthz`.

## Roll back

Run the `Deploy` workflow from the previous good commit (Actions → Deploy → Run workflow →
pick the commit's branch/tag), or revert the commit on `main`. Every deploy keeps the previous
compose file on the host as `docker-compose.yml.prev`.
