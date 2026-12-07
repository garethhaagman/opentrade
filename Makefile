.PHONY: dev data-up down migrate build lint lint-py format format-py typecheck typecheck-py test test-py openapi-export py-shared-generate observability-up

## Full local stack (postgres, redis, minio, arcticdb, temporal, api, worker, quant, web)
dev:
	docker compose up --build

## Only the stateful data layer, for quant/research work without the full app stack
data-up:
	docker compose up postgres redis minio arcticdb

down:
	docker compose down

## Apply Postgres migrations (application schema + Better Auth schema)
migrate:
	bun run --cwd packages/db migrate
	bun run --cwd packages/auth migrate

build:
	bun run build

lint:
	bun run lint

lint-py:
	uv run --all-packages ruff check .

format:
	bun run format

format-py:
	uv run --all-packages ruff format .

typecheck:
	bun run typecheck

typecheck-py:
	uv run --all-packages pyright

test:
	bun run test

## Each Python app runs its own pytest process so one app's tests never
## collide on module names with another's.
test-py:
	for app in quant strategies; do \
		echo "== apps/$$app =="; \
		(cd apps/$$app && uv run pytest) || exit 1; \
	done

## Regenerate openapi.yaml from the NestJS API's decorators
openapi-export:
	bun run openapi:export

## Regenerate packages/py-shared's Pydantic models from openapi.yaml
py-shared-generate:
	bash packages/py-shared/scripts/generate.sh

observability-up:
	docker compose --profile observability up -d
