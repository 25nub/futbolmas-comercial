# Fútbol Más — Pipeline Comercial

A bilingual (ES/EN/FR) commercial pipeline tool for the Fútbol Más teambuilding commercial teams.

## Architecture

```
GitHub repo
├── worker/          → Cloudflare Worker (backend API)
│   ├── index.js
│   └── wrangler.toml
└── frontend/        → React app (Cloudflare Pages)
    ├── src/
    └── package.json
```

- **Database**: Cloudflare D1 (`futbolmas-comercial`, ID: `b9ca114c-43f8-4f7c-8af7-452c5c1f6fa4`)
- **API**: Cloudflare Worker
- **Frontend**: React + Vite → Cloudflare Pages

---

## Setup Instructions

### 1. Push to GitHub

Create a new repo on GitHub and push this entire folder.

### 2. Deploy the Worker (API)

```bash
cd worker
npm install -g wrangler
wrangler login
wrangler deploy
```

Your API will be live at: `https://futbolmas-comercial-api.YOUR_SUBDOMAIN.workers.dev`

> **Note**: The D1 database is already created and seeded with countries. The `wrangler.toml` already has the correct database ID.

### 3. Create the first admin user

After the worker is deployed, call the setup endpoint once:

```bash
curl -X POST https://futbolmas-comercial-api.YOUR_SUBDOMAIN.workers.dev/api/setup \
  -H "Content-Type: application/json" \
  -d '{"name":"Your Name","email":"you@futbolmas.org","password":"yourpassword","secret":"change-this-secret"}'
```

> Then change `SETUP_SECRET` in `wrangler.toml` to something private and redeploy.

### 4. Deploy the Frontend (Cloudflare Pages)

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com) → Pages → Create a project
2. Connect your GitHub repo
3. Set build settings:
   - **Framework**: Vite
   - **Build command**: `cd frontend && npm install && npm run build`
   - **Build output directory**: `frontend/dist`
4. Add environment variable:
   - `VITE_API_URL` = `https://futbolmas-comercial-api.YOUR_SUBDOMAIN.workers.dev`
5. Deploy!

---

## Adding Team Members

Use the API to create team users (admin only):

```bash
curl -X POST https://YOUR_WORKER.workers.dev/api/users \
  -H "Content-Type: application/json" \
  -H "x-user-id: 1" \
  -d '{"name":"Maria Garcia","email":"maria@futbolmas.org","password":"password123","role":"team","country_id":1}'
```

**Country IDs:**
| ID | Country |
|----|---------|
| 1  | Perú    |
| 2  | Chile   |
| 3  | México  |
| 4  | España  |
| 5  | Francia |
| 6  | Kenia   |

**Roles:** `admin` (sees all countries) | `team` (sees only their country)

---

## Features

- **Dashboard**: Stage overview + recent activity
- **Leads**: Add/edit companies with auto fit-scoring
- **Pipeline**: Kanban board with stage tracking, notes, follow-up dates
- **Outreach**: AI-generated personalized emails & LinkedIn messages in ES/EN/FR
- **Multi-country**: Each team sees their own leads; admin sees all
- **Bilingual UI**: Toggle ES ↔ EN in the sidebar

---

## Adding New Countries

```bash
curl -X POST https://YOUR_WORKER.workers.dev/api/... 
```

Or directly in Cloudflare D1 dashboard:
```sql
INSERT INTO countries (name, code, language) VALUES ('Argentina', 'AR', 'es');
```
