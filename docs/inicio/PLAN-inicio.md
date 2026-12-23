# Inicio — plan e inventario

Rama `feat/modulo-inicio`. El contrato con el back está en [contrato-back.md](contrato-back.md).

## Qué es

- La primera vista del menú de todos los roles: `/app/inicio`.
- Es de solo consulta y enlaza a las vistas de origen. Solo guarda tres cosas: Personalizar, umbrales y plazos (engranaje), e Indicadores apagados y Corte.
- Se arma con **piezas genéricas** que el back llena. No se programa una pantalla por código H.

## Piezas del front

| Pieza | Pantallas que cubre |
|---|---|
| `InicioPage`: cabecera (saludo, filtros, Actualizar, Personalizar), zonas *Requiere su atención* e *Indicadores y gráficas*, columna derecha (Avisos y Configuración del Inicio) | Base de cada rol: `H.1.<ROL>.1` |
| `TarjetaInicio` por patrón (0 a 5), con ficha ⓘ, Ver ↗, Ampliar ⤢, engranaje, nivel, variación y estados vacíos | Todas las variantes de datos (`1c`, `1e`, `1f`, `1g`, `1j`, `ATE.1f`, `STE.1b`…) |
| `PanelAmpliar`: panel lateral con gráfica, tabla y *Ordenar por* | `SUP.1b`, `ATE.1a`, `ATE.1g` a `1n`, `ADM.1d`, `ADM.1l` |
| `PanelPersonalizar`: fijas con candado, *En mi Inicio*, *Disponibles*, arrastrar, Subir y Bajar, Nueva, Restablecer | `<ROL>.1a`, `ATE.1b` a `1d`, `ADM.1b` |
| Selector *Período del Inicio* y avisos de período | `ADM.1i`, `ADM.1j` |
| `DesglosePage`: filtros múltiples, *Agrupar por*, *Mostrar*, Corte, tabla con total, Exportar | `H.1.IND.1` a `IND.32` |
| `ModalConfigurarIndicador` y `ModalComparacion` (editar o consultar) | `H.1.IND.CNF.1` a `3*`, `H.1.CMP.1` a `3` |
| `ConsultaAcudientesPage` | `H.1.RGR.1b` |
| Accesos directos (rol sin tarjetas) | `H.1.GES.1b` |

## Fases

| Fase | Contenido | Estado |
|---|---|---|
| **0. Base y contrato** | Contrato, tipos, query keys, hooks y mutaciones (`src/features/inicio/api`), mocks con los datos del prototipo (`src/mocks/db/inicio`, `src/mocks/handlers/inicio.ts`) y pruebas del contrato (`inicio-api.test.ts`) | Hecha |
| 1. Inicio del Administrador del establecimiento (piloto) | Ruta `/app/inicio` (filtros en la URL) e ítem **Inicio** primero en el menú (mock); cabecera, zonas en mampostería, `TarjetaInicio` (patrones 0 a 5), Período del Inicio, estados vacíos, entorno de prueba, Avisos (`H.1.ADM.1`, `1c`, `1e`, `1g` a `1k`) | Hecha |
| 2. Personalizar y Ampliar | Panel Personalizar (fijas con candado, En mi Inicio, Disponibles, arrastrar y Subir/Bajar, Nueva y Descartar, Restablecer, punto de nuevas) y panel Ampliar (Ordenar por, gráfica completa en tendencias y mapas, tabla con mini barras y Total fijo) (`1a`, `1b`, `1d`, `1l`, `ATE.1a` a `1n`) | Hecha |
| 3. Los demás roles | Mocks de los 21 Inicios de rol y variantes (SUP; ATE, evaluador y sin datos; STE y sin datos; ADM y evaluador; GES y sin tarjetas; SSE, apoyo y coordinador; RES, evaluado y varios referentes; RGR y evaluado; ORI y evaluado; TSO) con el selector «Ver como»; Accesos directos (`GES.1b`); Consulta de los acudientes (`RGR.1b`, `/app/inicio/consulta-acudientes`); desgloses territoriales por Establecimiento u Oferente | Hecha |
| 4. Desgloses | `DesglosePage` en `/app/inicio/desglose/$codigo`: miga «← Inicio», filtros múltiples (búsqueda y Seleccionar todos con más de 8 opciones), Limpiar filtros, Agrupar por, Mostrar (excluidos), Corte, tabla con encabezado y Total fijos, paginación y Exportar. Hecha para los desgloses del establecimiento (`IND.2`, `2a`, `15` a `22`, `25`, `26`, `29`, `31`); los territoriales llegan con los datos del ATE (Fase 3) | Hecha |
| 5. Configuración | Engranaje en la tarjeta; `ModalConfigurarIndicador` (editar o *Ver configuración*: plazo editable solo para el ATE, umbrales opcionales en pareja, Medio menor que Alto, aviso «Configuración del indicador guardada.»); `ModalComparacion` (`CMP.1` a `3`); Configuración del Inicio en la columna derecha (Indicadores apagados con Horas efectivas, Corte de los indicadores), editable por el ATE y en consulta para el STE | Hecha |
| 6. Cierre | Sin conexión (`OfflineEmptyState`), e2e (`e2e/inicio.spec.ts`, 6 casos), pruebas de coherencia de todos los roles (`roles.test.ts`), sección `inicio` en CLAUDE.md | Hecha |

### Pendientes de las fases hechas
- ~~Listas de estudiantes de una cifra~~: hechas. `IND.3` en `/app/inicio/desglose/$codigo/estudiantes` (ojo *Ver estudiantes* en la fila del desglose) e `IND.4` como desglose sin agrupación con su nota.
- ~~Columnas genéricas en los desgloses~~: cada indicador trae las de su pantalla del prototipo (`src/mocks/db/inicio/desgloses-prototipo.ts`, generado de las 43 pantallas `H.1.IND.*`); en otra agrupación, el mock reparte el Total entre los grupos. PIAR y Apoyos ya tienen sus excluidos (`IND.10a`, `11a`, `18a`, `19a`).
- ~~Variantes ADM.1c, 1g y 1k~~: en «Ver como» (escalas distintas, sin pendientes ni datos, entorno de prueba).
- **Datos que no caben en los tipos** (los anotaron los mocks por rol): el nivel de Evaluación del Desempeño («Destacado») no es Bajo/Medio/Alto; la etiqueta de valoración por barra («· Alto») de Rendimiento por área. Hay que extender el contrato si se quieren tal cual. (El «qué falta» de SUP.1b y el «Reservado» de ATE.1n ya van como columnas de texto de Ampliar.)
- **Evaluación del Desempeño** no tiene rutas en el front: sus tarjetas van sin Ver.
- **Indicadores apagados y el Corte** en los mocks viven en memoria: una recarga los reinicia.
- El **engranaje** llega con sus modales (Fase 5).
- **Restablecer** guarda al instante (el back es quien conoce el orden de origen del catálogo); lo demás de Personalizar solo se guarda con «Guardar».
- **Ver ↗** lleva a la vista de origen, que todavía no aplica los filtros del Inicio; el desglose no recibe aún los filtros de la cabecera.
- La franja **«Entorno de prueba…»** sale solo en el Inicio. La guía la pide fija arriba de todas las pantallas, así que su lugar definitivo es el layout.
- Con el back real, `/app/inicio` queda bloqueada hasta que exista el ítem de menú **Inicio** (pregunta 3 del contrato). Mientras tanto, `/app` sigue aterrizando en el primer ítem del menú.

## Catálogo de tarjetas por rol (Guía, Sección 23)

| Rol | Requiere su atención (fijas) | Indicadores y gráficas (quitables) |
|---|---|---|
| Superadministrador (SUP) | Cuentas bloqueadas o sin segundo factor; Valores de lista o catálogos inactivos en uso; Registros vencidos por política de conservación; Información pendiente de los establecimientos; Cuentas con el enlace de contraseña vencido | Establecimientos y funcionarios activos; Licencia de la instalación; Solicitudes de ampliación del cupo en trámite; Funcionarios por rol; Tarjetas propias por estado; Actividad de la Bitácora por módulo; Restauraciones de información por mes; Inicios de sesión exitosos y fallidos por día; Personas con sesión en los últimos 30 días, por perfil; Sesiones abiertas ahora, por perfil; Eventos de seguridad por tipo; Cuentas con segundo factor; Descargas y exportaciones por módulo |
| Administrador territorial (ATE) | Proyecciones de cupo por aprobar; Solicitudes de retiro por decidir; Demanda no atendida; Establecimientos con demanda no atendida; Ciclos de rectores y recursos que le corresponden | Cupos frente a reservas de la entidad; Avance de la matrícula; Estudiantes fuera de matrícula; Deserción escolar; Ausentismo (en sesiones); Eficiencia docente por establecimiento; Rendimiento académico por establecimiento; Alertas abiertas por señal; Evolución de las alertas por mes; Convivencia por tipo de situación; Actividad de la Bitácora por módulo de sus establecimientos; Avance de la evaluación de desempeño (y de rectores); los 15 indicadores |
| Supervisor territorial (STE) | Demanda no atendida; Establecimientos con demanda no atendida | Las del ATE sobre sus establecimientos a cargo, con *Ver configuración* |
| Administrador del establecimiento (ADM) | Inscripciones Pendientes por admitir; Solicitudes de corrección de datos; Orientaciones sin responder; Períodos de evaluación por cerrar; Alertas Crítico o Vital abiertas | Matrícula por sede y jornada; Ocupación de cupos; Deserción escolar; Asistencia del establecimiento; Ausentismo por sede y nivel; Rendimiento por sede, jornada y nivel; Eficiencia docente; Avance de la planeación, la calificación y la asistencia; Alertas abiertas por señal; Convivencia; Mapeo BAP; Señales de salud mental; Bitácora y Descargas de su establecimiento; Avance de la evaluación de desempeño; los 11 indicadores |
| Gestor administrativo (GES) | Inscripciones y reservas por gestionar; Reservas por confirmar; Traslados en trámite; Solicitudes de corrección de datos | Inscripciones por estado; Ocupación de cupos y reservas por grado; Matrícula por tipo; Calidad de la información de matrícula; los 9 indicadores |
| Supervisor de sede (SSE) | Inasistencia que alcanzó el umbral de intervención; Situaciones Tipo II o III abiertas; Citaciones y compromisos vencidos | Deserción de la sede; Asistencia de la sede por grupo y día; Rendimiento por grado y grupo; Avance de la enseñanza por docente; Eficiencia docente por docente; Alertas por señal; Convivencia; Casos de convivencia por estado; Salud mental; Mapeo BAP; los 11 indicadores |
| Responsable de enseñanza (RES) | Clases de hoy sin asistencia registrada; Estudiantes con Bajo o por nivelar en mis áreas; Mensajes sin leer; Estudiantes con alerta en mis grupos; Actividades por calificar; Mi agenda de hoy; Cierre del período en N días | Asistencia por grupo; Asistencia por área que dicto; Rendimiento por área que dicto; Distribución de valoraciones por [Ejecución]; Avance de la planeación y la calificación por grupo; Entregas en línea a tiempo; Mis registros a tiempo; Ausentismo crónico en mis grupos |
| Responsable de grupo (RGR) | Las del RES + Ausencias por justificar; Alertas del grupo; Observación del período por registrar | Las del RES + Asistencia del grupo por día; Rendimiento académico (RA) del grupo; Estudiantes en riesgo por señal; Convivencia (Tipo I); Eficiencia docente de su grupo; Regularidad de consulta de los acudientes |
| Profesional de orientación (ORI) | Remisiones y acompañamientos por atender; PIAR por revisar o renovar | Rendimiento y asistencia de los grupos de sus sedes; Eficiencia docente por docente; Seguimiento por nivel de riesgo; Casos de orientación por estado; Ruta de Reintegración con acción vencida; Mapeo BAP; Salud mental; Evolución de las alertas; Convivencia; los 9 indicadores |
| Profesional de trabajo social (TSO) | Casos con acción o visita vencida; Casos nuevos sin primer contacto; Caracterización por completar; Actas de novedad de retiro por firmar | Mis casos por etapa; Resultado de mis casos cerrados; Visitas por mes; los 9 indicadores |

Las variantes de Evaluación del Desempeño (evaluado, evaluador, apoyo del evaluador, evaluador de rectores y superior jerárquico) suman tarjetas al rol: *Mi evaluación*, *Seguimientos y notificaciones*, *Mi nivel y mi puntaje*, *Evaluaciones a mi cargo* y *Evidencias y comentarios pendientes*.

El portal (acudiente y estudiante, `H.1.ACU.*` y `H.1.EST.*`) no está en las 150 pantallas de este corte.

2026-12-17: Inicio del estudiante (`H.1.EST.1`, `1a` y `1b`) en el front: `PERFIL` (`perfilActivo()`) en todas las llamadas del Inicio y en sus query keys, Inicio plano sin zonas por estudiante (cabecera «Hola, Ana»), `maximo` en la tendencia de notas y mocks `tarjetas-est.ts` (Ana 6°A y Valeria 10°B con servicio social en Anillo).

## Fuera de alcance de este módulo

- **Tarjetas del Inicio (S.14)**, el constructor del Superadministrador. Es de Administración del Sistema y va aparte.
- Que cada vista de origen acepte los filtros que manda el Inicio (Sede, Jornada, Nivel, Grupo y Período por posición). Se anota como pendiente por vista cuando se conecte cada *Ver*.
