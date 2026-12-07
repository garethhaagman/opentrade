FROM oven/bun:1.3-alpine
WORKDIR /app

COPY package.json bun.lock turbo.json tsconfig.base.json ./
COPY packages/db/package.json packages/db/
COPY packages/config/package.json packages/config/
RUN bun install --frozen-lockfile

COPY packages/db packages/db
COPY packages/config packages/config

WORKDIR /app/packages/db
CMD ["bun", "run", "migrate"]
