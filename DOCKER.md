# Temple Town on a VPS (Docker)

Same layout as healthify-nepal: per-app multi-stage Dockerfiles
(`apps/api/Dockerfile`, `apps/web/Dockerfile`), a postgres service with
a named volume + healthcheck, and a **migrator** stage. One root
`docker-compose.yml` wires the full stack together.

## What starts

| Service    | What it does                                                        |
|------------|---------------------------------------------------------------------|
| `postgres` | PostgreSQL 16. Creates a **brand-new** `templetown` database in the `postgres_data` volume — no old database URL is used anywhere. |
| `migrate`  | One-shot. `drizzle-kit push` creates every table from the schema, then the seed adds the super admin (`admin@gmail.com` / `Admin@123` — change it after first login), permissions and the company profile. Exits when done. |
| `api`      | NestJS on port 4000. Starts only after `migrate` succeeds.           |
| `web`      | Next.js on port 3000. Proxies `/api` to the api service (`API_URL=http://api:4000`). |

Why `drizzle-kit push` and not `migrate`: this repo's migration journal
stops at 0031 and later migrations were hand-written, so `push` (sync
schema → database) is the command that builds the complete schema on a
fresh database. It is idempotent — re-running the stack re-applies the
seed safely (existing admin/profile are skipped).

## Deploy (plain Docker Compose)

```bash
git clone https://github.com/Jett78/temple-town.git
cd temple-town
cp .env.example .env   # fill POSTGRES_PASSWORD, BETTER_AUTH_SECRET, URLs, mail, S3
docker compose up -d --build
curl http://localhost:4000/api/auth/ok   # {"ok":true}
```

Open `http://<vps>:3000` for the storefront and sign in to the dashboard
with the seeded super admin.

## Deploy (Dokploy)

Create a **Compose** service, point it at this repo's `docker-compose.yml`,
paste the same values as `.env` into the service's Environment tab, map
your domains to the `web` (3000) and `api` (4000) services, and deploy.
Re-deploys rebuild the images; the database volume persists, and the
`migrate` service re-runs push + seed on every deploy.

## Per-app stacks

`apps/api/docker-compose.yml` (postgres + migrate + api) and
`apps/web/docker-compose.yml` (web only) also work standalone, like in
healthify-nepal — set `API_URL` for the web stack to wherever the API is
reachable.
