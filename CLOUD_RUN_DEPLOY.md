# Deploying Personal-Website to GCP Cloud Run + Neon via GitHub Actions

This project deploys to **GCP Cloud Run** (serverless, free tier) with **Neon** (free managed PostgreSQL) via **GitHub Actions** (`.github/workflows/deploy.yml`).

Every push to `master`:
1. Runs Django checks, migrations check, `collectstatic`, and tests (`check` job).
2. Builds the Docker image on GitHub Actions (with GHA layer caching), pushes to Artifact Registry, and deploys to Cloud Run (`deploy` job).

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

## Step 2: One-Time GCP Setup (Artifact Registry + GitHub OIDC / WIF)

> If you already have a GCP Workload Identity Pool & Provider from another GitHub Actions project, you can reuse them and only create the Artifact Registry repo + grant IAM roles (or reuse your existing Service Account).

Run these commands once (in Cloud Shell or local `gcloud`):

```bash
export PROJECT_ID="your-gcp-project-id"
export REGION="us-west1"
export GITHUB_REPO="yangjufo/Personal-Website"
export SA_NAME="github-cloudrun-deployer"
export POOL_NAME="github-pool"
export PROVIDER_NAME="github-provider"

gcloud config set project "${PROJECT_ID}"

# 1. Enable required APIs
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  iamcredentials.googleapis.com

# 2. Create Artifact Registry repository (Docker)
gcloud artifacts repositories create personal-website \
  --repository-format=docker \
  --location="${REGION}" \
  --description="Personal Website Docker images"

# 3. Create Service Account & grant minimal deploy roles
gcloud iam service-accounts create "${SA_NAME}" \
  --display-name="GitHub Actions Cloud Run Deployer"

SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"

for ROLE in \
  roles/run.admin \
  roles/artifactregistry.writer \
  roles/iam.serviceAccountUser; do
  gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
    --member="serviceAccount:${SA_EMAIL}" \
    --role="${ROLE}"
done

# 4. Set up Workload Identity Federation (keyless GitHub OIDC)
gcloud iam workload-identity-pools create "${POOL_NAME}" \
  --location="global" \
  --display-name="GitHub Actions Pool"

gcloud iam workload-identity-pools providers create-oidc "${PROVIDER_NAME}" \
  --location="global" \
  --workload-identity-pool="${POOL_NAME}" \
  --display-name="GitHub Provider" \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.actor=assertion.actor,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository=='${GITHUB_REPO}'"

PROJECT_NUMBER=$(gcloud projects describe "${PROJECT_ID}" --format="value(projectNumber)")

gcloud iam service-accounts add-iam-policy-binding "${SA_EMAIL}" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL_NAME}/attribute.repository/${GITHUB_REPO}"

# 5. Print values to paste into GitHub Secrets
echo "GCP_PROJECT_ID=${PROJECT_ID}"
echo "GCP_SERVICE_ACCOUNT=${SA_EMAIL}"
echo "GCP_WIF_PROVIDER=projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL_NAME}/providers/${PROVIDER_NAME}"
```

*(If your other site uses a Service Account JSON key `GCP_SA_KEY` instead of WIF, see the commented `credentials_json` line in `.github/workflows/deploy.yml`.)*

---

## Step 3: Add GitHub Repository Secrets

In GitHub -> **Settings -> Secrets and variables -> Actions -> New repository secret**, add:

| Secret Name | Value |
| :--- | :--- |
| `GCP_PROJECT_ID` | Your GCP Project ID |
| `GCP_SERVICE_ACCOUNT` | `github-cloudrun-deployer@<PROJECT_ID>.iam.gserviceaccount.com` |
| `GCP_WIF_PROVIDER` | Output from Step 2 (`projects/.../providers/github-provider`) |
| `DATABASE_URL` | Your Neon PostgreSQL connection string from Step 1 |
| `DJANGO_SECRET_KEY` | Random 50+ char string (`python3 -c 'import secrets; print(secrets.token_urlsafe(50))'`) |

---

## Step 4: Push to GitHub to Trigger First Deployment

```bash
git add .
git commit -m "Migrate to GCP Cloud Run + Neon with GitHub Actions CI/CD"
git push origin master
```

Watch the **Actions** tab on GitHub — once `check` passes, `deploy` builds the image and deploys to Cloud Run automatically, printing your live `https://personal-website-xxxx.a.run.app` URL.

---

## Step 5: Create Your Initial Django Admin Superuser

Choose either method:

- **Option A (Fastest — from your local machine)**:
  ```bash
  # With a local venv that has requirements.txt installed:
  DATABASE_URL="<your-neon-connection-string>" python manage.py createsuperuser
  ```
- **Option B (Via Cloud Run Console, no local venv needed)**:
  1. In **Cloud Run -> `personal-website` -> Edit & Deploy New Revision**, temporarily add `DJANGO_SUPERUSER_USERNAME`, `DJANGO_SUPERUSER_EMAIL`, and `DJANGO_SUPERUSER_PASSWORD`.
  2. Wait for the revision to start, verify login at `/admin/`, then remove those three env vars.

---

## Step 6: Bind Custom Domain (`jianyang995.com` & `www.jianyang995.com`)

1. Open **GCP Console -> Cloud Run -> Manage Custom Domains -> Add Mapping**.
2. Map **`www.jianyang995.com`** (`CNAME` -> `ghs.googlehosted.com.`) and **`jianyang995.com`** (`A`/`AAAA` records shown by GCP) at your DNS registrar.
3. Cloud Run automatically issues and renews free HTTPS certificates once DNS propagates.

---

## Step 7 (Optional): Keep Artifact Registry Free

In **GCP Console -> Artifact Registry -> `personal-website` -> Edit repository -> Cleanup policies**, add a policy to **Keep most recent versions = `2`** so old Docker images stay well within the 0.5 GB free tier.
