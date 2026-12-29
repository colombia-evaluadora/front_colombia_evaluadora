---
paths:
  - "src/features/planeador/**"
  - "src/features/academic-management/asistencia/**"
  - "src/features/gestion-estudiantil/**"
---

# Decisiones de producto: Planeador, Asistencia, Observador

Son decisiones del usuario; no se «mejoran» sin preguntar.

- **Llegó tarde ⇒ Asistió** para el resultado. Solo se usan los tipos 1, 2 y 5.
- **Estado del resultado (Regla 64, decidido 2026-12-07, sustituye a «el docente nunca elige J/NJ»):**
  en la planilla el docente marca No presentó o No asistido y, con No asistido, elige
  Justificada / No justificada (`NO_ASISTIO_JUSTIFICADA` / `NO_ASISTIO_NO_JUSTIFICADA`), como
  el prototipo A.2.REG. La sincronización desde Asistencias (Regla 75) sigue pre-llenando solo
  los pendientes.
- **Predomina la Vista Asistencias.** Lo del Planeador solo es oficial si ese día no se tomó
  asistencia en la Vista, y nada del Planeador la modifica. No se califica sin asistencia ni a
  quien está No asistió/No presentó. Con nota, la asistencia de la actividad queda congelada.
- **Captura tardía = corrección (Regla 75):** la primera asistencia de un período cerrado no se
  guarda directa ni se bloquea: queda pendiente de aprobación del coordinador («Sin registro» →
  valor). Ver
  `academic-management/asistencia/api/mutations/use-aprobaciones-asistencia-mutation.ts`.
- **Asistencia por grupo:** una columna por **día**; cualquier mezcla de bloques = Llegó tarde
  (Retraso, no Falla). Si las fallas de la Regla 106 cuentan días o bloques sigue abierto.
- **Actividad formativa** = su unidad tiene referente curricular NO evaluativo; el front **lo
  pide** (`es_formativa` / `esFormativa`), no lo deduce (`lib/actividad-formativa.ts`).
  «Instrumento nulo ⇒ formativa» es falso. Formativa ⇒ se observa, no lleva nota.
- **Observar** (`PUT …/observar`) exige asistencia válida en `BODY.FECHA`; la asistencia se toma
  en su módulo, no desde la pantalla de observación. `fecha_asistencia` null = aún no se puede.
- **Evidencia por enlace (Regla 61):** es una imagen externa (Imgur/Discord): previsualizar con
  `<img>` y, si no carga, mostrar el enlace. Alternativa a los archivos, nunca ambos.
- **Pendientes diferidos (no retomar sin pedido):** inactivar asignación (Regla 70) y generar
  planes/horarios (Regla 104).
