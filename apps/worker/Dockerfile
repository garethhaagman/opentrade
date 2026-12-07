FROM oven/bun:1.3-alpine
WORKDIR /app

COPY package.json bun.lock turbo.json tsconfig.base.json ./
COPY apps/worker/package.json apps/worker/
COPY packages/types/package.json packages/types/
COPY packages/config/package.json packages/config/
COPY packages/db/package.json packages/db/
RUN bun install --frozen-lockfile

COPY apps/worker apps/worker
COPY packages/types packages/types
COPY packages/config packages/config
COPY packages/db packages/db

WORKDIR /app/apps/worker
CMD ["bun", "run", "dev"]
