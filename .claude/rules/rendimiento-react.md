---
paths:
  - "src/**/*.tsx"
  - "src/**/hooks/**"
  - "src/hooks/**"
---

# Rendimiento y calidad de React (según React Doctor)

Línea base del repo (2026-12-06, escaneo completo, 1.217 avisos: 195 errores, 1.022 warnings).
Lo que más se repite es lo que **el código nuevo no debe sumar**; lo existente no se arregla de paso.

| Regla (n.º hoy) | Qué hacer |
|---|---|
| `react-hooks-js` `todo`/`refs`/`purity`/`static-components` (≈176 errores) | El React Compiler **no compila** ese componente: no leas ni escribas `ref.current` durante el render, no mutes props/estado, no definas componentes dentro de otro componente. Tampoco compila un `try…finally` sin `catch` (usa `.finally()` o reinicia el estado tras el `try/catch`) ni un parámetro con valor por defecto que llame a una función (calcúlalo dentro): ambos tumbaron PR en `react-doctor`. Un componente que el compilador salta pierde su memoización automática. |
| `set-state-in-effect` (85), `no-adjust-state-on-prop-change` (43), `no-derived-useState` (10) | No uses `useEffect` + `setState` para derivar estado: calcula en render; para reiniciar al cambiar una prop, `key` en el hijo. (Ojo con el memo de identidad: `react-memo.md`.) |
| `no-high-complexity-react-function` (200), `no-giant-component` (55) | Parte el componente por sección o diálogo (a su `components/`), saca la lógica a un hook o a `lib/`. Apunta a < ~500 líneas. |
| `js-set-map-lookups` (119) | `Set`/`Map` para búsquedas repetidas en render o bucles (`includes`/`find` sobre listas grandes). |
| `query-mutation-missing-invalidation` (62) | Todo `useMutation` invalida (o actualiza) las keys que lee la UI, **desde la factory** `query-keys.ts` y con prefijo real. Una mutación sin invalidación deja datos viejos. |
| `no-array-index-as-key` (57) | `key` estable (id). Índice solo en listas estáticas que nunca se reordenan. |
| `async-await-in-loop` (38) | `Promise.all` cuando las llamadas son independientes; en serie solo si el orden importa (outbox/sagas). |
| `no-pass-data-to-parent`, `no-prop-callback-in-effect` (45) | El dato sube por callback en el evento, no por un efecto que llama al padre. |
| `only-export-components` (156) | Constantes, hooks y tipos fuera del fichero del componente (Fast Refresh). Sin excepciones nuevas. |

Además:
- Páginas por `lazyRouteComponent`; pestañas pesadas, `lazy` (como `academic-period`). No importes una
  página entera desde otra feature (arrastra su chunk): comparte por `components/` o `commons/`.
- **Memoización:** React Compiler activo, sin `useMemo`/`useCallback`/`memo` por reflejo. **Excepción:**
  los ficheros con `"use no memo"` (TanStack Table) no se compilan. Ahí las columnas van fuera del
  componente si son fijas (`columnsMatricula`) o en `useMemo` si dependen de props, y lo mismo los
  datos derivados que recibe la tabla: una referencia nueva por render rehace el modelo de filas.
  Deja en esos ficheros solo la tabla, para que el resto de la pantalla sí se compile.
- **Efectos:** para leer el último valor sin volver a suscribir, `useEffectEvent`, no un `ref` escrito en render.
- **Filtrado local** de una lista ya cargada que se nota al teclear: `useDeferredValue` sobre el texto.
  No hay librería de virtualización: listas largas, paginadas en servidor; no añadir una sin preguntar.
- Datos: `placeholderData: keepPreviousData` en listas paginadas; consultas independientes en paralelo, sin
  encadenarlas con `enabled`; `select` para derivar sin otro
  estado; `staleTime: Infinity` solo en catálogos/menú. No lances `fetch` en un efecto: query hook.
- Listas largas: sin `Array.sort`/`filter` encadenados en cada render sobre miles de filas; ordenar
  y paginar en el servidor (`api.query` con sorting/pageIndex).
- `doctor.config.json` activa en *warning* seis reglas que vienen apagadas: `circular-dependency` (acoplamientos entre features), `no-many-boolean-props` y
  `no-multi-component-file` (componentización) y, de accesibilidad, `no-skipped-heading-level`, `empty-table-header` y `data-table-requires-accessible-name`.
  Como el CI mira solo lo que cambia el PR y solo falla por errores, no añaden ruido bloqueante.
- Antes de cerrar una fase: `pnpm doctor:changed` (en segundo plano). Los errores **nuevos**
  se corrigen; los warnings nuevos, si no cuestan, también. No «arregles» avisos de líneas que no tocaste.
