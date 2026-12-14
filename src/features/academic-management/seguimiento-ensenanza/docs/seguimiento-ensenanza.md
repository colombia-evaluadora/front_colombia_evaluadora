# Seguimiento de la enseñanza y Estadística de mis actividades [CU-1dfvn9h9gev]

Especificación: Gestión Académica A.3 (LIS.1, LIS.1b, AGE.1) y Planeador A.2.EST.1. Backend: SSO V838 (menú), V842 (wrappers), V843 (endpoints), PR #1240.

## Pantallas y rutas

| Pantalla | Ruta | Componente |
|---|---|---|
| A.3.LIS.1 Tablero (1a/1c variantes) | `/app/gestion-academica/seguimiento-ensenanza` | `pages/seguimiento-ensenanza-page.tsx` |
| A.3.LIS.1b Parámetros de la eficiencia | diálogo en el tablero | `components/dialogs/dialog-parametros-eficiencia.tsx` |
| A.3.AGE.1 Ver agenda (solo lectura) | `/app/gestion-academica/seguimiento-ensenanza/$funcionarioId/agenda?docente=` | `pages/seguimiento-agenda-page.tsx` |
| A.2.EST.1 Estadística de mis actividades | `/app/planeador/estadistica` | `features/planeador/pages/planeador-estadistica-page.tsx` |

La URL del tablero coincide con la que registra el menú `SEGUIMIENTO_ENSENANZA` (V838, `paths.ts:649`). Sin ese código el ítem no sale del sidebar.

## Ficheros del feature

- `api/query-keys.ts`: `seguimientoKeys` (raíz `seguimiento-ensenanza`).
- `api/query/use-seguimiento-lista-query.ts`: tablero y `RUTA_SEGUIMIENTO`. Traduce filtros a `toFiltrosBackend`.
- `api/query/use-seguimiento-opciones-query.ts`, `use-seguimiento-parametros-query.ts`, `use-seguimiento-agenda-query.ts`: lecturas.
- `api/mutations/use-guardar-parametros-mutation.ts`, `export.ts`: escritura y exportación.
- `api/mappers.ts`, `api/types.ts`, `api/schema.ts`: DTO a modelo y `seguimientoSearchSchema` (incluye `docente`).
- `hooks/use-seguimiento-filters.ts`, `hooks/use-seguimiento-agenda-datos.ts`: URL de filtros y datos de la agenda.
- `lib/agenda-adaptadores.ts`, `lib/opciones-panel.ts`, `lib/semana.ts` (+ tests).
- `components/table/columns-seguimiento.tsx`, `components/search/search-seguimiento.tsx`, `components/dialogs/dialog-parametros-eficiencia.tsx`.
- Mocks: `src/mocks/db/academic-management/seguimiento-ensenanza.ts`, `src/mocks/handlers/academic-management/seguimiento-ensenanza.ts`.
- Estadística del docente: `features/planeador/api/query/use-planeador-estadistica-opciones-query.ts`, `hooks/use-planeador-estadistica-search.ts`, `lib/estadistica-opciones.ts` (+ test), `components/estadistica/estadistica-filtros-docente.tsx`.

## Permisos

- Menú `SEGUIMIENTO_ENSENANZA`. El tablero usa `useMenuPermission("SEGUIMIENTO_ENSENANZA").puedeEditar` (`pages/seguimiento-ensenanza-page.tsx:41`).
- RECTOR guarda parámetros. COORDINADOR, ADM_TER y SUP_TER consultan: el botón «Parámetros» se ve para todos y el diálogo va en solo lectura (campos deshabilitados, sin «Guardar») si `puedeEditar` es falso. No se oculta por rol.
- Estadística: el docente ve solo las actividades propias. El botón «Estadística» del Planeador se muestra solo en la pestaña de ejecuciones, con `puedeVer` y sin `viendoOtroDocente` (`planeador-page.tsx`).
- Sin verificar en el navegador: RECTOR, ADM_TER y SUP_TER. Solo hay login de COORDINADOR y DOCENTE.

## Endpoints (prefijo `/eval-col`)

| Pantalla | Llamada | Fichero |
|---|---|---|
| Tablero | GET `/seguimiento-ensenanza` (SEARCH, SEDE, JORNADA, GRUPO, ASIGNATURA, PERIODO, FECHA_DESDE, FECHA_HASTA, LIMIT, OFFSET) | `use-seguimiento-lista-query.ts` |
| Filtros | GET `/seguimiento-ensenanza/opciones` | `use-seguimiento-opciones-query.ts` |
| Parámetros | GET y PUT `/seguimiento-ensenanza/parametros` (DIAS_ASISTENCIA, DIAS_EVALUACIONES) | `use-seguimiento-parametros-query.ts`, `use-guardar-parametros-mutation.ts` |
| Exportar tablero | `/seguimiento-ensenanza/reporte` vía `downloadReport` (clave `seguimiento-ensenanza`) | `api/mutations/export.ts` |
| Agenda | GET `/seguimiento-ensenanza/docentes/:ID/agenda`, `.../agenda/clases`, `.../agenda/resumen` | `use-seguimiento-agenda-query.ts` |
| Estadística opciones | POST `/planeador/estadistica/opciones` | `use-planeador-estadistica-opciones-query.ts` |
| Estadística tabla | POST `/planeador/estadistica/actividad` | `use-estadistica-query.ts` (`rutaEstadistica`) |
| Estadística ranking (solo exportar) | POST `/planeador/estadistica/ranking`, únicamente como reporte de la exportación | `planeador-estadistica-page.tsx` (`ENDPOINT_POR_FORMA`) |
| Estadística caja | POST `/planeador/estadistica/caja` | `use-estadistica-query.ts` |
| Exportar estadística | claves `planeador-estadistica-actividad`, `-ranking`, `-caja` en `src/lib/report-client.ts` | sin verificar el `/reporte` exacto |

Las lecturas del tablero y la agenda viajan con `evalCol`. Las de estadística usan el hook de Informes con el parámetro `origen` (`"planeador"`).

## Decisiones

- Sin fila de chips: los filtros van dentro del buscador (regla 13). El panel de filtros tiene Sede, Jornada, Grado/Grupo, Área, Período y fechas.
- Exportar: solo icono (regla 13). El prototipo lo muestra con texto; decisión del equipo, 2026-12-14. Sin verificar el render del icono.
- Números centrados (`NUMERO` en `columns-seguimiento.tsx`, clase `text-center`). Regla 13 lo pide; el prototipo dice derecha. Decisión del equipo, 2026-12-14.
- Encabezados que parten línea: decisión de la sesión; sin verificar en el render.
- «Volver» de la agenda usa `router.history.back()` si hay historial; si no, vuelve al tablero (`seguimiento-agenda-page.tsx:30`).
- El nombre del docente viaja en `?docente=` para el título. Es un dato personal en la URL: pendiente de decidir (alternativa: título desde el backend).
- Filtros «Grado y grupo» y «Área» de la agenda en el cliente (`filtrarAgenda`); las opciones salen de las actividades y clases recibidas. No afectan a las tarjetas contador, que vienen de `/agenda/resumen`.
- Período de la agenda: opciones de `/opciones` (tipo PERIODO, de la sede del Responsable), viaja en `?periodo=` y se manda como PERIODO a `/agenda`, `/agenda/clases` y `/agenda/resumen`. Sin fechas en el contrato, elegirlo no mueve el calendario.
- Rótulos (Regla 95): `lib/rotulos-seguimiento.ts`. Si las filas o actividades a la vista no comparten un solo rótulo, el texto no nombra la ejecución (la fila de barras dice «Programación»).
- Barra de actividad: abre `/app/planeador/actividades?pestana=ejecuciones&actividad=&docente=&sede=`. Clase: abre `/app/asistencia/manual?fecha=&sede=&grupo=&asignatura=`. La sede llega en `?sede=` desde el tablero; sin ella la clase no abre. Con `desde=seguimiento` la planilla es de solo lectura para todo rol (sin justificar) y «Volver» regresa a la agenda. Grado/Grupo y Área se quitan al cambiar de ventana o período. El detalle de actividad conserva «Aprobar» (validación) para quien el backend diga `puedeValidar`.
- Ranking por reprobación: en pantalla, la tabla y el ranking salen de `/planeador/estadistica/actividad` (`VistaActividades`, ordenada por % de reprobación en el cliente, como en Informes). El endpoint `/ranking` solo se usa en la exportación (`ENDPOINT_POR_FORMA`). Verificado leyendo `planeador-estadistica-page.tsx` (comprobado por la principal, 2026-12-14). Pendiente: comprobar que el reporte de ranking y la tabla ordenada de la pantalla den el mismo orden con definitivas reales.
- Hook de estadística de Informes con parámetro `origen`: `useVistaEstadisticaQuery(..., origen)`; por defecto `"informes"`.
- `route-access.ts`: alias de `/app/planeador/estadistica` a `/app/planeador/actividades`, para que herede el acceso del Planeador.
- `components/pagination.tsx`: prop opcional `unidad` (por defecto «registros»). El tablero la usa con «Responsables de enseñanza» (`seguimiento-ensenanza-page.tsx:119`).
- `PlaneadorCalendario`: prop `periodos` obligatoria (antes lo pedía él mismo con una query) y props opcionales `etiquetaActividades`, `textoVacio` y `ayuda` para la agenda.

## Pendientes del back

Lo que el front usa y el back no tiene:

- Tipo y motivo del día inhábil en `/agenda/clases`: el front lo rotula como suspensión sin motivo (`diasInhabilesDeAgenda`).
- Fechas de los períodos en `/opciones`: sin ellas el calendario no salta al período elegido.
- `GET /planeador/actividades/:ID/cuestionario` y `/cuestionario/estudiantes` no están concedidos a ADM_TER ni SUP_TER: en una actividad de cuestionario el detalle puede fallar para ellos.
- `grado_grupo` de las clases del fixture sale como «10Tercero Fixture»: dato del fixture, no de la API. Sin verificar contra datos reales.

## Sin verificar

- PDF y Excel reales de exportación del tablero y de la estadística.
- Estadística con definitivas reales: el fixture local no las tiene.
- Roles RECTOR, ADM_TER y SUP_TER en el navegador.
- Abrir una barra o una clase de la agenda en el navegador. Por HTTP, el coordinador lee `GET /planeador/actividades/970005` (docente 990653) y `/asistencias/calendario` de la sede.
- Icono de Exportar y encabezados que parten línea: solo verificados en el código, no en el render.

## Decisiones pendientes

- Nombre del docente en la URL (`?docente=`): suposición vigente, se mantiene hasta decidir.
- Número alineado a la derecha o al centro: suposición vigente, centro.

## Bitácora

- 2026-12-14: feature creado en la rama `feature/CU-1dfvn9h9gev-FRONT-G-academica-Seguimiento-de-la-ensenanza-y-estadistica-del-Planeador`. Fases F1 a F3 hechas; F4 (catálogo del agente, ROUTE_OWNERS, tests) pendiente de cierre. Este doc sin commit.
