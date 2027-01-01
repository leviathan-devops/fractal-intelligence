# System One (:8090) Headless Decision Kernel & JESL/Aether Boilerplates

Runs the local `127.0.0.1:8090/v1/systemone` headless decision server (`noul`/`choice`/`score`, 0 output tokens).

## Quick Start
```bash
export GEMINI_API_KEY="<your-key>"
python3 systemone_api_proxy.py --host 127.0.0.1 --port 8090 --backend gemini-decisions --model gemini-decision-2
```
Supports `--backend gemini-decisions`, `cloudflare`, `typesafe`, or OpenAI-compatible endpoints.
Also includes `boilerplates/jesl-judge-card/` and `boilerplates/aether-circuit-board/`.
