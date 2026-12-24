# Deploying PrepPilot

- **Backend → Render** (Node/Express + MongoDB Atlas)
- **Frontend → Vercel** (Vite + React SPA)

## Current deployment

| | |
|---|---|
| Frontend (Vercel) | `https://preppilot-frontend-two.vercel.app` |
| Backend (Render) | `https://preppilot-backend-ucb5.onrender.com` |
| Render `FRONTEND_URL` | `https://preppilot-frontend-two.vercel.app` |
| Render `BETTER_AUTH_URL` | `https://preppilot-backend-ucb5.onrender.com` |
| Vercel `VITE_API_URL` | `https://preppilot-backend-ucb5.onrender.com` |
| Google OAuth redirect | `https://preppilot-backend-ucb5.onrender.com/api/auth/callback/google` |
| Stripe webhook | `https://preppilot-backend-ucb5.onrender.com/api/subscription/webhook` |

Local checks that already pass: `frontend` builds (`tsc -b && vite build`), `backend`
starts and connects to Atlas, `/health` responds.

---

## 1. Backend on Render

1. Render dashboard → **New → Web Service** → connect the GitHub repo.
2. Settings:
   | Field | Value |
   |---|---|
   | Root Directory | `backend` |
   | Runtime | Node |
   | Build Command | `npm ci` |
   | Start Command | `npm start` |
   | Health Check Path | `/health` |
3. Or apply the included blueprint instead: `render blueprint apply --file render.yaml`
   (repo must be connected first; `sync: false` secrets will be prompted).

### Required environment variables

| Key | Value |
|---|---|
| `NODE_ENV` | `production` — **mandatory**. Without it Better Auth issues cookies with `SameSite=Lax` / `Secure=false`, which the browser drops on cross-site requests from Vercel, so every request looks logged out. |
| `FRONTEND_URL` | Your Vercel origin, comma-separated if you have preview URLs too: `https://your-app.vercel.app` (first entry is also the Stripe return URL). **This is the only source of allowed origins** — the backend has no hardcoded frontend origin, so CORS rejects the site until this is set. |
| `BETTER_AUTH_URL` | This service's public URL: `https://<service-name>.onrender.com` |
| `MONGODB_URI` | Atlas connection string (Atlas must allow Render's IPs: `0.0.0.0/0`). The string must target the `preppilot` database (path `/preppilot` before the `?`). If the path is missing, `backend/config/constants.js` appends `/preppilot` automatically so data never lands in MongoDB's default `test` database. |
| `JWT_SECRET`, `JWT_EXPIRE` | Random secret (`openssl rand -hex 64`), e.g. `7d` |
| `BETTER_AUTH_SECRET` | Random secret, ≥32 chars (separate from `JWT_SECRET`) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Admin console login (password ≥8 chars) |
| `ADMIN_SECRET_KEY`, `ADMIN_JWT_SECRET` | Random secrets for the admin API |

### Optional (features degrade without them)

| Key | Enables |
|---|---|
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Aptitude tests, roadmaps, career chat, job matching, resume AI — **all AI routes fail without it** |
| `JSEARCH_API_KEY`, `JSEARCH_API_HOST`, `JSEARCH_BASE_URL` | External job feed |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | "Continue with Google" |
| `STRIPE_SECRET_KEY`, `STRIPE_MONTHLY_PRICE_ID`, `STRIPE_YEARLY_PRICE_ID`, `STRIPE_WEBHOOK_SECRET` | Billing |
| `CLOUDINARY_*` | Resume/PDF uploads |
| `JSEARCH_MONTHLY_REQUEST_LIMIT`, `DNS_SERVERS` | Rate limiting / custom DNS |

> `PORT` is injected by Render — do not set it.

---

## 2. Frontend on Vercel

1. **New Project** → import the same repo.
2. Settings:
   | Field | Value |
   |---|---|
   | Root Directory | `frontend` ← **required**, the repo root has no `package.json` |
   | Framework Preset | Vite |
   | Build Command | `npm run build` |
   | Output Directory | `dist` |
3. Settings → Environment Variables → add **before the first deploy**:

   | Key | Value |
   |---|---|
   | `VITE_API_URL` | `https://<service-name>.onrender.com` (no trailing slash) |

   `VITE_API_URL` is inlined into the JS bundle at build time. If it is missing the app
   calls relative `/api`, which resolves to the Vercel domain and 404s. After changing it,
   **redeploy** (env vars are not applied to an existing build).

`frontend/vercel.json` already rewrites every path to `index.html` for client routing.

---

## 3. Third-party callbacks (after both URLs exist)

| Service | Setting |
|---|---|
| Google Cloud Console → Credentials → your OAuth client | Authorized redirect URI: `https://<service-name>.onrender.com/api/auth/callback/google` |
| Stripe → Developers → Webhooks | Endpoint: `https://<service-name>.onrender.com/api/subscription/webhook`, events `checkout.session.completed`, `customer.subscription.created/updated/deleted`. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`. |
| Stripe → Products | `STRIPE_MONTHLY_PRICE_ID` / `STRIPE_YEARLY_PRICE_ID` must be **recurring** price IDs (the values already in `backend/.env` are product IDs `prod_…`, which will not work) |
| Stripe → API keys | `backend/.env` holds an `rk_test_…` **restricted** key. It only works if it was granted permission to create customers, subscriptions and billing portal sessions — otherwise replace it with the `sk_test_…` **secret** key. |

---

## 4. Seed the admin account

From Render → the service → **Shell**:

```bash
npm run seed:admin
```

Idempotent: it only creates the account if `ADMIN_EMAIL` does not exist yet.

---

## 5. Verify

```bash
curl https://<service-name>.onrender.com/health        # 200
curl https://<service-name>.onrender.com/              # 200, API welcome payload
```

Then in the browser: sign up on the Vercel site, reload the page — you must still be
logged in. If you are logged out immediately after signing in, `NODE_ENV` is not
`production` on Render.

---

## Troubleshooting

| Symptom | Cause |
|---|---|
| Login succeeds but you are logged out on reload | `NODE_ENV` ≠ `production` on Render (cookie `SameSite=Lax`) |
| CORS error naming the Vercel origin | `FRONTEND_URL` on Render does not contain the exact Vercel origin. The backend prints a warning at startup when `FRONTEND_URL` has no deployed origin — check the Render logs. |
| Every API call 404s from the deployed site | `VITE_API_URL` unset or set after the build — redeploy |
| Vercel build fails: "Could not find package.json" | Root Directory not set to `frontend` |
| `MongoDB Connection Error` then exit | Atlas IP access list, or wrong `MONGODB_URI` |
| Google sign-in redirect mismatch | Redirect URI not updated to the Render callback |
| Stripe checkout returns 503 | `STRIPE_MONTHLY_PRICE_ID` / `STRIPE_YEARLY_PRICE_ID` missing |
| Render deploy fails on `npm ci` | Lock file out of sync with `package.json` — run `npm install` locally and commit |
| Build fails with a Node version error | `package.json` requires Node `>=22.12` (Vite 8). Pick Node 22+ in Render/Vercel project settings. |
| Free Render instance sleeps | First request after ~15 min idle takes ~30s; upgrade to a paid instance to avoid it |

---

## Security note

`backend/.env` was tracked in commit `9ab572c` and removed in `a36a307`, so its
contents (Atlas password, Stripe secret, Google secret, JWT secrets) remain in git
history. If the repository is or ever becomes public, **rotate every secret** and
consider purging history (`git filter-repo --path backend/.env --invert-paths`).

`.env` files are gitignored and are not in `HEAD`; only `.env.example` is committed.
