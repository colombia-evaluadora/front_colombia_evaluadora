# Portal del acudiente y del estudiante: Académico (W.1 a W.4)

Contrato front ↔ SSO de Agenda, Asistencia, Horario e Informes de período (2026-12-15).
Todo va por `evalCol` (`/eval-col/...`), con los roles `CEVAL-ACUDIENTE` y `CEVAL-ESTUDIANTE`, salvo lo que se indica.
`MATRICULA` es la del selector de la cabecera (`useEstudiantePortal().estudiante.matriculaId`). Si no está a su cargo
(o no es la suya, para el estudiante), **403 «El estudiante no está a su cargo.»**. Los nombres de campo vienen en snake_case.

## Rutas del front y menú

| Pantalla | Ruta | Menú (TMENU) |
|---|---|---|
| Agenda (W.1) | `/app/portal/agenda` · search `tab=calendario\|proximas\|resultados`, `vista=semana\|mes`, `fecha=YYYY-MM-DD`, `actividad=<id>` | `PORTAL_AGENDA` |
| Asistencia (W.2) | `/app/portal/asistencia` · search `periodo=<id>` | `PORTAL_ASISTENCIA` |
| Horario (W.3) | `/app/portal/horario` | `PORTAL_HORARIO` |
| Informes de período (W.4) | `/app/portal/informes-de-periodo` | `PORTAL_INFORMES` |
| Perfil por tipo de actividad | `/app/portal/informes-de-periodo/perfil` · search `periodo=<id>` | (el de Informes) |

Grupo de menú `PORTAL_ACADEMICO` «Académico» con esos cuatro ítems, para Acudiente y Estudiante.

## 1. Contexto del estudiante

`GET /portal/academico/contexto?MATRICULA` → una fila:

```
{ estudiante, establecimiento, grado, grupo, grupo_id, jornada, anio, formativo: boolean,
  nota_maxima, decimales, asignaturas_plan, modo_asistencia: "CLASE" | "DIARIA",
  periodos: [{ id, nombre, desde, hasta, actual: boolean }] }
```

Subtítulo de cada pantalla: «Ana Ruiz Gómez · IE Central · Sexto · 6°A · Mañana · 2027» (el estudiante no lleva su nombre).
`formativo` = enfoque Formativo (preescolar): sin notas numéricas (Regla 30).

## 2. Agenda (W.1.AGE.1, PRO.1, RES.1, RES.2)

- `GET /portal/agenda?MATRICULA&DESDE&HASTA` (fechas `YYYY-MM-DD`) → filas
  `{ id, titulo, asignatura, fecha_inicio, fecha_cierre, con_resultado }`. `asignatura` es la asignatura o la dimensión
  («Dimensión corporal»). Actividades asignadas a la matrícula cuya ventana toca el rango.
- `GET /portal/agenda/proximas?MATRICULA` → las que cierran de hoy a 14 días, por cierre ascendente:
  `{ id, titulo, descripcion, asignatura, fecha_inicio, fecha_cierre, recursos: [{ tipo: "ARCHIVO"|"URL", nombre, archivo_id, url }] }`.
- `GET /portal/agenda/resultados?MATRICULA` → actividades con resultado registrado, por cierre descendente:
  `{ id, titulo, asignatura, fecha_cierre, resultado, resultado_original, valoracion, momento, registrado_at }`.
  Evaluativo: `resultado` (nota vigente; con recuperación, `resultado_original` es la de antes) y `valoracion` (escala del establecimiento).
  Formativo: `resultado`/`valoracion` en null; `momento` («Inicio», «Proceso», «Cierre») y `registrado_at`.
- `GET /portal/agenda/actividades/:ID?MATRICULA` → una fila con lo de Próximas más
  `{ formativo, resultado: null | { nota, nota_original, valoracion, momento, registrado_at, enlace, evidencias: [{ archivo_id, nombre }] } }`.
  Nunca la observación pedagógica, la nota parcial ni la definitiva proyectada del período (Regla 94).

Los archivos (`archivo_id`) se abren con el token de vista de siempre (`useArchivoViewUrl`); file-service los deja ver al
acudiente o al estudiante de esa matrícula.

## 3. Asistencia (W.2.LIS.1, 1a, 1b, AVI.1)

- `GET /portal/asistencia?MATRICULA&PERIODO` (sin `PERIODO`, el actual) → una fila por Falla o Retraso, de la más reciente a la más antigua:
  `{ fecha, asignatura_id, asignatura, registro: "FALLA" | "RETRASO", justificada, aviso_id, aviso_estado: null | "POR_REVISAR" | "ACEPTADA" | "RECHAZADA", aviso_motivo }`.
  `asignatura` null en grupos con asistencia diaria (Regla 115): el front escribe «Asistencia diaria». Las tarjetas y «Por asignatura»
  se calculan en el front con estas filas y `asignaturas_plan` del contexto.
- `GET /portal/asistencia/por-informar?MATRICULA` (solo Acudiente) → las Fallas sin justificar, sin aviso y dentro del plazo
  (`PLAZO_AUSENCIA_ACUDIENTE`, Regla 123): `{ fecha, asignatura_id, asignatura, fecha_limite }`. Vacío = «Informar una ausencia» deshabilitado
  con tooltip «No tiene ausencias por informar.». Un retraso no se informa.
- `POST /portal/asistencia/soporte` (solo Acudiente; multipart por file-service: `POST /files/eval-col/portal/asistencia/soporte`, campo `SOPORTE`;
  PDF, JPG o PNG de hasta 10 MB) → `{ pk_tarchivo }`.
- `POST /asistencias/avisos` (rama de asistencias, solo Acudiente):
  `{ MATRICULA, FECHA, ASIGNATURA?, EXPLICACION?, SOPORTE_ARCHIVO? }` → `{ id }`. `ASIGNATURA` se omite en modo diario.
  Explicación de 5 a 200 **o** excusa (la Guía gana sobre el `*` del prototipo). Errores 22023 con el texto del back
  (plazo vencido, ya informada…).
- Un aviso Rechazado no se puede volver a informar; el motivo se muestra en el tooltip del badge «Rechazada» (también con foco, no solo hover).

## 4. Horario (W.3.LIS.1)

`GET /portal/horario?MATRICULA` → filas de `fn_horario_imprimir_interno` para el grupo del estudiante, en orden:
`{ orden, tipo: "BLOQUE" | "RECESO", franja, leyenda, lun_asignatura, lun_docente, …, vie_asignatura, vie_docente, sab_asignatura, sab_docente, jornada, responsable }`.
La columna Sábado solo si alguna fila trae algo. Pie «Jornada Mañana · Responsable de grupo: Carolina Medina.».
«Descargar PDF»: `downloadReport("periodo-horarios", { format: "pdf", filters: { FK_GRUPOS: [grupo_id] } })`.

## 5. Informes de período (W.4.LIS.1, PER.1, PER.1a)

- `GET /portal/informes?MATRICULA` → una fila por período y la del final:
  `{ tipo: "PERIODO" | "FINAL", periodo_id, nombre, desde, hasta, disponible, reporte, nivel }`.
  `nombre` es el de la columna Período: el del período («Período 1», con `desde`–`hasta`) o «Año 2027» en el final.
  El Informe lo pone el front por `tipo`: «Informe de período» / «Informe final».
  `disponible` es la Regla 83 (`fn_informe_puede_generar`: definitivas guardadas, o en Formativo las observaciones Definidas).
  Ayuda de los no disponibles: período «Cuando se guarden las definitivas.» (Formativo: «Cuando se definan las observaciones del período.»),
  final «Al cierre del año escolar.».
- «Ver» y «Descargar PDF»: `downloadReport(reporte, { format: "pdf", params: nivel ? { nivel } : undefined,
  filters: { FK_TGRUPO: grupo_id, FK_TPERIODO_EVALUACION: periodo_id, FK_TMATRICULAS: [matricula] } })`.
  `reporte`: `boletin` (con `nivel`), `informes-narrativo-periodo`, `informes-final-documento` o `informes-narrativo-final`.
  Ver abre el PDF en una pestaña nueva; Descargar lo guarda.
- `GET /portal/informes/perfil?MATRICULA&PERIODO` (solo Evaluativo; en Formativo no hay botón) →
  `{ tipo, promedio, actividades }` por tipo de actividad, con la nota vigente (la de recuperación si la hay), solo del estudiante.
  El radar va de 0 a `nota_maxima` del contexto. Con menos de tres tipos: «Aún no hay datos de tres tipos de actividad.» (sin radar ni tabla).

## 6. Estados comunes

Cargando: `Skeleton`. Error: `NoticeOutlet` con el mensaje del back. Sin conexión: `OfflineEmptyState`. Vacíos: Agenda
«No hay actividades en este rango.», Próximas «No hay actividades que cierren en los próximos 14 días.», Resultados
«Aún no hay resultados registrados.», Asistencia «No tiene fallas ni retrasos en este período.», Horario «El horario del grupo aún no está cargado.»,
Informes «Aún no hay períodos de evaluación.».

## Pendiente del back

- 2026-12-15: se implementa en V872 a V875 sobre la rama de asistencias (V864 a V870).
