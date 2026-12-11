# Deploying Data Analyst Internship Portal

This application ships ready for **Coolify**, **Hostinger VPS**, **Hostinger Node.js Web Hosting (hPanel)**, and **PostgreSQL** databases.

---

## 1. Storage & PostgreSQL Database Support

The portal automatically detects PostgreSQL on startup whenever database credentials are configured, and falls back to local atomic JSON storage (`DATA_DIR/portal-db.json`) when no PostgreSQL connection is provided:

- **PostgreSQL mode (automatic when configured)**:
  - Set `DATABASE_URL` (e.g. `postgresql://user:password@host:5432/dbname`) **or** individual variables `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`.
  - On startup, the server creates all `portal_*` tables automatically, imports any existing `portal-db.json` records if the database is empty, seeds the curriculum, and stores signing secrets in `portal_meta`.
  - Set `PGSSL=true` when connecting to managed TLS-enabled Postgres (Neon, Supabase, Hostinger Remote Postgres, RDS); keep unset or `PGSSL=false` for local/Docker/Coolify internal network Postgres unless TLS is enabled.
- **File mode (default without Postgres)**:
  - Persists to `DATA_DIR/portal-db.json` (`./data` by default).

---

## 2. Environment Variables

Configure these environment variables on your hosting provider (see `.env.example`):

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | Yes | Set to `production` |
| `PORT` | Yes | Port to listen on (`3000` default; Coolify/Hostinger may inject their own) |
| `DATABASE_URL` | Optional | Full PostgreSQL connection string (`postgresql://...`) |
| `PGHOST` / `PGDATABASE` / `PGUSER` / `PGPASSWORD` | Optional | Alternative discrete PostgreSQL connection fields |
| `PGSSL` | Optional | Set `true` for TLS-required external Postgres |
| `SESSION_SECRET` | Recommended | Random secret (16+ chars) for signing auth tokens |
| `ADMIN_EMAIL` | Recommended | Initial administrator login email |
| `ADMIN_PASSCODE` | Recommended | Initial administrator passcode (min 6 chars) |
| `DISABLE_DEMO_LOGIN` | Production | Set to `true` to hide quick demo buttons in production |
| `DATA_DIR` | Optional | Directory for file fallback (`./data`) |
| `UPLOADS_DIR` | Optional | Persistent directory for student uploads (`./uploads`) |

---

## 3. Deploy with Coolify (Recommended)

### Option A: Coolify Dockerfile + Coolify PostgreSQL Database
1. In Coolify, create a **PostgreSQL** database resource in your project and copy its **Internal Postgres URL**.
2. Create a **New Resource → Application** from your Git repository.
3. Keep **Build Pack** set to `Dockerfile` (Coolify auto-detects `/Dockerfile`).
4. Set **Port Exposes** to `3000` and Healthcheck path to `/api/health`.
5. Under **Storages (Persistent Volumes)**, mount:
   - `/app/uploads` (for student file uploads)
   - `/app/data` (optional when using PostgreSQL)
6. In **Environment Variables**, set `DATABASE_URL` to your Coolify Postgres URL, plus `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSCODE`, and `DISABLE_DEMO_LOGIN=true`, then click **Deploy**.

### Option B: Coolify Docker Compose (All-in-One App + Postgres)
1. Create a **New Resource → Docker Compose** in Coolify using `/docker-compose.postgres.yml` (or `/docker-compose.yml` to bring your own DB/file volume).
2. Set `POSTGRES_PASSWORD`, `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSCODE`, and `DISABLE_DEMO_LOGIN=true` in Environment Variables.
3. Attach your domain to the `portal` service on port `3000` and deploy.

---

## 4. Deploy on Hostinger

### Option A: Hostinger VPS (Coolify or Docker Compose + PostgreSQL)
Hostinger KVM VPS plans include a one-click **Ubuntu + Coolify** template, or you can run the bundled Compose stack directly:

```bash
git clone <your-repo-url> portal && cd portal
cp .env.example .env
# Edit .env with POSTGRES_PASSWORD, SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSCODE, DISABLE_DEMO_LOGIN=true
docker compose -f docker-compose.postgres.yml up -d --build
```

Point Nginx / Caddy / Traefik on the VPS to `http://127.0.0.1:3000` with SSL enabled.

### Option B: Hostinger VPS (PM2 + System PostgreSQL)
Requires Node.js 20+:

```bash
npm ci
npm run build
# Set DATABASE_URL (or PGHOST/PGDATABASE/PGUSER/PGPASSWORD) in .env
pm2 start ecosystem.config.cjs --env production
pm2 save
```

*(Note: Keep `instances: 1` for consistent in-process caching alongside PostgreSQL or file storage.)*

### Option C: Hostinger Node.js Web Hosting (hPanel + PostgreSQL)
1. In Hostinger **hPanel → Websites → Node.js**, select **Node.js 20** or **Node.js 22**.
2. Connect your Git repository or upload the project files.
3. Configure build & startup:
   - **Build command**: `npm run build`
   - **Entry file / Start command**: `dist-server/server.mjs` (or `npm run start:prod`)
4. Add environment variables (`NODE_ENV=production`, `DATABASE_URL` or `PG*` credentials, `PGSSL=true` if required by your DB host, `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSCODE`, `DISABLE_DEMO_LOGIN=true`).
5. Click **Deploy** / **Build and Start**.

### Option D: Hostinger PHP/HTML Hosting (e.g. `portal.knowletive.in` on Premium Plan)
If your Hostinger site is set up as **PHP/HTML** (Apache/LiteSpeed + PHP 8):

1. Build the self-contained PHP + static SPA bundle:
   ```bash
   npm run build:hostinger
   ```
   This generates `dist-hostinger/` and `dist-hostinger.zip` containing the Vite frontend, `.htaccess` routing, `api/index.php` (PHP 8 backend), `api/config.php`, pre-seeded curriculum (`api/seed-curriculum.json`), sample datasets (`api/sample-datasets.json`), and protected `data/` + `uploads/` folders.
2. In Hostinger **hPanel → Websites → portal.knowletive.in → File Manager**:
   - Open `public_html` (delete any placeholder `default.php` or `index.html`).
   - Upload `dist-hostinger.zip` into `public_html` and click **Extract** (make sure `.htaccess`, `index.html`, `assets/`, `api/`, `data/`, and `uploads/` sit directly inside `public_html/`).
3. Edit `public_html/api/config.php` to set `ADMIN_EMAIL`, `ADMIN_PASSCODE`, `SESSION_SECRET`, and `DISABLE_DEMO_LOGIN => true` (or leave `ADMIN_PASSCODE` empty to claim the first admin account directly in the UI).
4. Visit `https://portal.knowletive.in/api/health` to verify `{"status":"ok","storage":"php-file",...}`.

