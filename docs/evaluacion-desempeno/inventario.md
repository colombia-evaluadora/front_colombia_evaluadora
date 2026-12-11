# Evaluación del Desempeño — inventario de pantallas

Las 116 pantallas del prototipo (114 del módulo D y 2 del Portal: D.7.ENC.3 y D.7.ENC.4), con la pieza del front que las cubre y su estado. El plan está en [PLAN-evaluacion-desempeno.md](PLAN-evaluacion-desempeno.md).

- **Cambio:** NUEVA o MODIFICADA según el prototipo. «Menú ⁞» = el único cambio es la medida del menú por fila, que aquí no aplica (las acciones van con `AccionesFila`, CLAUDE.md §13).
- **Etapa:** 1 se construye ahora; 2 y 3 quedan ocultas hasta su disponibilidad.
- **Estado:** Pendiente · En curso · Hecha.

Resumen: 116 pantallas · 105 de la Etapa 1 · 11 NUEVAS · 56 MODIFICADAS (24 solo por el menú ⁞) · **las 105 de la Etapa 1 hechas** (fases 0 a 6: Configuración, Ciclos y participantes, Evaluaciones y ficha con sus PDF, Mi evaluación, Recursos y solicitudes y Consolidado); las 11 de las Etapas 2 y 3 quedan fuera de alcance. Las capturas y el texto de cada pantalla se validaron contra el contrato ([validacion-pantallas.md](validacion-pantallas.md)).

## D.1 Ciclos y participantes (19)

| Código | Pantalla | Cambio | Etapa | Pieza | Estado |
|---|---|---|---|---|---|
| D.1.CIC.1 | Ciclos — listado | | 1 | `CiclosPage` | Hecha |
| D.1.CIC.2 | Ciclos — menú ⁞ abierto | Menú ⁞ | 1 | `CiclosPage` (acciones de fila) | Hecha |
| D.1.CIC.3 | Ciclos — abrir ciclo | | 1 | Modal Abrir ciclo | Hecha |
| D.1.CIC.4 | Ciclos — cerrar el ciclo | | 1 | Confirmación Cerrar ciclo | Hecha |
| D.1.CIC.5 | Ciclos — detalle | MODIFICADA | 1 | `CicloDetallePage` | Hecha |
| D.1.PAR.1 | Participantes — listado | | 1 | `CicloDetallePage` › Participantes | Hecha |
| D.1.PAR.2 | Participantes — menú ⁞ abierto | Menú ⁞ | 1 | Participantes (acciones de fila) | Hecha |
| D.1.PAR.2a | Participantes — menú ⁞ de una persona excluida | Menú ⁞ | 1 | Participantes (acciones de fila) | Hecha |
| D.1.PAR.3 | Participantes — agregar participante | | 1 | Modal Agregar participante | Hecha |
| D.1.PAR.4 | Participantes — excluir del ciclo | | 1 | Modal Excluir del ciclo | Hecha |
| D.1.PAR.5 | Participantes — designar apoyo del evaluador | | 1 | Modal Designar apoyo | Hecha |
| D.1.PAR.6 | Participantes — reincorporar al ciclo | Menú ⁞ · propuesta | 1 | Modal Reincorporar | Hecha |
| D.1.REC.1 | Ciclos — ciclo de rectores | | 1 | `CiclosPage` (territorial) › Ciclo de rectores | Hecha |
| D.1.REC.2 | Ciclos — ciclos de los establecimientos (Administrador territorial) | | 1 | `CiclosPage` (territorial) › Ciclos de los establecimientos | Hecha |
| D.1.REC.3 | Ciclos — ciclos de los establecimientos: menú ⁞ abierto | Menú ⁞ | 1 | Acciones de fila | Hecha |
| D.1.REC.4 | Ciclos — reabrir un ciclo cerrado | Menú ⁞ · propuesta | 1 | Modal Reabrir ciclo | Hecha |
| D.1.REC.5 | Ciclos — abrir el ciclo de rectores | Propuesta | 1 | Modal Abrir ciclo de rectores | Hecha |
| D.1.REC.6 | Ciclos — asignar evaluador de rectores | MODIFICADA | 1 | Modal Asignar evaluador de rectores | Hecha |
| D.1.REC.7 | Ciclos — asignar superior jerárquico | MODIFICADA · propuesta | 1 | Modal Asignar superior jerárquico | Hecha |

## D.2 Evaluaciones y ficha de la evaluación (48)

| Código | Pantalla | Cambio | Etapa | Pieza | Estado |
|---|---|---|---|---|---|
| D.2.LIS.1 | Evaluaciones — listado | | 1 | `EvaluacionesPage` | Hecha |
| D.2.LIS.2 | Evaluaciones — panel de filtros abierto | | 1 | Filtros avanzados del buscador | Hecha |
| D.2.LIS.3 | Evaluaciones — menú ⁞ abierto | Menú ⁞ | 1 | Acciones de fila | Hecha |
| D.2.LIS.4 | Evaluaciones — anular | | 1 | Modal Anular | Hecha |
| D.2.LIS.5 | Evaluaciones — menú ⁞ del Administrador territorial (En firme) | Menú ⁞ · propuesta | 1 | Acciones de fila (territorial) | Hecha |
| D.2.LIS.6 | Evaluaciones — anular una evaluación En firme | Menú ⁞ | 1 | Modal Anular por decisión de autoridad | Hecha |
| D.2.FIC.1 | Ficha — Resumen | MODIFICADA | 1 | `FichaEvaluacionPage` › Resumen | Hecha |
| D.2.FIC.1a | Ficha — Resumen con el plan del ciclo anterior | MODIFICADA | 1 | Resumen (bloque del plan anterior) | Hecha |
| D.2.FIC.2 | Ficha — Compromisos | MODIFICADA | 1 | Pestaña Compromisos | Hecha |
| D.2.FIC.2a | Ficha — Compromisos: menú ⁞ abierto | Menú ⁞ | 1 | Acciones de fila | Hecha |
| D.2.FIC.3 | Ficha — Evidencias | MODIFICADA | 1 | Pestaña Evidencias | Hecha |
| D.2.FIC.3a | Ficha — Evidencias: menú ⁞ abierto | Menú ⁞ | 1 | Acciones de fila | Hecha |
| D.2.FIC.4 | Ficha — Seguimientos | MODIFICADA | 1 | Pestaña Seguimientos | Hecha |
| D.2.FIC.5 | Ficha — Valoración (borrador) | MODIFICADA | 1 | Pestaña Valoración | Hecha |
| D.2.FIC.5a | Ficha — Valoración: Observaciones generales | MODIFICADA | 1 | Pestaña Valoración (pie) | Hecha |
| D.2.FIC.5a-bis | Ficha — Valoración (borrador) tras usar la preliminar como base | MODIFICADA · código repetido | 1 | Pestaña Valoración (Deshacer) | Hecha |
| D.2.FIC.5b | Ficha — Valoración (borrador) restaurado | NUEVA | 1 | Pestaña Valoración | Hecha |
| D.2.FIC.6 | Ficha — registrar la valoración final | MODIFICADA | 1 | Confirmación Registrar valoración final | Hecha |
| D.2.FIC.6a | Ficha — registrar una valoración intermedia | MODIFICADA | 1 | Confirmación Registrar valoración intermedia | Hecha |
| D.2.FIC.7 | Ficha — Notificación y recursos | MODIFICADA | 1 | Pestaña Notificación y recursos (personal) | Hecha |
| D.2.FIC.7a | Ficha — Notificación por edicto | MODIFICADA | 1 | Pestaña Notificación (por edicto) | Hecha |
| D.2.FIC.7b | Ficha — Notificación electrónica | MODIFICADA | 1 | Pestaña Notificación (electrónica) | Hecha |
| D.2.FIC.8 | Ficha — Plan de desarrollo | MODIFICADA | 1 | Pestaña Plan de desarrollo | Hecha |
| D.2.FIC.8a | Ficha — Plan de desarrollo: menú ⁞ abierto | Menú ⁞ | 1 | Acciones de fila | Hecha |
| D.2.FIC.9 | Ficha — reasignar al evaluador | | 1 | Modal Reasignar evaluador (se abre desde el listado Evaluaciones) | Hecha |
| D.2.FIC.10 | Ficha — proponer compromiso | MODIFICADA | 1 | Modal Proponer compromiso | Hecha |
| D.2.FIC.11 | Ficha — aceptar o devolver un compromiso | Menú ⁞ | 1 | Modal Aceptar o devolver compromiso | Hecha |
| D.2.FIC.11a | Ficha — aceptar o devolver un compromiso (evaluado, Mi evaluación) | Menú ⁞ | 1 | Mismo modal, función evaluado | Hecha |
| D.2.FIC.12 | Ficha — aportar evidencia | MODIFICADA | 1 | Modal Aportar evidencia | Hecha |
| D.2.FIC.12a | Ficha — aportar evidencia (evaluado, Mi evaluación) | | 1 | Mismo modal, función evaluado | Hecha |
| D.2.FIC.13 | Ficha — retirar evidencia | Menú ⁞ | 1 | Confirmación Retirar evidencia | Hecha |
| D.2.FIC.14 | Ficha — registrar seguimiento | MODIFICADA | 1 | Modal Registrar seguimiento | Hecha |
| D.2.FIC.14a | Ficha — registrar seguimiento (apoyo del evaluador) | NUEVA | 1 | Mismo modal, función apoyo | Hecha |
| D.2.FIC.15 | Ficha — aviso de segunda valoración no satisfactoria consecutiva | MODIFICADA | 1 | Aviso al registrar la valoración | Hecha |
| D.2.FIC.16 | Ficha — Notificar a [Nombre] (personal) | MODIFICADA | 1 | Confirmación Notificar | Hecha |
| D.2.FIC.16a | Ficha — Notificar a [Nombre] (por edicto) | MODIFICADA | 1 | Confirmación Notificar | Hecha |
| D.2.FIC.16b | Ficha — Notificar a [Nombre] (electrónica) | MODIFICADA | 1 | Confirmación Notificar | Hecha |
| D.2.FIC.17 | Ficha — plan de desarrollo: proponer acción | MODIFICADA | 1 | Modal Proponer acción | Hecha |
| D.2.FIC.18 | Ficha — plan de desarrollo: registrar avance | Menú ⁞ · propuesta | 1 | Modal Registrar avance | Hecha |
| D.2.FIC.18a | Ficha — plan de desarrollo: registrar avance (evaluado, Mi evaluación) | Menú ⁞ | 1 | Mismo modal, función evaluado | Hecha |
| D.2.FIC.19 | Ficha — plan de desarrollo: cerrar el plan | MODIFICADA | 1 | Confirmación Cerrar el plan | Hecha |
| D.2.FIC.20 | Ficha — Valoración preliminar (apoyo del evaluador) | NUEVA | 1 | Pestaña Valoración preliminar (apoyo) | Hecha |
| D.2.FIC.20a | Ficha — Valoración preliminar (vista del evaluador) | NUEVA | 1 | Pestaña Valoración preliminar (evaluador) | Hecha |
| D.2.FIC.20b | Ficha — Valoración preliminar sin enviar (vista del evaluador) | NUEVA | 1 | Estado vacío de la pestaña | Hecha |
| D.2.FIC.20c | Ficha — usar la valoración preliminar como base | NUEVA | 1 | Confirmación Usar como base | Hecha |
| D.2.FIC.20d | Ficha — enviar la valoración preliminar al evaluador | NUEVA | 1 | Confirmación Enviar | Hecha |
| D.2.DOC.1 | Documento — Protocolo de evaluación de desempeño (PDF) | | 1 | PDF por el `reporting-service` | Hecha |
| D.2.DOC.2 | Documento — Edicto de notificación (PDF) | Propuesta | 1 | PDF por el `reporting-service` | Hecha |

## D.3 Recursos y solicitudes sobre el evaluador (12)

| Código | Pantalla | Cambio | Etapa | Pieza | Estado |
|---|---|---|---|---|---|
| D.3.REC.1 | Recursos — listado | MODIFICADA | 1 | `RecursosSolicitudesPage` › Recursos | Hecha |
| D.3.REC.2 | Recursos — resolver | MODIFICADA | 1 | Modal Resolver recurso | Hecha |
| D.3.REC.2a | Recursos — resolver una apelación (Superior jerárquico) | NUEVA | 1 | Mismo modal, apelación | Hecha |
| D.3.REC.2b | Recursos — resolver una apelación: Modifica la evaluación | NUEVA | 1 | Mismo modal | Hecha |
| D.3.REC.2c | Recursos — resolver una apelación: Confirma la evaluación | NUEVA | 1 | Mismo modal | Hecha |
| D.3.REC.3 | Recursos — menú ⁞ abierto | Menú ⁞ | 1 | Acciones de fila | Hecha |
| D.3.REC.3a | Recursos — menú ⁞ de una apelación | NUEVA | 1 | Acciones de fila (superior) | Hecha |
| D.3.REC.4 | Recursos — registrar la valoración ajustada | | 1 | Formulario Valoración ajustada | Hecha |
| D.3.REC.5 | Recursos — detalle de un recurso resuelto (versiones de la valoración) | | 1 | Detalle del recurso | Hecha |
| D.3.SOL.1 | Solicitudes sobre el evaluador — listado | | 1 | `RecursosSolicitudesPage` › Solicitudes | Hecha |
| D.3.SOL.2 | Solicitudes sobre el evaluador — decidir | | 1 | Modal Decidir solicitud | Hecha |
| D.3.SOL.3 | Solicitudes sobre el evaluador — presentar un impedimento | | 1 | Modal Presentar impedimento | Hecha |

## D.4 Consolidado (2)

| Código | Pantalla | Cambio | Etapa | Pieza | Estado |
|---|---|---|---|---|---|
| D.4.CON.1 | Consolidado — avance | | 1 | `ConsolidadoPage` › Avance | Hecha |
| D.4.CON.2 | Consolidado — resultados agregados | | 1 | `ConsolidadoPage` › Resultados agregados | Hecha |

## D.5 Configuración (8)

| Código | Pantalla | Cambio | Etapa | Pieza | Estado |
|---|---|---|---|---|---|
| D.5.PRO.1 | Configuración — protocolos de evaluación | Menú ⁞ | 1 | Configuración › Protocolos | Hecha |
| D.5.PRO.2 | Configuración — protocolo de evaluación (formulario) | MODIFICADA | 1 | Formulario del protocolo | Hecha |
| D.5.CRO.1 | Configuración — cronograma del ciclo | | 1 | Configuración › Cronograma | Hecha |
| D.5.CRO.1a | Configuración — cronograma del ciclo: menú ⁞ abierto | Menú ⁞ | 1 | Acciones de fila | Hecha |
| D.5.CRO.2 | Configuración — cronograma: agregar etapa | | 1 | Modal Etapa | Hecha |
| D.5.CRO.2a | Configuración — cronograma: modificar etapa | | 1 | Modal Etapa | Hecha |
| D.5.CRO.3 | Configuración — cronograma: publicar | | 1 | Confirmación Publicar cronograma | Hecha |
| D.5.PAR.1 | Configuración — parámetros | MODIFICADA | 1 | Configuración › Parámetros | Hecha |

## D.6 Mi evaluación (16)

| Código | Pantalla | Cambio | Etapa | Pieza | Estado |
|---|---|---|---|---|---|
| D.6.MIE.1 | Mi evaluación — en seguimiento | | 1 | `MiEvaluacionPage` › Resumen | Hecha |
| D.6.MIE.2 | Mi evaluación — notificada | | 1 | `MiEvaluacionPage` › Resumen (notificada) | Hecha |
| D.6.MIE.3 | Mi evaluación — presentar recurso | | 1 | Modal Presentar recurso | Hecha |
| D.6.MIE.4 | Mi evaluación — recusar al evaluador | | 1 | Modal «Presentar solicitud sobre el evaluador» | Hecha |
| D.6.MIE.5 | Mi evaluación — solicitar la evaluación | | 1 | Modal Solicitar la evaluación | Hecha |
| D.6.MIE.6 | Mi evaluación — sin evaluación | | 1 | Estado vacío | Hecha |
| D.6.MIE.7 | Mi evaluación — Compromisos | | 1 | Pestaña Compromisos (evaluado) | Hecha |
| D.6.MIE.7a | Mi evaluación — Compromisos: menú ⁞ abierto | Menú ⁞ | 1 | Acciones de fila | Hecha |
| D.6.MIE.8 | Mi evaluación — Evidencias | | 1 | Pestaña Evidencias (evaluado) | Hecha |
| D.6.MIE.8a | Mi evaluación — Evidencias: menú ⁞ abierto | Menú ⁞ | 1 | Acciones de fila | Hecha |
| D.6.MIE.9 | Mi evaluación — Seguimientos | MODIFICADA | 1 | Pestaña Seguimientos (evaluado) | Hecha |
| D.6.MIE.10 | Mi evaluación — Plan de desarrollo | | 1 | Pestaña Plan de desarrollo (evaluado) | Hecha |
| D.6.MIE.10a | Mi evaluación — Plan de desarrollo: menú ⁞ abierto | Menú ⁞ | 1 | Acciones de fila | Hecha |
| D.6.MIE.11 | Mi evaluación — Evaluaciones anteriores | | 1 | Pestaña Evaluaciones anteriores | Hecha |
| D.6.MIE.12 | Mi evaluación — registrar observaciones | MODIFICADA | 1 | Modal Registrar observaciones | Hecha |
| D.6.MIE.13 | Mi evaluación — plan de desarrollo: aceptar o devolver una acción | Menú ⁞ | 1 | Modal Aceptar o devolver acción | Hecha |

## D.7 Instrumentos y evidencias (9) — Etapa 2

| Código | Pantalla | Cambio | Etapa | Pieza | Estado |
|---|---|---|---|---|---|
| D.7.OBS.1 | Pauta de observación de clase | Propuesta | 2 | — | Fuera de alcance |
| D.7.ENC.1 | Encuestas — listado | | 2 | — | Fuera de alcance |
| D.7.ENC.2 | Encuestas — aplicar una encuesta | Propuesta | 2 | — | Fuera de alcance |
| D.7.ENC.3 | Encuesta anónima — respuesta del estudiante (portal) | Propuesta | 2 | Portal | Fuera de alcance |
| D.7.ENC.4 | Encuesta anónima — respuesta del acudiente (portal) | Propuesta | 2 | Portal | Fuera de alcance |
| D.7.ENC.5 | Encuestas — resultados agregados (evaluador) | Propuesta | 2 | — | Fuera de alcance |
| D.7.ENC.5a | Encuestas — resultados reservados (menos de 5 respuestas) | | 2 | — | Fuera de alcance |
| D.7.SIS.1 | Evidencia del sistema — resumen de Seguimiento de la enseñanza | Propuesta | 2 | — | Fuera de alcance |
| D.7.SIS.2 | Evidencia del sistema — adjuntar el resumen | Propuesta | 2 | — | Fuera de alcance |

## D.8 Exportación de resultados (2) — Etapa 3, provisional

| Código | Pantalla | Cambio | Etapa | Pieza | Estado |
|---|---|---|---|---|---|
| D.8.EXP.1 | Consolidado — exportación estructurada de resultados | Provisional | 3 | — | Fuera de alcance |
| D.8.EXP.2 | Consolidado — vista previa del archivo de exportación | Provisional | 3 | — | Fuera de alcance |
