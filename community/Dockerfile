# Built by Dokku from the repository root (dockerfile-path community/Dockerfile).
FROM ghcr.io/astral-sh/uv:0.13.0 AS uv

FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never UV_PROJECT_ENVIRONMENT=/app/.venv \
    PATH="/app/.venv/bin:${PATH}"
COPY --from=uv /uv /bin/
WORKDIR /app
COPY community/pyproject.toml community/uv.lock ./
RUN uv sync --locked --no-dev --no-install-project
COPY community/src ./src
COPY community/layout.toml ./layout.toml
RUN uv sync --locked --no-dev && useradd --system --no-create-home community
USER community
EXPOSE 5000
CMD ["sh", "-c", "exec uvicorn community.main:app --factory --host 0.0.0.0 --port \"${PORT:-5000}\" --no-access-log"]
