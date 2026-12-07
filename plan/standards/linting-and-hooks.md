# Linting, formatting, and git hooks

Covers the exact tool setup for both the TypeScript side (`apps/{api,worker,web,mobile}`, `packages/*`) and the Python side (`apps/{etl,research,backtesting,strategies}`), plus the Husky-managed git hooks that enforce both at commit time. This is a specification for what to configure, not yet-configured files; see [../product/roadmap.md](../product/roadmap.md) Phase 0 for when this gets built.

## TypeScript: Biome + ESLint + knip

| Tool | Role | Config location |
| --- | --- | --- |
| **Biome** | Primary lint + format for everything generic (formatting, import sorting, common correctness rules) | `biome.json` at repo root, inherited by every app/package |
| **ESLint** | Only for the architectural rules Biome can't express: `@opentrade/eslint-plugin-api` (`require-permission`, `no-bare-error-throw`, `no-float-money`, `no-numeric-id`), `@opentrade/eslint-plugin-ui` | `.eslintrc.cjs` at root, extending `packages/eslint-config`; scoped to `apps/api/src`, `apps/web/src` where the custom plugins apply |
| **knip** | Unused files/exports/dependencies across the whole TS workspace | `knip.json` at root |
| **tsc** | Type checking, not lint, but run in the same CI step grouping | `tsconfig.base.json` + per-package `tsconfig.json`, `tsc --noEmit` |

Root `package.json` scripts: `lint` (Biome check + ESLint), `format` (Biome write), `typecheck` (`turbo run typecheck`), each runnable per-package via Turborepo's filtering (`turbo run lint --filter=@opentrade/api`).

## Python: ruff + pyright

| Tool | Role | Config location |
| --- | --- | --- |
| **ruff** | Lint + format (replaces flake8/isort/black/pyupgrade) | `[tool.ruff]` in root `pyproject.toml`, inherited by every `apps/{etl,research,backtesting,strategies}` subpackage |
| **pyright** | Type checking | `pyrightconfig.json` at root, or `[tool.pyright]` in root `pyproject.toml` |

Per-app scripts (via `uv run`, wired into the root `Makefile` as `make lint-py`, `make format-py`, `make typecheck-py`): `uv run ruff check .`, `uv run ruff format .`, `uv run pyright`.

## Husky: git hooks

Husky manages hooks from the TS side (`package.json`'s `prepare` script runs `husky`), since it's the natural place given the root workspace is `bun`-managed; it drives both TS and Python checks, there's no need for a second, Python-native hook manager (e.g. `pre-commit`) running alongside it.

```text
.husky/
├── pre-commit       # lint-staged: format + lint only the staged files, both languages
├── commit-msg        # conventional-commit message check (see ../../.claude/skills/create-pr)
└── pre-push            # full typecheck + fast test suite, both languages; slower, runs less often
```

### `pre-commit`

Driven by `lint-staged`, configured in root `package.json`:

```json
{
  "lint-staged": {
    "*.{ts,tsx}": ["biome check --write", "eslint --fix"],
    "*.py": ["uv run ruff check --fix", "uv run ruff format"],
    "*.{json,md,yaml}": ["biome check --write"]
  }
}
```

Scoped to staged files only (not the whole repo) so commits stay fast regardless of repo size. Python files route through `uv run` so the correct per-app virtualenv's ruff version is used, not a global install.

### `commit-msg`

Enforces conventional-commit-style titles, consistent with [create-pr skill](../../.claude/skills/create-pr/SKILL.md)'s commit message conventions, via `commitlint` with a conventional-commit config.

### `pre-push`

Runs `turbo run typecheck` (TS) and `make typecheck-py` (Python), plus each side's fast/unit test tier (not the full integration suite, which stays CI-only given it needs real Postgres/ArcticDB/Temporal fixtures). This is the last local gate before code reaches CI; it should catch the large majority of CI failures without taking long enough to discourage pushing often.

## What CI re-checks regardless

Hooks are a fast local gate, not the enforcement mechanism of record: CI re-runs the full lint/format/typecheck/test suite on every PR regardless of what hooks did locally (hooks can be bypassed with `--no-verify`, intentionally or not), matrixed per [python-standards.md](./python-standards.md)'s "don't make `backtesting`'s tests wait on `etl`'s" principle, and per Turborepo's task graph on the TS side.
