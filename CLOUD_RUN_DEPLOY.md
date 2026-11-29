# Deploying Personal-Website to GCP Cloud Run + Neon via GitHub Actions

This project deploys to **GCP Cloud Run** (serverless, free tier) with **Neon** (free managed PostgreSQL) via **GitHub Actions** (`.github/workflows/deploy.yml`) and **GCP Secret Manager** (so secrets never pass through GitHub).

Every push to `master`:
1. **`check` job**: Runs migrations check, `manage.py check`, `collectstatic`, and Django tests against an ephemeral local SQLite DB using a dummy `DJANGO_SECRET_KEY` (never touches Neon).
2. **`deploy` job**: Builds and pushes the Docker image to Artifact Registry and deploys to Cloud Run, referencing secret **names** from GCP Secret Manager.

---

## Step 1: Create a Free Neon PostgreSQL Database

1. Sign in at <https://neon.tech> and create a new project (e.g. `personal-website`).
2. Recommended region pairing for low latency:
   - **Neon `AWS US West 2 (Oregon)`** + **Cloud Run `us-west1 (Oregon)`**
3. Copy the Neon **Connection string** (pooled URL works fine):
   ```text
   postgresql://neondb_owner:xxxx@ep-xxxx-pooler.us-west-2.aws.neon.tech/neondb?sslmode=require
   ```

---

## Step 2: Store Secrets in GCP Secret Manager (Cloud Shell)

Secrets are prefixed with `personal-website-` so they won't collide with other apps in the same GCP project:

```bash
export PROJECT_ID="project-8dd8ad34-e76e-4d28-866"
export RUNTIME_SA="531254610253-compute@developer.gserviceaccount.com"

gcloud config set project "${PROJECT_ID}"

# 1. Enable Secret Manager API
gcloud services enable secretmanager.googleapis.com

# 2. Create Django SECRET_KEY secret
python3 -c 'import secrets; print(secrets.token_urlsafe(50), end="")' | \
  gcloud secrets create personal-website-django-secret-key \
    --replication-policy="automatic" \
    --data-file=-

# 3. Create Neon DATABASE_URL secret (replace with your real Neon URL)
printf '%s' 'postgresql://neondb_owner:xxxx@ep-xxxx-pooler.us-west-2.aws.neon.tech/neondb?sslmode=require' | \
  gcloud secrets create personal-website-database-url \
    --replication-policy="automatic" \
    --data-file=-

# 4. Grant Cloud Run runtime Service Account permission to read these two secrets
for SECRET in personal-website-django-secret-key personal-website-database-url; do
  gcloud secrets add-iam-policy-binding "${SECRET}" \
    --member="serviceAccount:${RUNTIME_SA}" \
    --role="roles/secretmanager.secretAccessor"
done
```

> **Free tier note**: GCP Secret Manager includes **6 active secret versions** and **10,000 access operations/month** free per billing account. If you ever rotate a secret, disable/destroy old versions to stay within the free tier.

---

## Step 3: Add GitHub Repository Secrets (No Passwords Needed!)

In GitHub -> **Settings -> Secrets and variables -> Actions -> New repository secret**, add only the 3 non-password GCP identifiers:

| Secret Name | Value |
| :--- | :--- |
| `GCP_PROJECT_ID` | `project-8dd8ad34-e76e-4d28-866` |
| `GCP_SERVICE_ACCOUNT` | `github-deployer@project-8dd8ad34-e76e-4d28-866.iam.gserviceaccount.com` |
| `GCP_WIF_PROVIDER` | `projects/531254610253/locations/global/workloadIdentityPools/github-pool/providers/github-provider` |

*(Neither `DJANGO_SECRET_KEY` nor `DATABASE_URL` needs to be stored in GitHub.)*

---

## Step 4: Push to GitHub to Trigger First Deployment

```bash
git add -A
git commit -m "Use GCP Secret Manager in Cloud Run GitHub Actions deploy"
git push origin master
```

Watch the **Actions** tab on GitHub — once `check` passes, `deploy` builds the image and deploys to Cloud Run automatically, printing your live `https://personal-website-xxxx.a.run.app` URL.

---

## Step 5: Create Your Initial Django Admin Superuser

Choose either method:

- **Option A (Via Cloud Run Console)**:
  1. In **Cloud Run -> `personal-website` -> Edit & Deploy New Revision**, temporarily add env vars `DJANGO_SUPERUSER_USERNAME`, `DJANGO_SUPERUSER_EMAIL`, and `DJANGO_SUPERUSER_PASSWORD`.
  2. Deploy, verify login at `/admin/`, then remove those three env vars.
- **Option B (From your local machine)**:
  ```bash
  DATABASE_URL="<your-neon-connection-string>" python manage.py createsuperuser
  ```

---

## Step 6: Bind Custom Domain (`jianyang995.com` & `www.jianyang995.com`)

1. Open **GCP Console -> Cloud Run -> Manage Custom Domains -> Add Mapping**.
2. Map **`www.jianyang995.com`** (`CNAME` -> `ghs.googlehosted.com.`) and **`jianyang995.com`** (`A`/`AAAA` records shown by GCP) at your DNS registrar.
3. Cloud Run automatically issues and renews free HTTPS certificates once DNS propagates.

---

## Step 7 (Optional): Keep Artifact Registry Free

In **GCP Console -> Artifact Registry -> `personal-website` -> Edit repository -> Cleanup policies**, add a policy to **Keep most recent versions = `2`** so old Docker images stay within the 0.5 GB free tier.
