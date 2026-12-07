---
paths:
  - "src/features/academic-management/**"
---

# academic-management — Gestión académica (antes CLAUDE.md §6)

- `curricular-references/`: referentes curriculares (enfoque FORMATIVO/EVALUATIVO que determina reglas del planeador), con enunciados y evidencias (evidencia = enunciado con `ENUNCIADO_PADRE`). `export.ts` solo funciona con MSW.
- `reports/` (página en `reports/pages/reports-page.tsx`): Informes — cascada sede→año→jornada→periodos (incluye "Final", `PERIODO_FINAL_ID = -1`)→grupos; consolidar, observaciones cualitativas de preescolar generadas por IA (`/ai/observaciones/*`, 409 si no se manda `SOBRESCRIBIR`), boletín PDF. Todo el estado en la URL. Todo vía `evalCol.postRows` (lecturas por POST).
- `asistencia/`: calendario mensual, registro manual por sesión (preescolar usa `ACTIVIDAD` en lugar de `ASIGNATURA`/`BLOQUE`), seguimiento. Sus mutaciones **no** aceptan `mutationConfig`. Acoplamiento circular con planeador (`invalidarPlaneadorPorAsistencia`).
