# Shakhi — Sabbir & Suraiya Task Website

**Domain:** `https://sabbirsuraiya.xyz`  
**API Domain:** `https://api.sabbirsuraiya.xyz`

Shakhi হলো Husband/Wife private task, public task, dashboard count, polling chat, profile, medical report, notification, Love %, Success % web app.

## Tech Stack

- Frontend: Next.js static export
- Hosting: Cloudflare Pages
- Backend: Rust Cloudflare Worker
- Database: Cloudflare D1 SQLite
- Storage: Cloudflare R2
- Chat: polling system, 3 second por por update

## Fixed Login

```txt
Husband email: Sabbir@sabbirsuraiya.xyz
Wife email:    Suraiya@sabbirsuraiya.xyz
Default pass:  19122918
```

Login korar por `/profile` page theke password change kora jabe.

## Short File Structure

```txt
shakhi/
├─ web/                         # Next.js frontend, Cloudflare Pages
│  ├─ src/app/                   # Pages: public, login, dashboard, task, chat, profile
│  ├─ src/components/            # Reusable UI components
│  ├─ src/lib/                   # API helper and types
│  ├─ .env.example               # API domain mark
│  ├─ package.json
│  └─ wrangler.toml              # Pages output setting
│
├─ api/                         # Rust Cloudflare Worker backend
│  ├─ src/lib.rs                 # Full API code
│  ├─ Cargo.toml
│  └─ wrangler.toml              # D1/R2/domain binding mark
│
├─ db/
│  └─ 0001_init.sql              # D1 database schema + fixed users
│
├─ .github/workflows/
│  └─ deploy-api.yml             # Optional GitHub Actions auto deploy for API
│
├─ .gitignore
└─ README.md
```

## Domain Mark — Change korte hole ei files

Already `sabbirsuraiya.xyz` bosano ache.

```txt
api/wrangler.toml
Line: route pattern = api.sabbirsuraiya.xyz/*
Line: zone_name = sabbirsuraiya.xyz

api/src/lib.rs
Line: FRONTEND_ORIGIN = https://sabbirsuraiya.xyz
Line: public file URL = https://api.sabbirsuraiya.xyz/files/public/...

web/.env.example
Line: NEXT_PUBLIC_API_BASE=https://api.sabbirsuraiya.xyz

web/src/lib/api.ts
Line: fallback API base = https://api.sabbirsuraiya.xyz

db/0001_init.sql
Line: fixed email = Sabbir@sabbirsuraiya.xyz and Suraiya@sabbirsuraiya.xyz
```

## 1) GitHub-e Push

Root folder-e thako, tarpor:

```bash
git init
git add .
git commit -m "Initial Shakhi app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/shakhi.git
git push -u origin main
```

`YOUR_USERNAME` and repo name nijer moto change korba.

## 2) Cloudflare Zone Setup

Cloudflare Dashboard → Websites → Add site → `sabbirsuraiya.xyz` add koro.

Registrar theke nameserver Cloudflare-er nameserver diye replace koro.

## 3) Wrangler Login

Computer terminal-e:

```bash
npm install -g wrangler
wrangler login
```

## 4) D1 Database Create

Root folder theke:

```bash
wrangler d1 create shakhi-db
```

Output-e `database_id` ashbe. Copy kore ei file-e bosao:

```txt
api/wrangler.toml
```

Ei part:

```toml
[[d1_databases]]
binding = "DB"
database_name = "shakhi-db"
database_id = "YOUR_D1_DATABASE_ID_HERE"
```

`YOUR_D1_DATABASE_ID_HERE` er jaygay original database id bosao.

## 5) D1 Table Create / Migration Apply

Root folder theke:

```bash
wrangler d1 execute shakhi-db --remote --file=db/0001_init.sql
```

Eta users, sessions, tasks, task_images, chat_messages, notifications, profiles, profile_files table create korbe.

## 6) R2 Bucket Create

```bash
wrangler r2 bucket create shakhi-public
wrangler r2 bucket create shakhi-private
```

Use:

```txt
shakhi-public  = public task image
shakhi-private = profile file, medical report, private documents
```

## 7) API Worker Deploy

```bash
cd api
rustup target add wasm32-unknown-unknown
wrangler deploy
```

Deploy success hole API test:

```bash
curl https://api.sabbirsuraiya.xyz/health
```

Expected:

```json
{"ok":true,"app":"Shakhi API"}
```

## 8) Frontend Local Env

```bash
cd ../web
cp .env.example .env.local
```

`.env.local` file-e thakbe:

```txt
NEXT_PUBLIC_API_BASE=https://api.sabbirsuraiya.xyz
```

## 9) Frontend Deploy — Cloudflare Pages GitHub Connect

Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git → GitHub repo select.

Build settings:

```txt
Project name: shakhi-web
Root directory: web
Framework preset: Next.js
Build command: npm run build
Build output directory: out
Environment variable:
NEXT_PUBLIC_API_BASE = https://api.sabbirsuraiya.xyz
```

Then Deploy.

## 10) Main Domain Connect

Cloudflare Pages → shakhi-web → Custom domains → Add custom domain:

```txt
sabbirsuraiya.xyz
```

API Worker route already in:

```txt
api/wrangler.toml
api.sabbirsuraiya.xyz/*
```

## 11) Optional GitHub Actions API Auto Deploy

File already added:

```txt
.github/workflows/deploy-api.yml
```

GitHub repo → Settings → Secrets and variables → Actions → New repository secret:

```txt
CLOUDFLARE_API_TOKEN
CLOUDFLARE_ACCOUNT_ID
```

Then future `api/` folder push korle Worker deploy hobe.

## Dashboard Count Logic

Dashboard নিজের দেওয়া task count করে না. Partner amar jonno je task dise, main count oita.

```txt
Total Task          = partner amar jonno joto task dise
Complete Task       = amar assigned task jeta creator accept korse
This Month Task     = ei month amar jonno assigned task
This Month Complete = ei month amar accepted completed task
Cancel Task         = ami je task diyechi, partner cancel korle amar dashboard-e count hobe
Uncomplete Task     = amar assigned pending/completion_requested task
```

Task page filter:

```txt
My Task          = amar jonno assigned task
Partner Task     = ami partner-ke diyechi
Complete         = amar completed task
Uncomplete       = amar pending/completion_requested task
Partner Cancel   = partner amar dewa task cancel korse
My Cancel        = ami partner-er task cancel korsilam
Public           = public task
```

## Love % Formula

Last 30 days completed task count nibe.

Example:

```txt
Husband complete = 10
Wife complete    = 11
Highest          = 11
Divider          = 12
Husband love     = ceil(10 * 100 / 12) = 84%
Wife love        = ceil(11 * 100 / 12) = 92%
```

Max 100%.

## Important Note

Ei app two-person private MVP. Real production-e aro strong security lagbe:

- Argon2/bcrypt password hash
- rate limit
- email OTP/password reset
- better file type validation
- WebSocket/Durable Object for true live chat
