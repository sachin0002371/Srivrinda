# Sri Vrinda — Deployment Guide

This project is a **single Next.js full-stack app** — the storefront and the backend (API routes) live together, so the whole site deploys to **Vercel in one go**. You do NOT need a separate VPS backend. SQLite is the only local-dev-only piece — switch it to Postgres as described below.

---

## 1 · Deploy to Vercel (full stack)

1. Push this repo to GitHub / GitLab.
2. On [vercel.com](https://vercel.com) → **Add New → Project** → import the repo. Framework is auto-detected (Next.js). No build overrides needed.
3. Create a Postgres database (any of these is fine):
   - **Vercel Postgres** (Storage tab → Create Database → Postgres), or
   - **Neon** ([neon.tech](https://neon.tech), generous free tier), or
   - **Supabase**
4. **Switch Prisma to Postgres** (2-line change):
   - `prisma/schema.prisma` → `provider = "postgresql"`
   - Create the tables: `DATABASE_URL=<your-postgres-url> bunx prisma db push`
5. **Seed demo data** (optional):
   `DATABASE_URL=<url> bun prisma/seed.ts` — or start fresh from the admin panel.
6. On Vercel → **Settings → Environment Variables**, add:

   | Key | Value |
   |---|---|
   | `DATABASE_URL` | your Postgres connection string (use the non-pooled URL for migrations, pooled for runtime — see notes) |
   | `AUTH_SECRET` | long random string (`openssl rand -hex 32`) |
   | `NEXT_PUBLIC_SITE_URL` | `https://your-domain.vercel.app` or custom domain |
   | `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | from Razorpay dashboard (below) |
   | `R2_*` (5 keys) | from Cloudflare R2 (below) |
   | `NEXT_PUBLIC_RAZORPAY_KEY_ID` | same as RAZORPAY_KEY_ID |

7. **Deploy.** After the first deploy, your admin login: `admin@srivrinda.com / Admin@123` (change the password from **Admin → Team** immediately).

> **Local dev stays on SQLite** — just keep the local `.env` with `DATABASE_URL=file:...` and don't commit the Postgres URL. The Prisma `provider` field supports env switching too: `provider = env(DB_PROVIDER)` with `DB_PROVIDER=sqlite` locally and `postgresql` on Vercel (set as an env var), if you prefer one schema file for both.

---

## 2 · Razorpay (payments)

1. [dashboard.razorpay.com](https://dashboard.razorpay.com) → **Account & Settings → API Keys → Generate Test Key** (later a Live key).
2. Copy `Key Id` and `Key Secret` into Vercel env vars `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`.
3. That's it — checkout automatically switches from demo mode to the real Razorpay checkout (UPI / cards / net banking / wallets). Verification (HMAC signature check) is already implemented server-side in `/api/payment/verify`.
4. For Live mode: switch **Settings → API Keys** to production keys and complete KYC. Test flow uses ₹1 transactions on the test key.

---

## 3 · Cloudflare R2 — product images on your own CDN subdomain

1. [dash.cloudflare.com](https://dash.cloudflare.com) → **R2 Object Storage → Create bucket** → name it e.g. `srivrinda-media`.
2. Bucket → **Public Access → Connect domain**: enter `cdn.yourdomain.com` (your domain must be on Cloudflare DNS — free plan works). R2 auto-provisions the subdomain as a CDN in front of the bucket.
3. Create API credentials: **R2 → Manage API Tokens → Create API Token** → permission *Object Read & Write*, scope = your bucket. Note the **Access Key ID**, **Secret Access Key**, and your **Account ID** (R2 overview page).
4. Add env vars on Vercel:

   | Key | Example |
   |---|---|
   | `R2_ACCOUNT_ID` | `a1b2c3...` |
   | `R2_ACCESS_KEY_ID` | token access key |
   | `R2_SECRET_ACCESS_KEY` | token secret |
   | `R2_BUCKET` | `srivrinda-media` |
   | `R2_PUBLIC_URL` | `https://cdn.yourdomain.com` |

5. Redeploy. Admin → Products → Add Product now uploads images straight to R2 and returns URLs served from `cdn.yourdomain.com` with immutable cache headers. The Settings page in the admin panel shows the live integration status.

> Without these vars the app stores uploads in `public/uploads` — fine for local development only (Vercel's filesystem is ephemeral), so configure R2 before going live.

---

## 4 · Post-deploy checklist

- [ ] Sign in as admin → **Team** → change the default admin password
- [ ] **Settings** → update store name / support email / phone / WhatsApp / announcement
- [ ] Add your first real categories & products (or seed demo data)
- [ ] Place one ₹1 Razorpay test order end-to-end
- [ ] Cloudflare: enable "Always Use HTTPS" + Brotli for the `cdn.` subdomain
- [ ] Custom domain: Vercel → Domains → add `yourdomain.com` (site must serve from root; `/` is the storefront)
- [ ] Download the site's own source anytime from the **footer → "Source Code"** link or Admin → Settings → Download

---

## 5 · Alternative: self-host (VPS)

If you ever prefer your own VPS (nginx/Node instead of Vercel):

```bash
git clone <repo> && cd srivrinda
bun install
cp .env.example .env   # fill DATABASE_URL, AUTH_SECRET, RAZORPAY_*, R2_*
bunx prisma db push
bun run build && bun run start   # listens on 3000 — put nginx (or Caddy) in front with TLS
```

The app is a standard Next.js server — `pm2`/`systemd` can supervise it. Image uploads go to R2 regardless of host, so a 1GB VPS is plenty.
