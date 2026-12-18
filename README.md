# Target Half Marathon — 7-Week Training Studio

A zero-dependency, mobile-first training studio and health telemetry app built with Python standard library (`http.server` + `sqlite3`) and vanilla HTML/CSS/JS, designed to run locally or deploy cleanly to **Vercel** with **Upstash Redis** persistence.

---

## Key Features

### 1. 7-Week Half Marathon Training Plan (`static/program_data.js`)
- **Today's Workout Studio**: Focused daily checklist with built-in rest/walk-break timer, quick-feel training log notes, one-tap **Swap Day** within any week, and compact Strava + Fitbit status strips.
- **Automatic Volume Scaling**: Week 4 deload (`2 sets`) and Week 7 race taper (light Gym A/B, skip Saturday Gym C, race day `21.1 km`).
- **Progress & Stats**: Stadium track completion ring, live race countdown, 7-week planned vs. Strava actual mileage ramp chart, and mileage breakdown table.
- **7-Week Schedule & Print Plan**: Full calendar view with clean print stylesheet (`🖨 Print Plan`).
- **Gym A / B / C Reference**, **Pace Lab & Fuelling Calculator**, **Rules & Taper Guide**, and **Dark / Light Theme** toggle.

### 2. Strava Sync (OAuth 2.0 BFF + CSV Import)
- Connect via Strava OAuth 2.0 (tokens stay server-side; auto-refreshed) or upload Strava's `activities.csv` with zero API keys.
- Automatically overlays actual logged runs onto your 7-week volume chart and matches scheduled run days.

### 3. Fitbit / Google Health API v4 Sync + Interactive Charts
- Pulls **16 concurrent Fitbit data streams** via `health.googleapis.com/v4`:
  - **Sleep & Architecture**: Total sleep + Sleep Score + Deep / REM / Light / Awake stage bar
  - **Recovery Vitals**: Resting HR, HRV (RMSSD), SpO2, Respiratory Rate, VO2 Max
  - **Body Composition**: Weight & Body Fat %
  - **Daily Activity**: Steps, Total Calories Burned, Active Zone Minutes, Moderate/Vigorous Minutes, Distance
  - **Workouts / Exercises**: Gym sessions, runs, treadmill workouts, and walks
  - **Nutrition & Hydration**: Food calories, net energy balance vs. burn, Protein (with 160–180 g target meter), Carbs, Fat, Fiber, Sugar, Sodium, Water (ml), and meal logs
- **Date & Date-Range Filter Bar**: Inspect any single day (`← Prev` / date picker / `Next →`) or roll up averages & totals across `7D`, `14D`, `30D`, `7-Wk Block`, or any `Custom` range (with `↻ Fetch Range` to pull historical windows on demand).
- **Interactive Metric Charts**: Click any of the 13 metric boxes (Weight, Steps, Sleep, RHR, HRV, Calories, Protein, etc.) to render an interactive **Bar or Line/Area SVG chart** synced to your selected date range.

---

## Project Structure

```text
marathon-training-tracker/
├── api/
│   └── index.py            # Vercel Python serverless function entrypoint
├── public/
│   └── robots.txt          # Isolates Vercel static output so source files are never exposed
├── server.py               # Python stdlib HTTP server, SQLite + Upstash Redis sync, OAuth BFF
├── static/
│   ├── index.html          # Studio sidebar UI layout
│   ├── styles.css          # Carbon Dark & Alabaster Light themes + mobile responsive drawer
│   ├── program_data.js     # Customizable 7-week plan, exercises, paces & rules
│   ├── app.js              # Pure DOM/SVG frontend (no frameworks, no build step)
│   └── manifest.json       # PWA manifest
├── vercel.json             # Vercel routing & Python function configuration
├── .python-version         # Pins Python 3.12 on Vercel
├── env.py.example          # Template for local environment variables (copy to env.py)
└── data/                   # Local SQLite DB & JSON snapshot (gitignored)
```

---

## 1. Run Locally

Requires **Python 3.10+** (zero `pip install` needed).

```bash
# Optional: configure Strava / Fitbit OAuth or Upstash credentials for local dev
cp env.py.example env.py
# Edit env.py with your values (env.py is gitignored)

# Start local server
python3 server.py
```

Open **`http://127.0.0.1:8080`** in your browser.

> **Important:** Always use `http://127.0.0.1:8080` (not `localhost`) when testing OAuth locally so your session cookie host matches the redirect URI.

---

## 2. Deploy to Vercel (with Upstash Redis Persistence)

Vercel Serverless Functions have an ephemeral filesystem (`/tmp`), so this app syncs SQLite state, workout logs, Strava runs, Fitbit metrics, and server-side OAuth tokens automatically to **Upstash Redis** over HTTPS (using only Python's standard library — zero extra packages).

### Step A — Import the Repository in Vercel
1. Open [vercel.com/new](https://vercel.com/new) and import `shubhamdal/marathon-training-tracker`.
2. Leave **Framework Preset** as **Other** and **Build Command** empty (`vercel.json` handles routing, Python runtime, and static output isolation automatically).
3. Click **Deploy**.

### Step B — Attach Upstash Redis (1-Click Persistent Storage)
1. In your Vercel project dashboard, open the **Storage** tab.
2. Click **Create Database** → select **Upstash** → **Upstash Redis** (free tier).
3. Connect it to your project across **Production** (and Preview if desired).
   - Vercel automatically injects `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (also compatible with `KV_REST_API_URL` / `KV_REST_API_TOKEN`).

### Step C — Configure Environment Variables
In **Vercel Project Settings → Environment Variables**, add:

| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `UPSTASH_REDIS_REST_URL` | **Yes** (auto-set by Storage) | Persistent state & OAuth token sync across cold starts |
| `UPSTASH_REDIS_REST_TOKEN` | **Yes** (auto-set by Storage) | Bearer token for Upstash Redis REST API |
| `APP_ACCESS_KEY` | **Recommended** | Single-owner lock screen passphrase (locks all UI & API routes; 30-day `HttpOnly` unlock cookie + brute-force lockout). Leave unset for open local dev. |
| `SESSION_SECRET_KEY` | Recommended | Fixed 64-char hex HMAC key (`python3 -c "import secrets; print(secrets.token_hex(32))"`). If omitted, one is auto-created and shared via Upstash Redis. |
| `STRAVA_CLIENT_ID` | Optional | Strava OAuth Client ID |
| `STRAVA_CLIENT_SECRET` | Optional | Strava OAuth Client Secret |
| `GOOGLE_HEALTH_CLIENT_ID` | Optional | Google Health / Fitbit OAuth Client ID |
| `GOOGLE_HEALTH_CLIENT_SECRET` | Optional | Google Health / Fitbit OAuth Client Secret |
| `APP_BASE_URL` | Optional | Set when using a custom domain (e.g. `https://bhaagshubu.xyz`). `*.vercel.app` hosts are auto-detected. |

Redeploy after adding storage/environment variables, then open `https://<your-project>.vercel.app/api/health` and confirm:

```json
{"status": "ok", "storage": "upstash-redis"}
```

---

## 3. OAuth Provider Setup (First Time per Deployment URL)

### Strava OAuth Setup
1. Open [strava.com/settings/api](https://www.strava.com/settings/api).
2. Set **Authorization Callback Domain** to your Vercel domain (e.g. `marathon-training-tracker.vercel.app`, or `127.0.0.1` for local dev).
3. Add `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET` in Vercel Environment Variables (or `env.py` locally).

### Google Health API (Fitbit) OAuth Setup
1. Enable **Google Health API** (`health.googleapis.com`) in Google Cloud Console.
2. Open **Google Auth Platform → Audience**:
   - Choose **External** and keep Publishing status in **Testing** (free, no Google verification needed for personal use).
   - Under **Test users**, add the personal Gmail address linked to your Fitbit account.
3. Open **Google Auth Platform → Data Access → Add or remove scopes** and add these 4 read-only scopes:
   - `https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly`
   - `https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly`
   - `https://www.googleapis.com/auth/googlehealth.sleep.readonly`
   - `https://www.googleapis.com/auth/googlehealth.nutrition.readonly`
4. Open **Google Auth Platform → Clients → Create client → Web application**:
   - Under **Authorized redirect URIs**, add:
     - `http://127.0.0.1:8080/api/google-health/callback` *(local dev)*
     - `https://<your-project>.vercel.app/api/google-health/callback` *(Vercel production)*
5. Add `GOOGLE_HEALTH_CLIENT_ID` and `GOOGLE_HEALTH_CLIENT_SECRET` in Vercel Environment Variables (or `env.py` locally).

---

## 4. Customizing the Training Plan

Edit [static/program_data.js](static/program_data.js) to customize race dates, weekly mileage targets, gym templates, pace zones, or rules. Every checklist item just needs a unique `id` matching `^[a-zA-Z0-9_-]{1,64}$`.

---

## Security & Architecture Notes
- **Server-Side OAuth BFF**: Strava and Google Health access/refresh tokens stay strictly server-side (stored under a separate Upstash Redis key `mt:oauth_tokens` and never returned in `/api/state` or exposed to browser JavaScript).
- **Hardened HTTP**: Strict `Content-Security-Policy` (`default-src 'self'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, HMAC-signed `HttpOnly` session cookies (`__Host-` over HTTPS), Synchronizer CSRF tokens on all `POST` endpoints, per-IP rate limiting, TLS 1.2+ verified outbound calls, and redacted OAuth query parameters in logs.
- **Static Output Isolation**: `vercel.json` sets `"outputDirectory": "public"` so Vercel never exposes `server.py` or repository root files as static downloads.
- **Safe Frontend DOM**: Strictly uses `document.createElement`, `document.createElementNS`, `textContent`, and `replaceChildren` across all views and SVG charts.
- **Serverless Consistency**: Every write updates local `/tmp` SQLite and pipelines `state_snapshot`, `oauth_tokens`, and an atomic `INCR rev` counter to Upstash Redis; cold starts or other warm Vercel instances detect revision changes and re-hydrate automatically.
