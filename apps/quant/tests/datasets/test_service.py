from opentrade_quant.datasets.models import DatasetResponse


def test_dataset_response_round_trips_schema() -> None:
    response = DatasetResponse(
        id="ds_test",
        name="satellite-retail-footfall-uk",
        source="s3://opentrade/raw/satellite/",
        schema_def={"store_id": "string"},
        created_at="2026-01-01T00:00:00Z",  # type: ignore[arg-type]
    )
    assert response.schema_def == {"store_id": "string"}
