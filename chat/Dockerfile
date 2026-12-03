# Built by Dokku from the repository root (dockerfile-path chat/Dockerfile): the site's own build is what it answers from.
FROM node:24-alpine AS site
WORKDIR /site
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM ghcr.io/astral-sh/uv:0.13.0 AS uv

FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never UV_PROJECT_ENVIRONMENT=/app/.venv \
    PATH="/app/.venv/bin:${PATH}"
COPY --from=uv /uv /bin/
WORKDIR /app
COPY chat/pyproject.toml chat/uv.lock ./
RUN uv sync --locked --no-dev --no-install-project
COPY chat/src ./src
RUN uv sync --locked --no-dev
# Both languages' pages are indexed once per image; indexing installs DuckDB's fts extension, which the analyst only loads.
COPY --from=site /site/dist /tmp/site
RUN python -m ask.pages /tmp/site /app/pages && rm -rf /tmp/site
EXPOSE 5000
