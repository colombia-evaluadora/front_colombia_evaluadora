# Evaluación del Desempeño — plan

Rama `feat/evaluacion-del-desempeno`. El inventario de las 116 pantallas está en [inventario.md](inventario.md) y el contrato propuesto para el back, en [contrato-back.md](contrato-back.md).

Fuentes:
- Prototipo navegable, módulo **D** (control-escolar-doc.pages.dev), extraído el 04/12/2026: 114 pantallas del módulo y 2 del Portal del acudiente y del estudiante (D.7.ENC.3 y D.7.ENC.4).
- Guía de Diseño UX, Sección 24 «Pantallas de Evaluación del Desempeño».
- Informe «Evaluación del Desempeño» (las secciones y reglas que cita cada pantalla).

## Qué es

- Un módulo del menú con las vistas **Ciclos**, **Evaluaciones**, **Recursos y solicitudes**, **Consolidado** y **Configuración**, según los permisos, y al final **Mi evaluación**, la opción personal de todo funcionario evaluable.
- No hay back todavía. Se construye contra mocks de MSW que cumplen el contrato propuesto, como el Inicio.

## Reglas que atraviesan todo el módulo

- **Reserva (Regla 3):** ninguna lista, exportación, aviso ni correo muestra calificaciones. La calificación y el nivel solo los ven el evaluador y el evaluado, este desde que la evaluación está Notificada (Regla 18). El apoyo del evaluador no ve la Valoración ni el Plan de desarrollo.
- **Funciones, no roles (Regla 10):** Apoyo del evaluador, Evaluador de rectores y Superior jerárquico son designaciones del proceso. El evaluador es el rector por cargo.
- **Alcance por función:** en Evaluaciones, lo que ve cada persona sale de su función en cada caso (evaluador, apoyo, superior), no de las asignaciones por Sede y Jornada. Lo resuelve el back; el front dibuja según la función que llega en cada evaluación.
- **Días hábiles (Regla 9):** los plazos cuentan días hábiles administrativos y vencen a las 11:59 p. m. El front muestra los plazos que calcula el back; no los calcula.
- **Marcas, no estados:** «Con solicitud sobre el evaluador» y «Plazo vencido» van debajo del nombre, como las demás marcas de fila.
- **Nada se elimina:** las evidencias se retiran, las evaluaciones se anulan con motivo, los protocolos usados se versionan o se inactivan, los ciclos se cierran. Todo queda en la Bitácora.

## Cómo se adapta el prototipo a las reglas de UI del proyecto (CLAUDE.md §13)

- **Menú ⁞ por fila:** el prototipo lo dibuja en todos los listados. Aquí va como íconos por fila con `AccionesFila`, con «Ver detalle» de primero. Por eso las 24 pantallas «modificadas» cuyo único cambio es la medida del menú ⁞ no piden nada propio.
- **Sí/No:** interruptor dentro de `MarcoOpciones` (p. ej. autorizar la notificación electrónica).
- **Volver:** la miga del encabezado («← Evaluaciones › Juan Ramírez»), nunca un botón suelto.
- **Ver detalle:** `FichaDatos` para los datos de solo lectura.
- **Guardar sin cambios deshabilitado** y «Cerrar» en lugar de «Cancelar» mientras no haya cambios, en todos los formularios.
- **Confirmaciones:** el primario es azul salvo en lo que borra o apaga un registro (Anular, Excluir del ciclo, Retirar evidencia van en rojo).
- **Exportar:** el menú común Excel / PDF de `ExportDialog`.

## Piezas del front

| Pieza | Pantallas |
|---|---|
| `CiclosPage`: listado de ciclos del establecimiento (Administrador del establecimiento), abrir y cerrar | `D.1.CIC.1` a `4` |
| `CicloDetallePage`: avance por etapa y cantidades por estado; pestaña Participantes | `D.1.CIC.5`, `D.1.PAR.1` a `6` |
| Vista del Administrador territorial: ciclo de rectores (abrir, evaluador de rectores, superior jerárquico) y ciclos de los establecimientos (reabrir) | `D.1.REC.1` a `7` |
| `EvaluacionesPage`: listado por función, filtros, anular (antes y después de En firme) | `D.2.LIS.1` a `6` |
| `FichaEvaluacionPage` con pestañas: Resumen, Compromisos, Evidencias, Seguimientos, Valoración, Valoración preliminar, Notificación y recursos, Plan de desarrollo | `D.2.FIC.1` a `20d` |
| Modales de la ficha (compartidos con Mi evaluación): proponer y aceptar compromiso, aportar y retirar evidencia, registrar seguimiento, registrar valoración, notificar, plan de desarrollo, reasignar evaluador | `D.2.FIC.6` a `19`, `D.6.MIE.12`, `13` |
| Documentos PDF (por el `reporting-service`): protocolo y edicto | `D.2.DOC.1`, `2` |
| `RecursosSolicitudesPage`: recursos (reposición y apelación) y solicitudes sobre el evaluador (impedimento y recusación) | `D.3.REC.1` a `5`, `D.3.SOL.1` a `3` |
| `ConsolidadoPage`: avance y resultados agregados, con celdas reservadas | `D.4.CON.1`, `2` |
| Configuración: protocolos (versionados), cronograma (constructor de etapas, publicar) y parámetros | `D.5.PRO.1`, `2`, `D.5.CRO.1` a `3`, `D.5.PAR.1` |
| `MiEvaluacionPage`: la ficha vista por el evaluado, con sus acciones (recurso, recusar, solicitar la evaluación, autorizar notificación electrónica) y Evaluaciones anteriores | `D.6.MIE.1` a `13` |
| Etapa 2 (oculta hasta su disponibilidad): pauta de observación, encuestas anónimas, evidencia del sistema | `D.7.*` |
| Etapa 3 (provisional): exportación estructurada | `D.8.EXP.1`, `2` |

La ficha se construye una vez y se reusa: el evaluador, el apoyo, el superior y el evaluado ven la misma ficha con las pestañas y acciones que les tocan. Las variantes «(evaluado, Mi evaluación)» del prototipo son la misma pieza con otra función.

## Rutas propuestas

Todas bajo `/app/evaluacion-desempeno/` (sin params junto a hermanos estáticos, CLAUDE.md §4):

| Ruta | Vista |
|---|---|
| `ciclos` | Ciclos (del establecimiento o, para el territorial, ciclo de rectores y ciclos de los establecimientos) |
| `ciclos/detalle/$id` | Detalle del ciclo con Participantes |
| `evaluaciones` | Evaluaciones |
| `evaluaciones/detalle/$id` | Ficha de la evaluación (`?pestana=`) |
| `recursos-solicitudes` | Recursos y solicitudes sobre el evaluador (`?pestana=`) |
| `consolidado` | Consolidado (`?pestana=avance\|resultados`) |
| `configuracion` | Configuración (`?pestana=protocolos\|cronograma\|parametros`) |
| `configuracion/protocolos/agregar`, `configuracion/protocolos/editar/$id` | Formulario del protocolo |
| `mi-evaluacion` | Mi evaluación (`?pestana=`) |

## Fases

| Fase | Contenido | Estado |
|---|---|---|
| **0. Base y contrato** | Plan, inventario, contrato validado contra las 116 pantallas; tipos, filas, query keys (`desempenoKeys`), contexto por función y mocks por función (Administrador territorial, Supervisor territorial, rector evaluador, apoyo, evaluado, evaluador de rectores, superior jerárquico) con el selector «Ver como»; listas de valores `ED_*`; grupo del menú (mock) | Hecha |
| 1. Configuración | `/app/evaluacion-desempeno/configuracion` con pestañas en la URL: protocolos (listado con buscador y filtro Estado, Ver detalle, Modificar solo si no se usó, Nueva versión, Inactivar/Activar; formulario con constructor de competencias y su modal), cronograma (año y calendario en la URL, constructor de etapas con su modal, pesos que suman 100, Guardar y Publicar con versión nueva sobre uno publicado) y parámetros. Reglas puras en `lib/cronograma.ts` y `lib/protocolo.ts`, compartidas con el mock. Pruebas: `lib/*.test.ts` y `api/configuracion-api.test.ts` | Hecha |
| **2. Ciclos y participantes** | `/app/evaluacion-desempeno/ciclos` (ítem 301; el grupo apunta aquí): vista del establecimiento (listado solo con cantidades, Abrir ciclo con cronograma y protocolo congelados, Cerrar con el conteo por estado) y vista territorial con pestañas Ciclos de los establecimientos (Reabrir) y Ciclo de rectores (abrir, evaluador de rectores, superior jerárquico; estado vacío). `ciclos/detalle/$id` con Avance (por etapa y por estado, sin nombres) y Participantes (buscador y filtros, Ver participante en `FichaDatos`, Agregar con constructor de períodos y cálculo del back, Excluir, Reincorporar, Designar apoyo). Datos: `mocks/db/evaluacion-desempeno/evaluaciones.ts` (entidad central, un participante = una evaluación) y `ciclos.ts`; handlers en `evaluacion-desempeno-ciclos.ts`. Reglas puras en `lib/participantes.ts`. Pruebas: `lib/participantes.test.ts` y `api/ciclos-api.test.ts` | Hecha |
| **3a. Evaluaciones y ficha (primera parte)** | `/app/evaluacion-desempeno/evaluaciones` (ítem 302): listado por función (evaluador, apoyo, superior jerárquico; el Administrador territorial ve su alcance sin ficha), filtros Ciclo, Estado, Tipo de evaluado y Con pendientes en el buscador, marca «Con solicitud sobre el evaluador», Exportar, Recordar compromisos, acciones por fila según `puede` (Abrir ficha, Registrar seguimiento, Aportar evidencia, Registrar valoración final, Anular con motivo; territorial: Reasignar al evaluador y Anular por decisión de autoridad con soporte). `evaluaciones/detalle/$id?pestana=`: estructura completa de pestañas según `pestanas` del back (mapa pestaña → componente en `components/ficha/mapa-pestanas.ts`), con Resumen (y el plan del ciclo anterior), Compromisos (proponer, aceptar o devolver, ver), Evidencias (aportar con hasta 5 archivos, ver, ver archivos, retirar lo propio) y Seguimientos (todos los ítems; registrar el evaluador y observaciones del apoyo con el mismo modal). Modales con la función y las banderas de la ficha, listos para Mi evaluación. Datos: `mocks/db/evaluacion-desempeno/ficha.ts`; handlers en `evaluacion-desempeno-evaluaciones.ts`. Reglas puras en `lib/ficha.ts`. Pruebas: `lib/ficha.test.ts` y `api/evaluaciones-api.test.ts` | Hecha |
| **3b. Evaluaciones y ficha (segunda parte)** | Pestañas de la ficha `?pestana=valoracion`, `valoracion-preliminar`, `notificacion` y `plan` (en `components/ficha/mapa-pestanas.ts`). Valoración (solo el evaluador): un bloque por valoración del ciclo con peso y estado, borrador con puntaje, sustento y evidencias por competencia, vista previa de promedios, calificación (dos decimales), final (redondeada al final) y nivel; Guardar borrador y Registrar (final e intermedia) con su confirmación, aviso de la segunda No satisfactoria y Deshacer tras usar la preliminar. Valoración preliminar: el apoyo la escribe y la envía (solo lo enviado llega al evaluador); el evaluador la ve y la usa como base; estado vacío. Notificación y recursos: personal (citación y «Asistió» desde la fecha), electrónica (si el evaluado la autorizó) y por edicto (desfijación del back en días hábiles), confirmación por tipo, protocolo firmado y «Protocolo (PDF)» / «Edicto (PDF)» por el `reporting-service` (`ed-protocolo`, `ed-edicto`); el superior la consulta. Plan de desarrollo: acciones con concertación y estado, proponer, registrar y ver avances, cerrar (y aceptar o devolver para el evaluado, fase 4). Reglas puras en `lib/valoracion.ts`; datos en `mocks/db/evaluacion-desempeno/valoracion.ts`; handlers en `evaluacion-desempeno-valoracion.ts`. Pruebas: `lib/valoracion.test.ts` y `api/valoracion-api.test.ts` | Hecha |
| **4. Mi evaluación** | `/app/evaluacion-desempeno/mi-evaluacion?pestana=` (ítem 306, el último del grupo): la ficha con la función evaluado (`GET /mi-evaluacion`; estado vacío «No tiene una evaluación de desempeño en curso.»), con aviso de la etapa o de la notificación y siempre las pestañas Resumen, Compromisos, Evidencias, Seguimientos, Valoración, Plan de desarrollo y Evaluaciones anteriores. Resumen del evaluado (`components/mi-evaluacion/resumen-evaluado.tsx`): en seguimiento, evaluador, seguimientos y compromisos, atajos (aportar evidencia, registrar observaciones, aceptar o devolver un compromiso, presentar solicitud sobre el evaluador), interruptor de la notificación electrónica y «Solicitar la evaluación» si venció la valoración; desde Notificada, calificación final, nivel y promedios, Presentar recurso, la solicitud sobre el evaluador y «Ver protocolo (PDF)». Modales: recurso, recusación, solicitar la evaluación y observaciones del evaluado en cada seguimiento (`dialogos-mi-evaluacion.tsx`); pestaña Evaluaciones anteriores (`ficha/anteriores-tab.tsx`). «Ver como»: Docente evaluado (Juan Ramírez, en seguimiento), Docente evaluado · notificada (Samuel Bernal) y Docente evaluada · en recurso (Luisa Duarte). Recursos y solicitudes guardados en la evaluación para la fase 5 (`mocks/db/evaluacion-desempeno/recursos.ts`). Reglas puras en `lib/mi-evaluacion.ts`; handlers en `evaluacion-desempeno-mi-evaluacion.ts`. Pruebas: `lib/mi-evaluacion.test.ts` y `api/mi-evaluacion-api.test.ts` | Hecha |
| **5. Recursos y solicitudes** | `/app/evaluacion-desempeno/recursos-solicitudes?pestana=recursos\|solicitudes` (ítem 303, menuOrder 2); el detalle del recurso es un modal sobre el listado (`?recurso=id`, también desde Mi evaluación) y la ruta vieja `recursos-solicitudes/detalle/$id` redirige a él. Recursos: listado sin calificaciones (Evaluado con la marca «Plazo vencido», Tipo de recurso, Presentado, Resuelve, Estado; «Buscar por nombre» y filtro Estado en el buscador), Ver detalle y Resolver recurso (evaluador, reposición) o Resolver apelación (superior); modal de la decisión (ninguna marcada, botón inactivo hasta elegir y escribir; con Modifica el aviso de D.3.REC.2b); valoración ajustada (de una a tres valoraciones, puntaje anterior → ajustado con su sustento, vista previa antes → después de la valoración, la final y el nivel con `vistaPreviaAjuste`, motivación); detalle del recurso con quién resolvió y las versiones de la valoración (Vigente), solo para quien resolvió y el evaluado (Regla 3). Al resolver, la evaluación vuelve a Notificada (con la ajustada vigente si se modificó; la versión anterior se conserva, Regla 19) y se avisa al evaluado sin calificaciones; Mi evaluación muestra el aviso con «Ver el recurso». Solicitudes: listado (Evaluado, Evaluador —oculto para el evaluador—, Tipo de solicitud, Presentada, Estado; «Buscar por evaluado o evaluador», filtros Tipo y Estado), Ver detalle, Decidir (superior: Aceptada con evaluador sustituto o Rechazada, motivación; quita la marca y, aceptada, cambia el evaluador) y Presentar impedimento (evaluador: evaluación de su lista, causal, hasta 3 soportes; pone la marca y bloquea la valoración final y la notificación). Datos: `mocks/db/evaluacion-desempeno/recursos.ts` (versiones de la valoración, resolver, decidir; Luisa Duarte con las cifras de D.3.REC.4 y 5, Rosa Beltrán, un recurso ya resuelto con Confirma, Sandra Pineda y el impedimento de Hugo Prieto); handlers en `evaluacion-desempeno-recursos.ts`. Reglas puras en `lib/recursos.ts`. Pruebas: `lib/recursos.test.ts` y `api/recursos-api.test.ts` | Hecha |
| **6. Consolidado y cierre** | `/app/evaluacion-desempeno/consolidado?pestana=avance|resultados` (ítem 304, menuOrder 3). Lo ven el Administrador del establecimiento (el suyo) y los roles territoriales (su alcance), con `puede_ver_consolidado` en el contexto; los demás, un aviso (y 403 del mock). Avance (D.4.CON.1): una fila por ciclo con las cantidades por estado, sin nombres; «Buscar por establecimiento» y Ciclo en el buscador; Exportar. Resultados agregados (D.4.CON.2): solo En firme, «Agrupar por» (`ED_AGRUPAR_CONSOLIDADO`: Establecimiento, Sede, Tipo de evaluado, Área de gestión evaluada) en la línea del buscador, «Evaluaciones en firme» y los tres niveles; el mock reserva las celdas con la regla pura de `lib/consolidado.ts` (menos que el grupo mínimo de los parámetros, también el 0, y la más pequeña de las demás si quedaba una sola) y el front escribe «Reservado» con un ⓘ que explica el motivo; vacío «No hay resultados en firme para mostrar.»; Exportar con el menú común (`ed-consolidado`, con `VISTA`). Datos: `mocks/db/evaluacion-desempeno/consolidado.ts` (sede de cada evaluado y niveles más repartidos en IE Central 2025 para que haya filas sin reservas); handlers en `evaluacion-desempeno-consolidado.ts`. Pruebas: `lib/consolidado.test.ts`, `api/consolidado-api.test.ts` y los e2e del módulo (`e2e/evaluacion-desempeno.spec.ts`, 7 casos). Sección del módulo en CLAUDE.md §6 y la ruta en el árbol de §4. Las tarjetas del Inicio no están en esta rama (viven en `front_inicio`): sus «Ver» se conectan al fusionar | Hecha |
| 7. Etapas 2 y 3 | Ocultas hasta su disponibilidad | Fuera de alcance por ahora |

## Pendientes y decisiones abiertas

- **Código repetido** en el prototipo: `D.2.FIC.5a` tiene dos pantallas publicadas (las dos con la misma nota). En este plan la segunda se llama `D.2.FIC.5a-bis` («tras usar la preliminar como base»). Hay que pedir que se renombre.
- **Revisión de las pantallas del prototipo:** antes de construir cada fase se revisan sus capturas y su texto, y al terminarla se comparan lado a lado con lo construido y contra CLAUDE.md §13. La primera validación del contrato contra las 116 pantallas está en [validacion-pantallas.md](validacion-pantallas.md).
- **Propuestas por validar** que el informe no fija: se construyen como dice el prototipo y se marcan en el contrato.
- **Dependencias de otros módulos:** funcionarios con ficha (participantes), Configuración de Reportes (protocolo y edicto en PDF), Bitácora › Evaluación del Desempeño, notificaciones (campana) y el menú de roles (Mi evaluación con el Acceso bloqueado).
- **Tarjetas del Inicio** de este módulo (Mi evaluación, Evaluaciones a mi cargo, Avance de la evaluación, Apelaciones por resolver…): el Inicio vive en otra rama (`front_inicio`); al fusionar, sus «Ver» deben llevar a `mi-evaluacion`, `evaluaciones`, `consolidado` y `recursos-solicitudes` (rutas de `paths.ts`).

## Cierre de la Etapa 1 (fase 6)

Las 105 pantallas de la Etapa 1 están hechas; las 11 de las Etapas 2 y 3 (D.7 y D.8) quedan fuera de alcance. Lo que queda abierto:

- **Back:** todo el módulo corre contra mocks. El contrato propuesto (`contrato-back.md`) lleva 59 preguntas abiertas; las que más cambian el front son el paso a En firme (1 y 55: ningún flujo lleva hoy una evaluación a En firme, son datos), la Anulada (2), los días hábiles y festivos (5 y 42), las competencias del protocolo para cada tipo de evaluado (17, 26, 34 y 49) y la reserva de celdas del consolidado (56 a 59).
- **Menú real:** los ítems 300 a 306 tienen que existir en TMENU y llegar en `/eval-col/my-menus` para cada rol; Mi evaluación, con el Acceso bloqueado (el establecimiento no puede ocultarla).
- **Dependencias de otros módulos:** funcionarios con ficha (participantes y sede), Configuración de Reportes (`ed-protocolo`, `ed-edicto`, `ed-evaluaciones`, `ed-consolidado`), Bitácora › Evaluación del Desempeño, la campana de avisos y las tarjetas del Inicio (arriba).
- **Decisiones tomadas en el front que el back debe confirmar:** Consolidado y Recursos abren sin filtro (preguntas 54 y 57); el 0 también se reserva (56); el ciclo de rectores no entra en el consolidado (58); el área de gestión se calcula por competencias (59).
- **Pruebas:** reglas puras y contrato de cada área en `src/features/evaluacion-desempeno/**/*.test.ts`; recorrido principal en `e2e/evaluacion-desempeno.spec.ts` (no corre en CI, como los demás e2e).
- **Evidencia del sistema (D.7.SIS, Etapa 2, 15/12/2026):** en Mi evaluación › Evidencias, el resumen de Seguimiento de la enseñanza del período vigente (`GET /mi-evaluacion/evidencia-sistema`) con No adjuntar (`PUT …/descartar`) y Adjuntar como evidencia (`POST`; tipo Planeación o registro académico y fecha de hoy los fija el back). Se decide una vez por período. El código del tipo en el mock pasó de `PLANEACION_REGISTRO` a `REGISTRO_ACADEMICO`, el del back.
- 2026-12-15: Etapa 2, pauta de observación (D.7.OBS.1) y encuestas (D.7.ENC.1 a 5a, portal ENC.3 y 4) contra los endpoints de sso V894-V898; mocks en `evaluacion-desempeno-instrumentos.ts`. El evaluado todavía no abre los resultados desde Mi evaluación.

## Ajustes por la auditoría contra el informe (15/12/2026)

- Meses acumulados en meses de 30 días (Sección 3.2); antes 365/12. Las cifras de D.1.PAR.1 del mock cambian una décima.
- Tipo de evaluado con encargo: Coordinador tres meses o más, el cargo al evaluar; menos, Docente (Sección 3.2).
- Protocolo: nombre 3–100, acto de adopción 5–200, versión desde 1; competencia: nombre 3–100, descriptor 10–1000, peso 1–100 y área de gestión obligatoria en las funcionales salvo las solo de Docente orientador (Sección 8.1).
- Cronograma: Notificación y recursos obligatoria y de 2 a 8 etapas (Sección 8.2). Parámetros de 1 a 30 días, notificación electrónica hasta 15 y recordatorio no mayor que los días para resolver (Sección 8.3).
- Lugar de la citación hasta 150; motivos, motivación y causal con mínimo 20 (Secciones 5.1 a 5.3).
- Versión del protocolo como texto de 1 a 20 (Sección 8.1); la versión nueva propone el número siguiente si la anterior es numérica.
- Compromiso y acción del plan Devueltos: quien los propuso los ajusta y los vuelve a proponer (`PUT /compromisos/:id`, `PUT /acciones/:id`; Secciones 4.2 y 6). Las acciones se proponen desde Notificada.
- Acto de designación (evaluador de rectores y superior): opcional, de 5 a 200 si se llena (Sección 7.1).
- Cambio de rector (Regla 28, Sección 3.4): al cambiar el rector del establecimiento, el back traspasa al nuevo las evaluaciones En seguimiento de los ciclos abiertos, deja la reasignación en el historial y le avisa (`ED_EVALUACIONES_TRASPASADAS`). Sin rector nuevo o si el nuevo participa en el ciclo, reasigna la entidad territorial.
- Presentar recurso: el título dice el tipo elegido («Presentar reposición» o «Presentar apelación») y los días salen del parámetro (`dias_resolver_recursos` de Mi evaluación; Sección 5.2).
