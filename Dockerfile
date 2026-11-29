FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8080

WORKDIR /app

# Install Python dependencies first for better Docker layer caching
COPY requirements.txt deploy-requirements.txt ./
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r deploy-requirements.txt

# Copy project source
COPY . .

# Generate migrations (if not yet committed) and collect static assets for WhiteNoise
RUN DJANGO_DEBUG=True python manage.py makemigrations myblog myprojects --noinput && \
    DJANGO_DEBUG=True python manage.py collectstatic --noinput && \
    rm -f db.sqlite3 && \
    chmod +x /app/docker/entrypoint.sh

# Run as non-root user
RUN useradd --create-home --shell /bin/bash appuser && \
    chown -R appuser:appuser /app
USER appuser

EXPOSE 8080

ENTRYPOINT ["/app/docker/entrypoint.sh"]
