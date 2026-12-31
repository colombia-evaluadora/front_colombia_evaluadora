---
paths:
  - ".github/**"
  - "wrangler*.jsonc"
  - "worker/**"
  - "scripts/**"
---

# CI/CD, ramas y deploy (antes CLAUDE.md §9)

```
feature/* ──squash──▶ dev ──merge commit──▶ test ──merge commit──▶ main ──tag v*──▶ producción
                       │                     │
                       └ deploy-dev          └ deploy-test (sin gate de CI)
```

| Workflow | Disparo | Hace |
|---|---|---|
| `ci.yml` | PR / push a **`dev`** únicamente | `tsc -b --noEmit`, `pnpm lint`, `pnpm test`, `pnpm build` |
| `deploy-dev.yml` | CI exitoso por push a `dev` (o manual) | deploy env `dev` del SHA verificado |
| `deploy-test.yml` | push a `test` (o manual) | deploy env `test` — **no hay CI**: lo que se pushee directo a `test` sale sin verificar |
| `release.yml` | tag `v*` (`vX.Y.Z[-pre]`) o manual | deploy env `production` (requiere aprobación de reviewer) |
| `deploy.yml` | reutilizable | escribe `.env` desde el secreto `ENV_FILE`, `pnpm build`, `wrangler deploy --env <env>` (+ `--var API_PROXY_TARGET` si está la variable del environment) |

| Env | Worker | Dominio | Backend |
|---|---|---|---|
| dev | `colombiaevaluadorav2-dev` | `devv2.colombiaevaluadora.com` | MSW |
| test | `colombiaevaluadorav2` (**sin sufijo a propósito**, no renombrar) | `testv2.colombiaevaluadora.com` | backend de test |
| production | `colombiaevaluadorav2-production` | `productionv2.colombiaevaluadora.com` | backend productivo |

- `worker/index.js`: `/api` y `/api/*` se reenvían a `API_PROXY_TARGET` (preservando `Set-Cookie`); el resto va a `env.ASSETS` (SPA). Mismo origen = sin CORS ni mixed content.
- `wrangler.jsonc`: `run_worker_first: ["/api/*"]` es imprescindible (sin él los POST dan 405). Los bloques `env.*` **no heredan** `vars` ni `routes`. **El target debe ser hostname, no IP** (Cloudflare devuelve error 1003).
- Secretos: `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` a nivel repo; `ENV_FILE` por environment (no es confidencial: termina en el bundle). `scripts/setup-environment-secrets.sh <env>` lo carga y valida claves contra `.env.example`.
- Promoción `test → main`: `scripts/promote-test-to-main.sh [--merge] [--take-test]` (simula el merge, abre PR, **nunca squash**). Después: `git checkout main && git pull --ff-only && git tag -a vX.Y.Z -m "..." && git push origin vX.Y.Z`. `dev → test` es PR manual con merge commit.
- Rollback: `wrangler deployments list --name <worker>` + `wrangler rollback <id>`, o re-disparar `release.yml` con un tag anterior.
- Storybook (`wrangler.storybook.jsonc`) se deploya a mano.

### Convenciones
- Commits: `type(scope): descripción corta [taskId]` (`.github/commit_template.md`), ej. `feat(planeador): instrumento de evaluacion propio de la unidad [ae27d3]`.
- PRs: plantilla `.github/pull_request_template.md` (qué cambia, tipo, pantallas afectadas, evidencia, validación, checklist).
- Base de trabajo: ramas desde `dev`. `test` y `main` solo reciben merges.
