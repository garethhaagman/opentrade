FROM python:3.13-slim
WORKDIR /app
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

COPY pyproject.toml uv.lock ./
COPY packages/py-shared packages/py-shared
COPY apps/quant apps/quant
COPY apps/strategies/pyproject.toml apps/strategies/pyproject.toml

WORKDIR /app/apps/quant
RUN uv sync --frozen --no-dev --package opentrade-quant

EXPOSE 8001
CMD ["uv", "run", "uvicorn", "opentrade_quant.main:app", "--host", "0.0.0.0", "--port", "8001", "--reload"]
