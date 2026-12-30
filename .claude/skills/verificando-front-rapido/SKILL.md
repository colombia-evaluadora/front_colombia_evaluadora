---
name: verificando-front-rapido
description: >-
  Escalera de verificación del front de coleval para no esperar minutos por cada edición: qué
  correr mientras se escribe (oxlint del fichero, test relacionado), qué una vez por fase y en
  segundo plano (tsc -b), y qué solo antes del PR (suite completa). Usar antes de correr tests,
  tsc, build o Storybook, y al dar una tarea del front por terminada.
---

# Verificar sin perder tiempo

Sin verificación visual (ni Storybook ni navegador) salvo que el usuario la pida: valen
`oxlint`, `tsc` y los tests de lo tocado.

| Cuándo | Qué | Cómo |
|---|---|---|
| Tras editar un fichero | lint del fichero | `pnpm exec oxlint <fichero>` |
| Tras editar lógica con test | test relacionado | `pnpm test:related <ficheros>` (o `pnpm test <ruta>.test.ts`) |
| Fin de una fase (API → listado → formulario → …) | tipos | `pnpm typecheck` con `run_in_background` (una vez por fase, no por edición) |
| Antes de dar por terminado | lo tocado + tipos + calidad React | `pnpm test:changed` + `pnpm typecheck` + `pnpm exec oxlint <tocados>` + `pnpm doctor:changed` (~10-30 s, en segundo plano) |
| Antes del PR | suite entera, una vez | `pnpm test` en segundo plano. El CI corre solo lo relacionado con el diff: `pnpm fe test --plan` dice qué |

Reglas:
- **No correr `pnpm build`, `test-storybook` ni `test:e2e*`** para verificar un cambio.
- `pnpm doctor:changed` (React Doctor sobre lo que difiere de `origin/dev`): los **errores nuevos** se
  corrigen antes de cerrar (son los que impiden al React Compiler optimizar); los warnings nuevos, si
  cuestan poco. No se corrigen avisos de líneas que no tocaste (el repo trae ~1.200 de base). El CI
  repite lo mismo en el PR (`react-doctor.yml`, informativo).
- `route-menu-ownership.test.ts` (importa el router entero) solo se espera si añadiste o moviste
  una ruta de `/app`; entonces la ruta va en `ROUTE_OWNERS`.
- `tsc -b` tarda del orden de 1-2 minutos: en segundo plano, y mientras tanto sigue con otra
  cosa. No lo repitas sin haber editado tipos.
- Varios `Read`/`Grep` independientes van en el mismo mensaje.
- Un error previo del repo (`tsc` ya fallaba antes) se nombra, no se arregla de paso.
- Lo que reportó un subagente no es evidencia: la principal corre el lint/tipos/tests y lee el diff.
- Si falla un test o `tsc`, dar el comando y el error exacto, no «falla algo».
