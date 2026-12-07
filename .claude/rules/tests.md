---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "vite.config.ts"
---

# Tests: rápidos y de lo tocado

- Unitarios en `node`, junto al fichero (`foo.ts` → `foo.test.ts`). Si necesitan DOM:
  `// @vitest-environment jsdom` en la primera línea, sin cambiar el entorno del proyecto.
- **Mientras iteras corre solo lo tocado:** `pnpm test:related <ficheros>` (vitest `related`:
  el test y los que importan esos ficheros) o `pnpm test src/ruta/foo.test.ts`. La suite entera
  y `tsc -b` van **una vez por fase y en segundo plano**, y completas antes del PR.
- **`route-menu-ownership.test.ts` importa el router entero** y es el test más pesado. Solo
  hace falta cuando se añade o mueve una ruta de `/app`: entonces la ruta va en `ROUTE_OWNERS`
  con el dueño de menú de sus vecinas; si no, falla el job `test` del CI.
- Los tests de `src/mocks/handlers` usan `setupServer` (`msw/node`) y faker con seed: no
  dependen del orden ni de la red. Un test que lo necesite está mal escrito.
- Nunca `test-storybook`, `test:e2e*` ni el proyecto `storybook` de vitest para verificar un
  cambio: necesitan navegadores, no corren en CI (e2e) o tardan minutos.
- No bajar un test para que pase: si falla por un cambio de comportamiento, se dice cuál.

## Detalle recuperado de CLAUDE.md §1

- Vitest tiene dos proyectos en `vite.config.ts`: `unit` (entorno `node`, `src/**/*.test.{ts,tsx}`, sin stories) y `storybook` (browser mode, Playwright Chromium). `pnpm test` corre solo `unit`; el job `test` del CI también.
- Un test puntual: `pnpm test src/ruta/al/archivo.test.ts` o `pnpm test -t "<nombre>"`.
- `pnpm test:e2e` (Playwright, `e2e/`, contra Vite :5174 con MSW) no corre en CI; una falla de API simulada se activa con `sessionStorage["msw:fault"]`. `pnpm test-storybook -t "<nombre>"` y `test-storybook:ci` existen pero no se usan para verificar cambios.
