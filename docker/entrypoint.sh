#!/usr/bin/env bash
set -euo pipefail

# Run database migrations against Neon (or SQLite fallback)
python manage.py migrate --noinput

# Optionally bootstrap the initial Django admin superuser on first deploy.
# Remove DJANGO_SUPERUSER_* env vars from Cloud Run after logging in once.
if [ -n "${DJANGO_SUPERUSER_USERNAME:-}" ] && [ -n "${DJANGO_SUPERUSER_PASSWORD:-}" ]; then
    python - <<'PY'
import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "mysite.settings")
django.setup()

from django.contrib.auth import get_user_model

User = get_user_model()
username = os.environ["DJANGO_SUPERUSER_USERNAME"]
email = os.environ.get("DJANGO_SUPERUSER_EMAIL", "")
password = os.environ["DJANGO_SUPERUSER_PASSWORD"]

if not User.objects.filter(username=username).exists():
    User.objects.create_superuser(username=username, email=email, password=password)
    print(f"Created initial superuser: {username}")
else:
    print(f"Superuser '{username}' already exists, skipping creation.")
PY
fi

# Start Gunicorn using Cloud Run recommended concurrency settings
exec gunicorn \
    --bind "0.0.0.0:${PORT:-8080}" \
    --workers "${GUNICORN_WORKERS:-1}" \
    --threads "${GUNICORN_THREADS:-8}" \
    --timeout 0 \
    --access-logfile - \
    --error-logfile - \
    mysite.wsgi:application
