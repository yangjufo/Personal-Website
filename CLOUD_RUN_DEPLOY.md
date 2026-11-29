# Deploying Personal-Website to GCP Cloud Run + Neon PostgreSQL

This guide walks through deploying the site to **GCP Cloud Run** (serverless containers, free tier) with **Neon** (free managed PostgreSQL), automatic **GitHub CI/CD**, and custom domain HTTPS (`jianyang995.com` / `www.jianyang995.com`).

---

## Step 1: Create a Free Neon PostgreSQL Database

1. Sign in at <https://neon.tech> and create a new project (e.g. `personal-website`).
2. Choose a region close to your Cloud Run region for lowest latency:
   - Recommended pairing: **Neon `AWS US West 2 (Oregon)`** + **Cloud Run `us-west1 (Oregon)`**
   - Or: **Neon `AWS US East 1 (N. Virginia)`** + **Cloud Run `us-east1 (South Carolina)`**
3. On the Neon dashboard, click **Connect** and copy the **Connection string** (pooled connection URL is fine), e.g.:
   ```text
   postgresql://neondb_owner:xxxx@ep-xxxx-pooler.us-west-2.aws.neon.tech/neondb?sslmode=require
   ```

---

## Step 2: Push Code to GitHub

Commit and push the updated repo (including `Dockerfile`, `docker/entrypoint.sh`, `requirements.txt`, and `mysite/settings.py`) to `master`:

```bash
git add .
git commit -m "Migrate to GCP Cloud Run + Neon PostgreSQL"
git push origin master
```

---

## Step 3: Create Cloud Run Service with Native GitHub CI/CD

1. Open **GCP Console -> Cloud Run -> Create service** (enable the Cloud Run & Cloud Build APIs if prompted).
2. Select **Continuously deploy from a repository (source or function)** -> click **Set up with Cloud Build**:
   - Provider: **GitHub** (authorize and select `yangjufo/Personal-Website`)
   - Branch: `^master$`
   - Build Type: **Dockerfile** (Source location: `/Dockerfile`)
3. Service settings:
   - **Service name**: `personal-website`
   - **Region**: `us-west1` (Tier-1 free pricing + supports custom domain mappings)
   - **Authentication**: **Allow unauthenticated invocations**
   - **Container, Networking, Security -> Resources**:
     - Memory: `512 MiB`, CPU: `1`
     - Min instances: `0`, Max instances: `3`
4. **Variables & Secrets -> Environment Variables** (add these):
   - `DJANGO_SECRET_KEY`: generate a random 50+ char string (e.g. `python3 -c 'import secrets; print(secrets.token_urlsafe(50))'`)
   - `DJANGO_DEBUG`: `False`
   - `DATABASE_URL`: paste your Neon connection string from Step 1
   - *(One-time, for creating your first admin account)*:
     - `DJANGO_SUPERUSER_USERNAME`: e.g. `admin`
     - `DJANGO_SUPERUSER_EMAIL`: e.g. `yangjufo@gmail.com`
     - `DJANGO_SUPERUSER_PASSWORD`: your strong initial password
5. Click **Create**. Cloud Build will build the Docker image and deploy it automatically.
   - Open the generated `https://personal-website-xxxx.a.run.app/` URL and verify `/admin/` login works!
   - **Important**: After logging into `/admin/` once, remove the three `DJANGO_SUPERUSER_*` environment variables in Cloud Run (**Edit & Deploy New Revision**).

From now on, **every `git push` to `master` automatically triggers Cloud Build and deploys a new revision with zero downtime**.

---

## Step 4: Bind Custom Domain (`jianyang995.com` & `www.jianyang995.com`)

1. In **GCP Console -> Cloud Run -> Manage Custom Domains -> Add Mapping**:
   - Select service `personal-website`
   - First verify ownership of `jianyang995.com` (Google Search Console TXT record if not already verified).
   - Add mapping for **`www.jianyang995.com`** -> Cloud Run will display a `CNAME` record (`ghs.googlehosted.com.`).
   - Add mapping for **`jianyang995.com`** -> Cloud Run will display `A` and `AAAA` records.
2. Add those DNS records at your domain registrar.
3. Wait 5–30 minutes for DNS propagation; Cloud Run automatically provisions and renews free HTTPS certificates for both domains.

---

## Step 5 (Optional): Keep Artifact Registry Within the Free Tier

Each push creates a new Docker image in GCP Artifact Registry (0.5 GB free/month). Set an automatic cleanup policy so old images are pruned:
1. Open **GCP Console -> Artifact Registry -> Repositories -> `cloud-run-source-deploy`**.
2. Click **Edit repository -> Cleanup policies -> Add cleanup policy**:
   - Keep most recent versions: **Keep count = `2`** (deletes older images automatically).
