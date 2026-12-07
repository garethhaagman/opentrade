from opentrade_quant.pipelines.models import PipelineRunResponse


def test_pipeline_run_response_accepts_queued_status() -> None:
    response = PipelineRunResponse(
        id="run_test",
        source="market_data_vendor_x",
        status="queued",
        started_at="2026-01-01T00:00:00Z",  # type: ignore[arg-type]
        completed_at=None,
        error=None,
    )
    assert response.status == "queued"
