#!/usr/bin/env bash
set -euo pipefail

# Regenerates opentrade_shared/models.py from openapi.yaml. Never hand-edit
# the output. See plan/standards/monorepo.md "Types and the OpenAPI contract".
cd "$(dirname "$0")/.."

uv run datamodel-codegen \
  --input ../../plan/standards/api/openapi.yaml \
  --input-file-type openapi \
  --output src/opentrade_shared/models.py \
  --output-model-type pydantic_v2.BaseModel \
  --use-schema-description \
  --field-constraints \
  --strict-nullable \
  --target-python-version 3.13 \
  --disable-timestamp

echo "wrote src/opentrade_shared/models.py"
