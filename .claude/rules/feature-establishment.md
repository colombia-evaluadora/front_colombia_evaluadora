---
paths:
  - "src/features/establishment/**"
---

# establishment — Establecimiento educativo (antes CLAUDE.md §6)

- `institution/` (EE: DANE, NIT, datos complementarios, escudo, rector), `campuses/` (sedes), `employees/` (funcionarios + permisos rol×sede×jornada), `academic-period/` (periodos y todo lo que cuelga: periodos de evaluación, criterios, escalas de valoración, grados, grupos, plan de estudio, áreas/asignaturas, especialidades, horario, asignaciones académicas — como tabs lazy en `evaluation-periods-section.tsx`, cada tab con su `NoticeProvider`).
- `institution`/`campuses`/`employees`: **legacy** — ramas mock/real con `apiPath`, forms con `useState` + `safeParse` manual, mutaciones partidas en `create.ts` (fn) + `use-create.ts` (hook), payloads camelCase anidados: en modo real el fn de la mutación pasa los valores por un adaptador local (`toRealBackendPayload` en `institution/api/mutations/create.ts` y `employees/api/mutations/update.ts`, `toRealCreatePayload`/`toRealUpdatePayload` en `campuses/api/mutations/create.ts`) que aplana catálogos a `.id` y saca `id`/campos read-only; con mocks se manda el objeto de dominio tal cual (`toOutgoingPayload`).
- `academic-period`: **más nuevo** — solo backend real (`/eval-col/...` hardcodeado, sin mocks), forms con `useForm` de TanStack + zod `validators`, un archivo por operación (`create-grade.ts` exporta `useCreateGrade`), bodies **UPPER_SNAKE planos** (`FK_SEDE`, `PAGE_INDEX`, `SORTING_ID`, `RESERVA: "S"|"N"`).
- Dos sistemas de catálogos: `employees/api/query/use-catalogs.ts` (`useCatalogQuery(CATALOGS.X)`) y `academic-period/api/query/fetch-select-category.ts` (`fetchSelectCategory("JORNADA")` → `GET /eval-col/select/:CATEGORIA`). Otros features importan ambos. Para resolver texto → `pk_lista_valor` al armar un body usá `resolveCatalogId(queryClient?, CATEGORIA, nombre, { match | normalize })` / `findCatalogId(rows, ...)` (`academic-period/api/query/resolve-catalog-id.ts`); los `resolveXxxId` existentes son one-liners sobre él.
- Resultados de escritura `{ rows: [{ fn_x: id }] }` → `extractWriteResultId`; bulk delete → `summarizeBulkDelete`/`formatBulkDeleteError` (en `academic-period/api/utils/`). En `academic-period`, los campos reutilizables van en `components/fields/` y los helpers puros en `utils/`.
- Archivos gigantes (editá con cuidado, en porciones): `employees/components/dialogs/dialog-manage.tsx` (67 KB), `dialog-create-rating-scale.tsx`, `dialog-create-study-plan.tsx`, `add-establishment-page.tsx`.
