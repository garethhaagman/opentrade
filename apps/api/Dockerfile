FROM oven/bun:1.3-alpine
WORKDIR /app

COPY package.json bun.lock turbo.json tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY packages/types/package.json packages/types/
COPY packages/config/package.json packages/config/
COPY packages/auth/package.json packages/auth/
COPY packages/db/package.json packages/db/
RUN bun install --frozen-lockfile

COPY apps/api apps/api
COPY packages/types packages/types
COPY packages/config packages/config
COPY packages/auth packages/auth
COPY packages/db packages/db

WORKDIR /app/apps/api
EXPOSE 3000
CMD ["bun", "run", "dev"]
