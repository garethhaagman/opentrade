FROM oven/bun:1.3-alpine
WORKDIR /app

COPY package.json bun.lock turbo.json tsconfig.base.json ./
COPY apps/web/package.json apps/web/
COPY packages/types/package.json packages/types/
RUN bun install --frozen-lockfile

COPY apps/web apps/web
COPY packages/types packages/types

WORKDIR /app/apps/web
EXPOSE 5173
CMD ["bun", "run", "dev", "--host"]
