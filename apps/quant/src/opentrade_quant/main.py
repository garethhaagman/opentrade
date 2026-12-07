from fastapi import FastAPI

from opentrade_quant.backtests.routes import router as backtests_router
from opentrade_quant.datasets.routes import router as datasets_router
from opentrade_quant.pipelines.routes import router as pipelines_router

app = FastAPI(
    title="opentrade-quant",
    description=(
        "Internal service-to-service API: data ingestion pipelines, research data/dataset "
        "queries, and backtest execution. One process, three domain routers; see "
        "plan/standards/fastapi-service-structure.md for the directory-per-domain convention "
        "each router follows internally."
    ),
)

# Every domain router is included here, once. No domain reaches into another's routes.py.
app.include_router(pipelines_router)
app.include_router(datasets_router)
app.include_router(backtests_router)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
