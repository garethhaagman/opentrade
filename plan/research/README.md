# Research

The environment where ideas get explored before they become a `Strategy` class. This is deliberately a thin layer over the same data stores and Python packages everything else uses, not a separate sandbox disconnected from the rest of the system: a notebook that finds something promising should be able to graduate into a real strategy with minimal translation.

| Doc | Contents |
| --- | --- |
| [python-stack.md](./python-stack.md) | uv, ruff, Jupyter setup; how research code relates to `python/backtesting` and `python/strategies` |
| [notebook-workflow.md](./notebook-workflow.md) | How a notebook explores data and graduates into a strategy; what never ships as a notebook |
| [research-api-and-ui.md](./research-api-and-ui.md) | The web app's research surface: data explorer, charting, strategy authoring |
| [visualization.md](./visualization.md) | Charting/plotting conventions for both notebooks and the web app |
