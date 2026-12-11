---
paths:
  - "src/features/**/api/**"
  - "src/lib/**"
  - "src/mocks/**"
---

# Patrones de API: query hook, keys, mutaciones y contrato (antes CLAUDE.md §7)

Plantillas: `pnpm fe new feature|query|mutation <área/nombre> <Entidad>` genera la factory de keys, el hook de query y las mutaciones (compilan con `tsc`); para ver uno real, `pnpm fe use <hook>`.

## Query hook

- Keys: `["<kebab-plural>", params]` para listas; detalle con `enabled: Boolean(id)`. Si el detalle tiene key distinta a la lista, **invalidá ambas** al mutar. Catálogos: `staleTime: Infinity`.
- `queryOptions()` casi no se usa; no es obligatorio.

## Query keys (`api/query-keys.ts`)

`planeador` y `establishment/academic-period` tienen una factory que es la **única fuente** de sus keys: lecturas, `invalidateQueries`, `setQueryData`, `getQueryData`, `useIsFetching`, predicados. No escribas arrays literales de key en esos features (ni desde otros features que lean/invaliden sus keys: importá la factory). Para un feature nuevo, o al tocar uno que todavía tiene keys sueltas, seguí el mismo patrón:
- **Cada nivel se arma extendiendo el anterior** (`[...padre, ...]`): así la key que se invalida es, por construcción, prefijo de las de lectura. Nunca hagas keys "hermanas" con guion (`"actividades-mias"` junto a `"actividades"`): no se prefijan entre sí (ese era el bug de planeador).
- Invalidá por el nivel más alto que corresponda (`thingKeys.all`, `thingKeys.detalle(id)`), no reconstruyendo params.
- `"none"` = key de una query deshabilitada (sin id todavía).
- Si una key ya la usan otros features por su valor, conservá el valor (por eso `academicPeriodKeys` no tiene raíz común: cada entidad tiene su `.all`, p. ej. `academicPeriodKeys.grades.all = ["grades"]`).
- Las invalidaciones van en el hook de mutación (ver abajo), nunca en el componente. Si un diálogo hace la llamada sin hook, creá el hook en `api/mutations/`.

## Mutation hook

- fn con varios argumentos → un solo objeto de variables.
- **Los mensajes de éxito no van en el hook**: el llamador hace `notify(SUCCESS_MESSAGES.thing.created)`; errores `notify(getErrorMessage(error), { variant: "error" })`.

## Contrato con el backend real (eval-col)

- **Valores de lista (selects, combos, radios de catálogo):** salen del anexo de listas de la especificación, cargados de `TLISTA_VALOR` por su endpoint (`useCatalogo` / `fetchSelectCategory`); nunca un array fijo en el front ni copiado del prototipo. Si el endpoint no existe, se pide al backend.
- Bodies en **UPPER_SNAKE** exactamente como los bindings SQL (`FK_TGRUPO`, `PAGEINDEX`/`PAGE_INDEX`, `SORTING: { ID, DESC }`…). El nombre exacto varía por endpoint: **copiá el del endpoint vecino o la colección Postman**, no lo inventes.
- **El validador de placeholders rechaza cualquier hoja no declarada**: aplaná catálogos a `.id`, sacá `id` y campos read-only, sacá campos solo-front (`operatingLicense`, `minAbsences`, `isPrincipal`…). Respetá typos del backend (`comune`).
- Respuestas snake_case → mapear a camelCase en el archivo de query. `total_count` suele venir repetido en cada fila; `pageCount` se calcula en front. Paginación **0-based**.
- Verbos poco convencionales: baja lógica por `PUT /x/:id` o `PATCH .../eliminar`, bulk delete `PUT /x/bulk-delete { pks }`. Mirá el endpoint vecino.
- Lecturas complejas por POST (`api.query` / `evalCol.postRows`).
