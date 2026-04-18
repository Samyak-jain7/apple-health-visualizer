FROM node:20-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.11-slim AS backend
WORKDIR /app
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/app ./app/

FROM python:3.11-alpine
RUN apk add --no-cache nginx sqlite-libs
RUN pip install --no-cache-dir fastapi uvicorn pydantic python-multipart httpx

# Create required directories with proper permissions
RUN mkdir -p /var/lib/nginx/logs /var/lib/nginx/tmp/client_body /var/www/api /data_db && \
    chown -R root:root /var/lib/nginx /var/www /data_db && \
    chmod -R 777 /var/lib/nginx /var/www /data_db

COPY --from=frontend /app/frontend/dist /var/www/html
COPY --from=backend /app/app /var/www/api/app

RUN echo 'server {' > /etc/nginx/http.d/default.conf && \
    echo '    listen 80;' >> /etc/nginx/http.d/default.conf && \
    echo '    root /var/www/html;' >> /etc/nginx/http.d/default.conf && \
    echo '    index index.html;' >> /etc/nginx/http.d/default.conf && \
    echo '    location /api/ {' >> /etc/nginx/http.d/default.conf && \
    echo '        proxy_pass http://localhost:8000;' >> /etc/nginx/http.d/default.conf && \
    echo '        proxy_set_header Host $host;' >> /etc/nginx/http.d/default.conf && \
    echo '        proxy_set_header X-Real-IP $remote_addr;' >> /etc/nginx/http.d/default.conf && \
    echo '    }' >> /etc/nginx/http.d/default.conf && \
    echo '    location / {' >> /etc/nginx/http.d/default.conf && \
    echo '        try_files $uri $uri/ /index.html;' >> /etc/nginx/http.d/default.conf && \
    echo '    }' >> /etc/nginx/http.d/default.conf && \
    echo '}' >> /etc/nginx/http.d/default.conf

EXPOSE 80
CMD ["sh", "-c", "cd /var/www/api && mkdir -p /data_db && DATA_DIR=/apple_health_export DB_PATH=/data_db/health.db uvicorn app.main:app --host 0.0.0.0 --port 8000 & sleep 10 && nginx -g 'daemon off;'"]