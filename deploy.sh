#!/usr/bin/env bash
set -euo pipefail

# Optional manual CLI deployment helper for GCP Cloud Run.
# For automatic CI/CD, connect this GitHub repo directly in Cloud Run Console.
#
# Usage:
#   GCP_PROJECT_ID=your-project-id GCP_REGION=us-west1 ./deploy.sh

SERVICE_NAME="${CLOUD_RUN_SERVICE:-personal-website}"
REGION="${GCP_REGION:-us-west1}"
PROJECT_ID="${GCP_PROJECT_ID:-}"

ARGS=(
    run deploy "${SERVICE_NAME}"
    --source .
    --region "${REGION}"
    --allow-unauthenticated
    --memory 512Mi
    --cpu 1
    --min-instances 0
    --max-instances 3
)

if [ -n "${PROJECT_ID}" ]; then
    ARGS+=(--project "${PROJECT_ID}")
fi

gcloud "${ARGS[@]}"
