# The booking service: make check before a commit; make run needs the CALDAV_*, BOOK_HOST_TOKEN and TRUSTED_PROXY_IPS
# variables of README.md's "Booking" section in the environment.
.PHONY: run test lint format types check image

run:
	uv run --locked uvicorn book.main:app --factory --port 5000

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
	docker build -f Dockerfile -t datenwissenschaften-book ..
