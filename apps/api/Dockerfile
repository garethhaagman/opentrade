FROM oven/bun:1.3-alpine
WORKDIR /app

# bun install validates every workspace path declared in the root package.json,
# so every member's package.json must exist on disk even though only apps/api's
# real source is copied below. Keeping this list in sync with the root
# "workspaces" array is the cost of a single bun install across the whole repo
# from one Dockerfile; see docs in each app's own Dockerfile for the same note.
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

COPY apps/api apps/api
COPY packages/types packages/types
COPY packages/config packages/config
COPY packages/auth packages/auth
COPY packages/db packages/db
COPY packages/brokers packages/brokers

WORKDIR /app/apps/api
EXPOSE 3000
CMD ["bun", "run", "dev"]
