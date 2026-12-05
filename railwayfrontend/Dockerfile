# syntax=docker/dockerfile:1
# Build context: папка railwayfrontend

# ---------- build ----------
FROM node:22-alpine AS build
WORKDIR /app

# Спочатку лише package*.json, щоб шар з npm ci кешувався між збірками
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
# Адреса бекенду для браузера. /api — той самий origin, nginx проксує на бекенд.
ARG VITE_SERVER_URL=/api
ENV VITE_SERVER_URL=$VITE_SERVER_URL
# AI-помічник в інтерфейсі: за замовчуванням увімкнений, false — приховати
ARG VITE_AI_ASSISTANT_ENABLED=true
ENV VITE_AI_ASSISTANT_ENABLED=$VITE_AI_ASSISTANT_ENABLED
RUN npm run build

# ---------- runtime ----------
FROM nginx:1.27-alpine AS runtime

# Шаблон обробляється envsubst при старті контейнера (підставляються BACKEND_URL і AGENT_URL)
COPY docker/nginx/default.conf.template /etc/nginx/templates/default.conf.template
ENV BACKEND_URL=http://backend:8080 \
    AGENT_URL=http://agent:8000

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
