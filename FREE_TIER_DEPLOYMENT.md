# Zero-Cost Free-Tier Deployment & Cost Verification (`₹0/month`)

This document verifies the exact free-tier hosting architecture for **VyaparLedger (Biz-Stock)** and confirms that **no paid plan, credit card, or paid API is required** to deploy and run the project.

---

## 1. Hosting Architecture & Verified Free-Tier Terms

| Layer | Provider | Plan Selected | Payment Method Required? | Auto-Charges After Limit? | What Happens When Free Quotas Are Exceeded? | Official Documentation |
|---|---|---|---|---|---|---|
| **Frontend** | **Render** | **Static Sites (Free)** | **No** | **No** (without a payment method on file) | Static sites count toward the Hobby workspace monthly bandwidth allowance (5 GB/month). Without a payment method, exceeding workspace bandwidth suspends the service until the next cycle instead of charging. | [Render Static Sites](https://render.com/docs/static-sites) · [Render Pricing](https://render.com/pricing) |
| **Backend API** | **Render** | **Web Services — Free Instance** | **No** | **No** (without a payment method on file) | Allocated **750 free instance hours/month** (512 MB RAM, 0.1 CPU) per workspace. Spins down after **15 minutes of inactivity** (~50s cold-start wake-up). If monthly free hours or workspace bandwidth are exhausted without a card on file, the service is suspended until the next billing cycle. | [Render Free Instances](https://render.com/docs/free) · [Render Pricing](https://render.com/pricing) |
| **Database** | **Neon** | **Free Plan ($0/month)** | **No** | **No** | Includes **1 GB storage/project**, **100 CU-hours/month** compute (up to 2 CU / 8 GB RAM), **5 GB public egress**, and auto-scales to zero after **5 minutes of inactivity**. Exceeding storage or compute limits suspends the project's compute until the next billing cycle or upgrade — never auto-billed. | [Neon Plans & Limits](https://neon.com/docs/introduction/plans) · [Neon Pricing](https://neon.com/pricing) |
| **Source Code** | **GitHub** | **GitHub Free ($0/month)** | **No** | **No** | Unlimited public/private repositories (unlimited collaborators on public repos; up to 3 collaborators on personal private repos). 2,000 Actions minutes/month on private repos (unlimited on public repos). | [GitHub Plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans) |

### Confirmation of Zero Paid Dependencies
- **No paid APIs or libraries:** Uses open-source packages only (`React`, `Vite`, `Recharts`, `Lucide React`, `Express`, `pg`, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`).
- **No paid file storage:** Uploaded files are not written to Render's ephemeral disk.
- **No custom domain:** Uses the free `*.onrender.com` URLs provided by Render.

---

## 2. Step-by-Step Deployment Guide (₹0/month)

### Step A: Create the Free Neon PostgreSQL Database
1. Sign up at [neon.tech](https://neon.tech) using GitHub (no credit card required).
2. Create a new project (e.g., `biz-stock-db`) and select the region closest to your Render region (e.g., Singapore / `ap-southeast-1`).
3. Copy the **Connection String** (`postgresql://user:password@ep-....neon.tech/neondb?sslmode=require`).

### Step B: Deploy the Backend (Render Web Service — Free)
1. Sign up at [render.com](https://render.com) with GitHub.
2. Click **New + → Web Service** and connect `swayam687/Biz-Stock`.
3. Configure:
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** **Free ($0/month)**
4. Add **Environment Variables** in Render Dashboard:
   - `DATABASE_URL` = *(paste your Neon connection string)*
   - `JWT_SECRET` = *(any long random string)*
   - `FRONTEND_URL` = *(update after Step C with your Static Site URL, e.g. `https://biz-stock-web.onrender.com`)*
5. Deploy. On first boot, `backend/src/config/initDb.js` automatically creates all 8 tables in Neon and seeds demo data.

### Step C: Deploy the Frontend (Render Static Site — Free)
1. In Render Dashboard, click **New + → Static Site** and select `swayam687/Biz-Stock`.
2. Configure:
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
3. Add **Environment Variable**:
   - `VITE_API_URL` = `https://<your-backend-service>.onrender.com/api`
4. Deploy, then copy the generated `https://<your-static-site>.onrender.com` URL and set it as `FRONTEND_URL` in your Backend Web Service environment variables.

---

## 3. Monitoring Free-Tier Usage

- **Render Usage:** Open **Render Dashboard → Workspace Settings → Billing / Usage** to monitor monthly **Free Instance Hours** (out of 750h) and **Bandwidth** (out of 5 GB).
- **Neon Usage:** Open **Neon Console → Project → Monitoring / Billing** to monitor **Storage** (out of 1 GB) and **Compute** (out of 100 CU-hours).
- **Cold-Start Behavior:** After 15 minutes of inactivity on Render (and 5 minutes on Neon), the first request wakes both services up in ~30–50 seconds. The frontend displays a cold-start notice automatically during this wait.
