FROM oven/bun:1.3-alpine
WORKDIR /app

# See apps/api/Dockerfile for why every workspace member's package.json is
# copied here: bun install validates the full "workspaces" glob in the root
# package.json regardless of which service's real source follows.
COPY package.json bun.lock turbo.json tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
COPY apps/web/package.json apps/web/
COPY apps/mobile/package.json apps/mobile/
COPY packages/types/package.json packages/types/
COPY packages/config/package.json packages/config/
COPY packages/auth/package.json packages/auth/
COPY packages/db/package.json packages/db/
COPY packages/db-clickhouse/package.json packages/db-clickhouse/
COPY packages/brokers/package.json packages/brokers/
COPY packages/api-client/package.json packages/api-client/
COPY packages/eslint-config/package.json packages/eslint-config/
COPY packages/eslint-plugin-api/package.json packages/eslint-plugin-api/
COPY packages/eslint-plugin-ui/package.json packages/eslint-plugin-ui/
COPY infra/package.json infra/
RUN bun install --frozen-lockfile

COPY apps/worker apps/worker
COPY packages/types packages/types
COPY packages/config packages/config
COPY packages/db packages/db
COPY packages/db-clickhouse packages/db-clickhouse
COPY packages/brokers packages/brokers

WORKDIR /app/apps/worker
CMD ["bun", "run", "dev"]
