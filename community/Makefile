# The community bot: make check before a commit; make run needs DISCORD_TOKEN and DISCORD_GUILD in the environment
# and changes the real server.
.PHONY: run test lint format types check image

run:
	uv run --locked uvicorn community.main:app --factory --port 5000

test:
	uv run --locked pytest -q

lint:
	uv run --locked ruff check

format:
	uv run --locked ruff format --check

types:
	uv run --locked pyright

check: lint format types test

image:
	docker build -f Dockerfile -t datenwissenschaften-community ..
