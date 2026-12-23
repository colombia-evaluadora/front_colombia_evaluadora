# Portal del acudiente y del estudiante: Seguimiento (W.8 a W.15)

Contrato front ↔ SSO (2026-12-15). Todo por `evalCol` (`/eval-col/...`), roles `CEVAL-ACUDIENTE` y `CEVAL-ESTUDIANTE`.
`MATRICULA` es la del selector de la cabecera (`useEstudiantePortal().estudiante.matriculaId`). Matrícula que no es suya o no está
a su cargo: **403 «El estudiante no está a su cargo.»**. Campos en snake_case. Mismas convenciones que `contrato-academico.md`
(subtítulo «Ana Ruiz Gómez · IE Central · Sexto · 6°A · Mañana · 2027», contexto en `GET /portal/academico/contexto`).

Fuente de las pantallas: capturas y notas en `scratchpad/proto/portal-w815/` (`W.*.png`, `textos.txt`, `notas.txt`).

## Menú (V881)

Grupo `PORTAL_SEGUIMIENTO` «Seguimiento» (orden 40). Ruta → ítem → quién:

| Pantalla | Ruta | TMENU | Acudiente | Estudiante |
|---|---|---|---|---|
| W.8 Anotaciones y reconocimientos | `/app/portal/anotaciones` | `PORTAL_ANOTACIONES` | sí | sí |
| W.9 Observaciones y sugerencias | `/app/portal/observaciones` | `PORTAL_OBSERVACIONES` | sí | sí |
| W.10 Citaciones | `/app/portal/citaciones` | `PORTAL_CITACIONES` | sí | no |
| W.11 Compromisos | `/app/portal/compromisos` | `PORTAL_COMPROMISOS` | sí | no |
| W.12 Procesos disciplinarios | `/app/portal/procesos-disciplinarios` | `PORTAL_PROCESOS` | sí | no |
| W.13 Plan de acompañamiento (plan + PIAR) | `/app/portal/plan-de-acompanamiento` | `PORTAL_PLAN` | sí | no |
| W.14 Actividades y servicio social | `/app/portal/actividades-y-servicio-social` | `PORTAL_ACTIVIDADES` | sí | sí (solo Media) |
| W.15 Familia y vivienda | `/app/portal/familia-y-vivienda` | `PORTAL_FAMILIA` | sí | no |

El estudiante que no es de Media entra a Actividades y ve «Esta opción es para el estudiante de Media.» (`aplica: false`).

## Endpoints

Lecturas: `GET`, `?MATRICULA`. Escrituras: ver cada pantalla. Prefijo nuevo `/portal/seguimiento/...`; lo que ya existe se reutiliza.

### W.8 Anotaciones y reconocimientos (acudiente y estudiante)

`GET /portal/seguimiento/anotaciones?MATRICULA` → filas, por fecha descendente:
`{ id, tipo: "ANOTACION"|"RECONOCIMIENTO", fecha, codigo, titulo, detalle, valoracion: "POSITIVO"|"NEGATIVO"|null, situacion: "TIPO_I"|"TIPO_II"|"TIPO_III"|null, registrado_por }`.
- Anotación: `codigo` P03/N07, `titulo` la descripción del código, `detalle` la observación, `valoracion` por el tipo del código. `id` es el de su tabla: una anotación y un reconocimiento pueden repetirlo, la clave de fila es `tipo` + `id`.
- Reconocimiento: `codigo` null, `titulo` el tipo («Izada de bandera»), `detalle` el motivo («Día del idioma»), `valoracion` null, `registrado_por` quien lo otorga.
- **No viene**: lo anulado, la marca Preocupa la permanencia (la anotación sí sale, sin la marca) ni lo sensible. En Tipo II y III solo `codigo` y `titulo` (`detalle` y `registrado_por` null; se muestra «—»); `situacion` solo se informa en Tipo II y III (chip). Reglas 5 y 16.
- Pantalla: tabla Fecha · Tipo · Detalle · Valoración · Registrado por. Aviso arriba si hay una citación por confirmar (se toma de W.10): «Tiene una citación por confirmar: 15/05/2027, 7:00 a. m., Coordinación.» + «Ver citaciones». Vacío: «Aún no hay anotaciones ni reconocimientos.»

### W.9 Observaciones y sugerencias (existe, V637)

`GET /portal/observaciones-sugerencias?FK_TMATRICULA` → `{ fk_tperiodo_evaluacion, periodo_nombre, periodo_orden, anio, pk, fecha, titulo, observacion }`, agrupadas por período en el front, de la más reciente a la más antigua; sin autor. Cabecera: `GET /portal/observaciones-sugerencias/matricula`. Selector de estudiantes: `GET /portal/mis-estudiantes`.

### W.10 Citaciones (solo acudiente)

`GET /portal/seguimiento/citaciones?MATRICULA` → filas de la más próxima a la más antigua (por fecha descendente):
`{ id, fecha_hora, lugar, motivo, estado: "PROGRAMADA"|"CONFIRMADA"|"ASISTIO"|"NO_ASISTIO"|"CANCELADA", puede_confirmar }`.
`lugar` ya lleva la sede («Coordinación, sede IE Central», con el nombre de la sede del grupo); `motivo` es el texto para el acudiente (si no hay, el nombre del motivo). **Sin el resumen de la reunión** (Regla 25). No trae las Por programar. La citación Realizada (descargos hechos) sale como `ASISTIO`.
`POST /portal/seguimiento/citaciones/:ID/confirmar` (sin body) → `{ id, estado: "CONFIRMADA" }`. Solo desde Programada; repetirlo sobre una Confirmada no falla; otro estado 400 «La citación no se puede confirmar.»; no existe 404 «La citación no existe.».
Pantalla: tabla Fecha y hora · Lugar · Motivo · Estado; **Confirmar que la recibí** solo en las Programadas. Chips: Programada, Confirmada, Asistió, No asistió, Cancelada.

### W.11 Compromisos (solo acudiente)

`GET /portal/seguimiento/compromisos?MATRICULA` → un elemento por compromiso, del más reciente al más antiguo:
`{ id, tipo: "ACADEMICO"|"CONVIVENCIA", estado: "PENDIENTE_ACEPTACION"|"VIGENTE"|"CUMPLIDO"|"INCUMPLIDO", fecha, fecha_revision, puede_aceptar, items: [{ orden, descripcion, responsable: "Estudiante"|"Acudiente"|"Institución", plazo }] }`.
Título «Compromiso académico» o «Compromiso de convivencia». `POST /portal/seguimiento/compromisos/:ID/aceptar` → `{ id, estado: "VIGENTE" }`; solo desde Pendiente de aceptación (Regla 26); si ya no lo está, 400 «El compromiso ya no está pendiente de aceptación.»; no existe 404 «El compromiso no existe.». Sin soporte: queda `aceptado_presencialmente = false` (aceptado por el portal). Al aceptar desaparece el botón y todo queda de solo lectura (W.11.LIS.1a). Chips: Pendiente de aceptación, Vigente, Cumplido, Incumplido.
Vacío: «Aún no hay compromisos registrados.»

### W.12 Procesos disciplinarios (solo acudiente)

`GET /portal/seguimiento/procesos?MATRICULA` → procesos del más reciente al más antiguo, sin anulados:

```
{ id, numero: "2027-005", fecha_apertura, estado: "EN_DESCARGOS"|"POR_DECIDIR"|"DECIDIDO"|"EN_RECURSO"|"EN_FIRME"|"ARCHIVADO"|"CERRADO",
  cargos: null | { comunicado_el, plazo_descargos,
            items: [{ orden, codigo, nombre, gravedad: "Leve"|"Grave"|"Muy grave", norma, descripcion }],
            pruebas: [{ descripcion, archivo_id, archivo_nombre, archivo_tamano }],
            ...notificacion },
  decision: null | { notificada_el, instancia, fecha, cargos_probados: [orden], motivacion,
                     acto: null | { archivo_id, archivo_nombre, archivo_tamano },
                     sanciones: [{ nombre, fecha_inicio, fecha_fin, detalle }], plazo_recursos_dias, limite_recursos,
                     ...notificacion },
  recursos: [{ tipo, fecha_presentacion, instancia, resuelto_el, resultado, motivacion, acto: null | {...},
               sanciones: [{ nombre, fecha_inicio, fecha_fin, detalle }], ...notificacion }] }

...notificacion = { notificacion_id, recibido_el, canal: "PORTAL"|"PRESENCIAL"|null, confirmado_en, puede_confirmar }
```
`cargos` solo si ya se comunicaron (notificación emitida); `decision` solo si ya se emitió su notificación (se ve antes de confirmarla, como en la pantalla). Las pruebas son las de la apertura y van en `cargos.pruebas` (en el esquema no se ligan a un cargo concreto). `archivo_id` se abre con `useArchivoViewUrl`/descarga (regla de acceso del portal, V873).
`POST /portal/seguimiento/procesos/notificaciones/:ID/confirmar` → `{ id, confirmado_en }`. Idempotente (si ya tiene canal devuelve lo registrado; una presencial devuelve su fecha). Notificación inexistente o de un proceso anulado: 404 «La notificación no existe.». Confirmar la decisión **es** su notificación y desde ahí corre el plazo para recurrir (Regla 35).
Pantalla: por proceso, «Proceso 2027-005 · Abierto el 05/05/2027» + chip del estado; bloque **Cargos** («comunicados el …», botón *Confirmar recibido* o «Recibido el …»); bloque **Decisión** («notificada el …», ídem), tabla Sanción · Inicio · Fin · Detalle y texto de **Recursos**: «puede presentar, por escrito, reposición ante el Coordinador o apelación ante el Rector, dentro de los {plazo_recursos_dias} días hábiles siguientes a la notificación.» (texto armado con la instancia de decisión; es texto propio, confirmar con producto). El estudiante no tiene esta opción.

### W.13 Plan de acompañamiento (solo acudiente)

- Plan preventivo (existe, V650): `GET /portal/prevencion/plan?MATRICULA` → `{ fk_tmatricula, estudiante_nombre, grado_grupo, plan: null | { id, objetivo, estado, fecha_inicio, fecha_fin_prevista, fecha_aceptacion, canal_aceptacion, puede_aceptar, acciones: [{ id, tipo_nombre, descripcion, plazo, estado }] } }` y `POST /portal/prevencion/planes/:ID/aceptar` (Propuesto → Activo, Regla 18). Sin valoración ni nivel de riesgo.
- Acuerdos familiares del PIAR (nuevo, solo lectura, solo acudiente): `GET /portal/seguimiento/piar?MATRICULA` → **una fila** `{ version, actividades }` (columnas JSON): `version: null | { numero: "1.1", fecha_acuerdo, estado: "ACORDADA" }`, `actividades: [{ id, actividad, descripcion, frecuencia, responsable, fecha_revision, resultado: string | null }]` por fecha de revisión. Solo la versión Acordada de un PIAR Vigente; sin versión, `version` es null y `actividades` es `[]` (la sección no se muestra). Sin expediente, valoración, informes ni historial; no trae el acta (aquí no se muestra) ni la fecha ni la fuente del resultado. `descripcion` es el texto largo de la actividad (opcional en la tabla). Sección aparte «Acuerdos familiares del PIAR · Acta de acuerdo del 12/03/2027 · versión 1.1».

### W.14 Actividades y servicio social (acudiente y estudiante de Media)

`GET /portal/seguimiento/actividades?MATRICULA` → una fila (columnas JSON; `horas` y `horas_faltan` numéricos, sin ceros de más):
```
{ aplica: boolean, estudiante,
  actividades: [{ id, nombre, horario, estado: "INSCRITO"|"RETIRADO"|"FINALIZO" }],
  servicio_social: null | { horas, horas_requeridas, estado: "CUMPLIDO"|"EN_CURSO", grados_texto: "Décimo y Undécimo" },
  aviso: null | { horas_faltan, fin_anio } }
```
- `aplica` es false solo para el **estudiante con cuenta** cuyo grado no es de Media (nivel MEDIA) ni de los Grados del servicio social; con `aplica: false` vienen `actividades: []`, `servicio_social` y `aviso` null. El acudiente siempre tiene `aplica: true` (ve las actividades de su estudiante de cualquier grado). `servicio_social` es null si el grado no está en los Grados del servicio social. `actividades` va con las inscritas primero (Inscrito, Finalizó, Retirado) y luego por nombre; `Finalizó` se deriva al leer (inscrita cuya fecha de fin ya pasó); incluye las de tipo Servicio social.
- `aviso`: mismo criterio del aviso preventivo (Regla 30): estar en el último grado del servicio social, servicio no cumplido y dentro de la ventana de anticipación del fin del período (`fin_anio` es el fin del Período Académico, `YYYY-MM-DD`). «Servicio social pendiente · A Juliana le faltan 20 horas de servicio social. El año escolar termina el 30/11/2027.»
- Barra: dos tonos (horas cumplidas / faltantes) con ayuda emergente (W.14.ACT.1 MODIFICADA). Estado: Cumplido / En curso.
- Estrategias de permanencia (solo acudiente; el estudiante no las ve): existe `GET /portal/prevencion/estrategias?MATRICULA` (V657). Sección «Estrategias de permanencia · Alimentación escolar · desde 01/02/2027».

### W.15 Familia y vivienda (solo acudiente)

Es el formulario de G.8.CAR.3 sin los bloques Factores de vulnerabilidad ni Registro del establecimiento.
Lectura, opciones y guardado: ver la sección «Contrato de W.15» al final.

## Avisos

Ya salen al acudiente (plataforma y correo): observación, anotación, reconocimiento, citación, compromiso, cargos y decisión, servicio social pendiente y caracterización pendiente. **Pendiente:** sus enlaces apuntan a rutas de funcionario (`/app/gestion-estudiantil/...`); deben apuntar a las del portal.

## Estados comunes

Cargando: `Skeleton`. Error: el mensaje del back. Sin conexión: `OfflineEmptyState`. Las escrituras (confirmar, aceptar, guardar) no se hacen sin conexión.
Estudiante con cuenta: solo ve W.8, W.9 y W.14 (consulta).

## Contrato de W.15 (Familia y vivienda, solo acudiente)

Es el formulario de G.8.CAR.3 (caracterización familiar y de vivienda, Sección 9.8) **sin** los bloques Factores de vulnerabilidad ni Registro del establecimiento. La lectura tiene la **misma forma que el detalle de funcionario** (`GET /gestion-estudiantil/prevencion/caracterizaciones/:MATRICULA`, sin `establecimiento`) y el guardado recibe las **mismas claves planas** que el `PUT` de funcionario: se puede reutilizar su tipado y su transformación detalle → `DATOS`. Todo por `evalCol`, solo `CEVAL-ACUDIENTE` (el estudiante con cuenta no tiene esta opción: 403 «Solo el acudiente puede hacerlo.»).

Errores: matrícula que no es del acudiente **403** «El estudiante no está a su cargo.»; matrícula vacía **400** «El estudiante es obligatorio.»; datos que no validan **400** con el mensaje de la regla (se muestra tal cual, ver «Validaciones»). Nunca 404 en estas rutas.

### Endpoints

| Qué | Ruta | Respuesta (`rows`) |
|---|---|---|
| Opciones de las listas | `GET /portal/seguimiento/familia/opciones` | una fila por opción `{ lista, id, valor, nombre, orden }` |
| Lectura | `GET /portal/seguimiento/familia?MATRICULA` | **una fila** `{ datos }` (`datos` es el JSON de abajo) |
| Guardar y confirmar | `PUT /portal/seguimiento/familia` body `{ MATRICULA, DATOS }` | una fila `{ id, estado: "CONFIRMADA" }` |

`DATOS` va como **string JSON** (`JSON.stringify(datos)`): el back lo recibe como JSONB y un objeto da 400 «El parámetro 'BODY.DATOS' es obligatorio (tipo JSONB)». Tras guardar, invalidar la lectura y volver a pedirla.

### Opciones (`lista` → qué campo)

Se piden una vez (`staleTime: Infinity`) y se agrupan por `lista`. `id` es lo que viaja en `fk_*`, `servicios`, `programas` y `estrategias`; `valor` es el código estable (para reglas del front como «es Sí»); `nombre` es el texto. Ya vienen ordenadas por `orden`. No traen las listas del establecimiento (factores de vulnerabilidad, revisión, asistencia del acudiente).

| `lista` | Campo | Selección |
|---|---|---|
| `PARENTESCO` | integrante.`fk_parentesco` | una |
| `NIVEL_ESTUDIO` | integrante.`fk_escolaridad` | una, opcional |
| `TIPO_EMPLEO` | integrante.`fk_empleo` | una, opcional |
| `ESTADO_CIVIL_PADRES` | `fk_estado_civil_padres` | una, opcional |
| `TIPOLOGIA_FAMILIAR` | `fk_tipologia_familiar` | una, opcional |
| `TIPO_VIVIENDA` | `fk_tipo_vivienda` | una, obligatoria |
| `TENENCIA_VIVIENDA` | `fk_tenencia_vivienda` | una, obligatoria |
| `FRECUENCIA_DOMICILIO` | `fk_frecuencia_domicilio` | una, opcional (puede venir vacía) |
| `INFO_SERVICIOS_VIVIENDA` | `fk_info_servicios` (`SERVICIOS_IDENTIFICADOS`, `NO_DISPONE`, `SIN_INFORMACION`) | una, obligatoria |
| `SERVICIO_BASICO_VIVIENDA` | `servicios` (`ACUEDUCTO`, `ALCANTARILLADO`, `ENERGIA_ELECTRICA`, `GAS`, `TELEFONO`, `INTERNET`, `RECOLECCION_BASURAS`, `OTRO`) | casillas |
| `RESPUESTA_DISPONIBILIDAD` (`SI`, `NO`, `SIN_INFORMACION`) | `fk_internet_hogar`, `fk_internet_estudiar`, `fk_lugar_estudio` | una (las dos de internet obligatorias; lugar opcional) |
| `RANGO_INGRESOS_HOGAR` | `fk_ingresos` | una, opcional |
| `INFO_PROGRAMAS_SOCIALES` | `fk_info_programas` (`NINGUNO`, `RECIBE_PROGRAMAS`, `SIN_INFORMACION`) | una, obligatoria |
| `PROGRAMA_SOCIAL_HOGAR` | `programas` | casillas |
| `DISPONIBILIDAD_EQUIPO` | `fk_equipo_estudiar` | una, obligatoria |
| `TRABAJO_ESTUDIANTE` | `fk_trabajo_estudiante` | una, obligatoria |
| `RESPUESTA_ACOMPANAMIENTO` (`SI`, `NO`, `SIN_INFORMACION`) | `fk_padre_temprana_edad` (obligatoria), `fk_curso_preescolar` (obligatoria), `fk_dificultades` (obligatoria), `fk_proteccion_estado` (opcional) | una |
| `DESEMPENO_PERCIBIDO` | `fk_desempeno_percibido` | una, opcional |
| `HORAS_ESTUDIO` | `fk_horas_estudio` | una, opcional |
| `TIPO_ESTRATEGIA_PERMANENCIA` (38; la última es `OTRA`) | `estrategias` | casillas (en el orden del servidor) |

Los textos de las casillas de estrategias, servicios y programas son los `nombre` (por ejemplo «Alimentación escolar (PAE)»).

### Lectura: `datos`

`LV` = `{ id, valor, nombre }` o `null` si no hay respuesta. Fechas `YYYY-MM-DD`, marcas de tiempo ISO.

```
{
  fk_tmatricula,
  existe: boolean,            // hay fila del año; false = lo que se ve es la copia del año anterior o nada (no se creó nada)
  id: number | null,
  anio: number,               // 2027 en «Familia y vivienda · 2027»
  estado: "SIN_DILIGENCIAR" | "POR_CONFIRMAR" | "CONFIRMADA",
  estado_nombre: string,      // «Sin diligenciar» | «Por confirmar» | «Confirmada»
  fecha_confirmacion: string | null,
  confirmada_por: "Acudiente" | "Establecimiento" | null,
  actualizada_en: string | null,
  copiada_de_anio: number | null,   // con POR_CONFIRMAR: el año del que se copió («Copiamos los del año pasado»)
  puede_modificar: boolean,   // false si la matrícula ya no está Cursando: formulario de solo lectura y sin Guardar
  estudiante: { nombre, grado_grupo },
  matricula: {                // «Datos de la matrícula»: SOLO LECTURA (vienen de Cobertura)
    direccion: string | null, estrato: LV, sisben: LV, victima_conflicto: LV,
    subsidiado: boolean | null, acudiente: string | null, acudiente_parentesco: LV
  },
  hogar: {
    personas_hogar: number | null, vive_solo: boolean | null, estado_civil_padres: LV,
    motivo_no_vive_padres: string | null, aportantes_convivientes: number | null, aportantes_externos: number | null,
    ingresos: LV, tipologia_familiar: LV, temas_escuela_padres: string | null,
    convivientes_identificados: number,       // 1 (el estudiante) + integrantes que conviven
    diferencia_hogar: number | null,          // personas_hogar - convivientes_identificados (aviso si != 0)
    integrantes: [{
      id: number | null, orden: number, parentesco: LV, nombre: string | null, edad: number | null,
      escolaridad: LV, empleo: LV, vive_con_estudiante: boolean | null, es_cuidador_principal: boolean | null,
      es_acudiente: boolean, apoyo: string | null, numero_hijos: number | null,
      derivado: boolean   // true = fila del acudiente de la matrícula que sale de Cobertura (solo lectura, sin id, NO se manda)
    }]
  },
  vivienda: {
    tipo_vivienda: LV, tenencia_vivienda: LV, descripcion_otra_vivienda: string | null, info_servicios: LV,
    servicios: [LV], internet_hogar: LV, internet_estudiar: LV, frecuencia_domicilio: LV
  },
  socioeconomica: { info_programas: LV, programas: [LV], equipo_estudiar: LV },
  situacion: {
    trabajo_estudiante: LV, padre_temprana_edad: LV, que_desea_estudiar: string | null, lugar_hermanos: number | null,
    proteccion_estado: LV, desempeno_percibido: LV, lugar_estudio: LV, horas_estudio: LV,
    programas_complementarios: string | null, medio_transporte: string | null, tiempo_desplazamiento: number | null,
    otra_informacion: string | null
  },
  estrategias_requeridas: [LV],               // «Estrategias que requiere el estudiante»
  trayectoria: {
    declarada: {
      curso_preescolar: LV, anios_preescolar: number | null, retiros_previos: number | null,
      interrupciones_previas: number | null, meses_fuera_sistema: number | null,
      fuente: string | null, fecha_referencia: string | null,
      asistencia_anterior_pct: number | null, asistencia_anterior_periodo: string | null,
      asistencia_anterior_institucion: string | null, asistencia_anterior_fuente: string | null,
      dificultades: LV, dificultades_cuales: string | null, dificultades_fuente: string | null,
      dificultades_fecha: string | null, causas_repitencia: string | null
    },
    calculada: { repitente: boolean | null, matricula_anio_anterior: boolean }
  }
}
```

- **No viene** (el back lo quita): `establecimiento` (factores de vulnerabilidad, asistencia del acudiente, revisión, observaciones, historial de revisiones), los antecedentes disciplinarios, la asistencia del año, la matrícula del año anterior con resultado y áreas reprobadas, `ve_sensible`, `puede_revisar_factores`, el documento y la sede/jornada del estudiante. En `trayectoria.calculada` solo `repitente` y `matricula_anio_anterior`.
- `integrantes`: el del Integrante 1 «Acudiente de la matrícula» del prototipo es la fila con `derivado: true` (aparece solo si ningún integrante guardado tiene `es_acudiente: true`). Mostrarla de solo lectura y **no** mandarla en `DATOS.integrantes`. El contador «Integrantes del núcleo familiar (N)» cuenta el arreglo completo.
- `estado` `POR_CONFIRMAR` con `copiada_de_anio`: banner «Confirme los datos de su familia para {anio}. Copiamos los del año pasado: revíselos, corrija lo que haya cambiado y guárdelos.»; `SIN_DILIGENCIAR`: pedir que los complete; la copia nunca trae la asistencia del año anterior. La asistencia anterior (`asistencia_anterior_*`) solo se declara si `calculada.matricula_anio_anterior` es false («Solo si en {anio-1} no estuvo matriculado en la plataforma»).
- `causas_repitencia` se pide cuando `calculada.repitente` es true.

### Guardar: `DATOS`

`PUT /portal/seguimiento/familia` con `{ MATRICULA: number, DATOS: string }` (el objeto de abajo serializado con `JSON.stringify`). `DATOS` usa las claves planas de abajo (las `fk_*` llevan el `id` de la opción; en `LV` de la lectura es `x.id`). **Lo que no se manda se conserva** como estaba guardado (o como lo copió el año anterior): se puede mandar solo lo que el formulario edita. Una clave enviada con `null` borra ese valor. Lo que se manda manda: los arreglos (`servicios`, `programas`, `estrategias`, `integrantes`) **reemplazan** el conjunto completo; si se envían hay que mandar todos los elementos, y si no se envían se conservan.

Cualquier guardado deja la caracterización **CONFIRMADA** (por «Acudiente», con fecha) aunque no haya cambios. «Guardar y confirmar» solo con cambios o con estado distinto de CONFIRMADA (regla de UI). El back **ignora** `establecimiento` y `fk_asistencia_acudiente` si llegan (la asistencia del acudiente queda como la dejó el establecimiento) y los integrantes con `derivado: true`.

| Clave | Tipo | Obligatoria | Regla |
|---|---|---|---|
| `personas_hogar` | entero | sí | 1 a 30; incluye al estudiante |
| `vive_solo` | boolean | sí | si es true: `personas_hogar` = 1 y ningún integrante con `vive_con_estudiante: true` |
| `fk_estado_civil_padres` | id | no | lista `ESTADO_CIVIL_PADRES` |
| `motivo_no_vive_padres` | texto | condicional | hasta 300; **obligatorio** si el estudiante es menor de 18 y ningún integrante conviviente es Madre o Padre (puede escribir «Sin información») |
| `fk_tipologia_familiar` | id | no | lista `TIPOLOGIA_FAMILIAR` |
| `temas_escuela_padres` | texto | no | hasta 300 |
| `aportantes_convivientes` | entero | no | 0 a 30 y no mayor que `personas_hogar`; vacío = sin información |
| `aportantes_externos` | entero | no | 0 o más |
| `fk_ingresos` | id | no | `RANGO_INGRESOS_HOGAR` |
| `integrantes` | arreglo | no | ver abajo; a lo sumo uno con `es_cuidador_principal: true` |
| `fk_tipo_vivienda` | id | sí | `TIPO_VIVIENDA` |
| `fk_tenencia_vivienda` | id | sí | `TENENCIA_VIVIENDA` |
| `descripcion_otra_vivienda` | texto | condicional | 1 a 300, **obligatoria** si el tipo o la tenencia elegida es «Otra/Otro…» (su `nombre` empieza por «Otr»); si no, se descarta |
| `fk_frecuencia_domicilio` | id | no | `FRECUENCIA_DOMICILIO` |
| `fk_info_servicios` | id | sí | ver reglas de servicios |
| `servicios` | ids | no | `SERVICIO_BASICO_VIVIENDA`, sin repetir |
| `fk_internet_hogar` | id | sí | `RESPUESTA_DISPONIBILIDAD` |
| `fk_internet_estudiar` | id | sí | `RESPUESTA_DISPONIBILIDAD` (internet utilizable para estudiar) |
| `fk_info_programas` | id | sí | `INFO_PROGRAMAS_SOCIALES` |
| `programas` | ids | no | `PROGRAMA_SOCIAL_HOGAR`, sin repetir |
| `fk_equipo_estudiar` | id | sí | `DISPONIBILIDAD_EQUIPO` |
| `fk_trabajo_estudiante` | id | sí | `TRABAJO_ESTUDIANTE` |
| `fk_padre_temprana_edad` | id | sí | `RESPUESTA_ACOMPANAMIENTO` |
| `fk_proteccion_estado` | id | no | `RESPUESTA_ACOMPANAMIENTO` |
| `que_desea_estudiar` | texto | no | hasta 150 |
| `lugar_hermanos` | entero | no | 1 a 20 |
| `programas_complementarios` | texto | no | hasta 300 |
| `medio_transporte` | texto | no | hasta 100 |
| `tiempo_desplazamiento` | entero (minutos) | no | 0 a 300 |
| `otra_informacion` | texto | no | hasta 2000 |
| `fk_desempeno_percibido` | id | no | `DESEMPENO_PERCIBIDO` |
| `fk_lugar_estudio` | id | no | `RESPUESTA_DISPONIBILIDAD` |
| `fk_horas_estudio` | id | no | `HORAS_ESTUDIO` |
| `estrategias` | ids | no | `TIPO_ESTRATEGIA_PERMANENCIA`, sin repetir |
| `fk_curso_preescolar` | id | sí | `RESPUESTA_ACOMPANAMIENTO` |
| `anios_preescolar` | entero | no | 1 a 3, solo si cursó preescolar (valor `SI`); si no, no enviar (`null`) |
| `retiros_previos` | entero | no | 0 a 20 |
| `interrupciones_previas` | entero | no | 0 a 20 |
| `meses_fuera_sistema` | entero | no | 0 a 240 |
| `asistencia_anterior_pct` | número | no | 0 a 100; **no se admite** si `calculada.matricula_anio_anterior` es true; con valor, exige las tres siguientes |
| `asistencia_anterior_periodo` | texto | condicional | 1 a 60 |
| `asistencia_anterior_institucion` | texto | condicional | 1 a 150 |
| `asistencia_anterior_fuente` | texto | condicional | 1 a 150 |
| `fk_dificultades` | id | sí | `RESPUESTA_ACOMPANAMIENTO` |
| `dificultades_cuales` | texto | condicional | **obligatorio** (1 a 300) si `fk_dificultades` es `SI`; si no, hasta 300 |
| `causas_repitencia` | texto | condicional | hasta 300; **obligatorio** si `calculada.repitente` es true (puede escribir «Sin información») |
| `trayectoria_fuente`, `trayectoria_fecha_referencia`, `dificultades_fuente`, `dificultades_fecha` | texto / fecha | no | el prototipo no los muestra: no enviarlos (se conservan) |

`integrantes[]` (se reemplaza todo el arreglo; el orden del arreglo es el `orden`):

| Clave | Tipo | Obligatoria | Regla |
|---|---|---|---|
| `fk_parentesco` | id | sí | `PARENTESCO` («Seleccione el parentesco de cada integrante») |
| `nombre` | texto | no | hasta 150 |
| `edad` | entero | no | 0 a 120 |
| `fk_escolaridad` | id | no | `NIVEL_ESTUDIO` |
| `fk_empleo` | id | no | `TIPO_EMPLEO` |
| `vive_con_estudiante` | boolean | sí | «Convive» Sí/No |
| `es_cuidador_principal` | boolean | no | a lo sumo uno en todo el arreglo |
| `es_acudiente` | boolean | no | por defecto false |
| `apoyo` | texto | no | hasta 1000 |
| `numero_hijos` | entero | no | 0 a 20; solo para Madre, Padre o `es_acudiente: true`, en otro caso error |

**Reglas de servicios y programas** (validan en el back):
- `fk_internet_hogar` = `SI` exige `fk_info_servicios` = `SERVICIOS_IDENTIFICADOS`; el back agrega el servicio `INTERNET` y quita el que llegue en `servicios`: internet no es una segunda captura (en la pantalla, la casilla «Internet» puede mostrarse marcada cuando `internet_hogar` es `SI`).
- `SERVICIOS_IDENTIFICADOS` exige al menos un servicio marcado; `NO_DISPONE` y `SIN_INFORMACION` no admiten ninguno.
- `fk_info_programas` = `RECIBE_PROGRAMAS` exige al menos un programa; `NINGUNO` y `SIN_INFORMACION` no admiten ninguno.
- El prototipo W.15.FAM.1 muestra solo las casillas de servicios y de programas; `fk_info_servicios`, `fk_info_programas`, `fk_internet_hogar` y `fk_internet_estudiar` son obligatorias en el back, así que el formulario las necesita (reutilizar las del formulario de funcionario) o derivarlas de manera explícita; ver «Notas del back B».

### Validaciones y mensajes (400, texto tal cual)

El back valida en este orden (el primer error corta): integrantes (una regla por fila), cuidador principal, hogar, vive solo, motivo, vivienda, internet, servicios, programas, estrategias, situación, textos, componente familiar, preescolar, históricos, asistencia anterior, dificultades, repitencia. Mensajes:

- «Personas en el hogar: indique un valor entre 1 y 30»; «Aportantes convivientes: indique un valor entre 0 y 30»; «Los aportantes convivientes no pueden ser más que las personas en el hogar»; «Los aportantes externos no pueden ser negativos».
- «Indique si el estudiante vive solo»; «Vive solo exige una persona en el hogar y ningún integrante conviviente».
- «Indique por qué no vive con sus padres (puede escribir Sin información)»; «Solo un integrante puede ser el cuidador principal».
- «Seleccione el tipo de vivienda»; «Seleccione la tenencia de la vivienda»; «La descripción de la otra vivienda o tenencia debe tener entre 1 y 300 caracteres».
- «Indique la disponibilidad de internet en el hogar»; «Indique si el estudiante tiene internet utilizable para estudiar»; «Indique si la vivienda tiene servicios básicos»; «Los servicios básicos elegidos no son válidos»; «Marque al menos un servicio básico»; «No dispone de ninguno y Sin información no admiten servicios marcados»; «Internet en el hogar es Sí pero no hay servicios identificados: revise las respuestas antes de confirmar».
- «Indique si el hogar recibe programas sociales»; «Los programas sociales elegidos no son válidos»; «Elija al menos un programa social»; «Ninguno y Sin información no admiten programas elegidos».
- «Las estrategias elegidas no son válidas»; «Indique si el estudiante trabaja»; «Indique si es madre o padre a temprana edad»; «Indique la disponibilidad de computador o tableta para estudiar»; «El rango de ingresos no es válido»; «El estado civil de los padres no es válido».
- Integrantes: «Seleccione el parentesco de cada integrante»; «Indique si cada integrante vive con el estudiante»; «Edad del integrante: indique un valor entre 0 y 120»; «El número de hijos solo se indica para el padre, la madre y el acudiente».
- Trayectoria: «Indique si cursó preescolar»; «Los años de preescolar solo se indican si cursó preescolar»; «Años de preescolar: indique un valor entre 1 y 3»; «Indique si tiene dificultades de aprendizaje diagnosticadas»; «Cuáles dificultades de aprendizaje debe tener entre 1 y 300 caracteres»; «La asistencia del año anterior ya consta en la plataforma: no se declara»; «Indique las causas de la repitencia (puede escribir Sin información)».
- Otros: «Los datos de la familia y vivienda no son válidos.» (`DATOS` no es un objeto); «Una de las matrículas seleccionadas no está Cursando» (matrícula retirada o no cursando; con `puede_modificar: false` no se llega a guardar).

Los límites de largo salen como «{Nombre} debe tener entre {min} y {max} caracteres» y los de rango como «{Nombre}: indique un valor entre {min} y {max}».

### Ejemplo de guardado

```json
{ "MATRICULA": 41, "DATOS": {
  "personas_hogar": 4, "vive_solo": false, "fk_estado_civil_padres": 2450,
  "fk_tipo_vivienda": 2853, "fk_tenencia_vivienda": 2857,
  "fk_info_servicios": 2456, "servicios": [2459, 2460], "fk_internet_hogar": 2467, "fk_internet_estudiar": 2467,
  "fk_info_programas": 2483, "programas": [], "fk_equipo_estudiar": 2491, "fk_ingresos": 2478,
  "fk_trabajo_estudiante": 2470, "fk_padre_temprana_edad": 2475, "que_desea_estudiar": "Medicina",
  "estrategias": [2327, 2328], "fk_curso_preescolar": 2474, "anios_preescolar": 2, "fk_dificultades": 2475,
  "integrantes": [
    { "fk_parentesco": 2818, "nombre": "Marta Mejía", "edad": 42, "vive_con_estudiante": true, "es_cuidador_principal": true, "es_acudiente": true },
    { "fk_parentesco": 2849, "nombre": "Luis Pérez", "edad": 45, "vive_con_estudiante": true } ] } }
```
(Los ids son de ejemplo: salen de `/familia/opciones`.)

## Notas del back B

Migraciones V885 (núcleos), V886 (wrappers) y V887 (endpoints). Semilla local: `sso-local/semilla/09-portal-seguimiento-b.sql`.

- **Rutas nuevas** (todas `evalCol`, con `MATRICULA`): `GET /portal/seguimiento/piar`, `GET /portal/seguimiento/actividades`, `GET|PUT /portal/seguimiento/familia`, `GET /portal/seguimiento/familia/opciones` (esta sin parámetros). Roles: PIAR y familia solo `CEVAL-ACUDIENTE`; actividades `CEVAL-ACUDIENTE` y `CEVAL-ESTUDIANTE`. Si el query-service de eval-col ya estaba arrancado, hay que recargar su catálogo de endpoints.
- **PIAR**: se toma el PIAR en estado Vigente de esa matrícula y su versión Acordada más reciente (una nueva versión de trabajo no oculta la acordada hasta que se acuerde la siguiente). Un PIAR en «Revisión concluida sin ajustes», Cerrado o Anulado no se muestra. `fecha_acuerdo` cae a la fecha de acuerdo del acta si falta la propia. Se agregó `descripcion` a cada actividad (no estaba en el contrato).
- **Actividades**: `aplica` solo se pone en false para el estudiante con cuenta; el acudiente siempre lo ve. El aviso reutiliza la **misma regla** del barrido diario (`fn_servicio_social_aviso_pendiente_interno`) en una función nueva `fn_portal_seguimiento_b_aviso_servicio_social`; el barrido de V621 **no** se tocó (no se refactorizó para no alterar una migración aplicada), de modo que las dos copias de la regla deben mantenerse juntas.
- **Familia, lectura**: es `fn_prevencion_caracterizacion_detalle_interno` (el de funcionario) pasado por un filtro en el back; cualquier clave nueva que se agregue allí saldría al portal salvo que sea del bloque `establecimiento`. `puede_modificar` es solo «matrícula Cursando».
- **Familia, guardado**: `fn_prevencion_caracterizacion_guardar_interno(..., 'ACUDIENTE')` tras completar `DATOS` con lo guardado (si no, un guardado que omite campos que el prototipo no muestra —lugar entre hermanos, transporte, otra información, etc.— los borraría). Es un cambio respecto del `PUT` de funcionario, que reemplaza todo. `fk_asistencia_acudiente` queda siempre como estaba.
- **Diferencias con el prototipo**: la caracterización exige `fk_info_servicios`, `fk_info_programas`, `fk_internet_hogar` y `fk_internet_estudiar`, que W.15.FAM.1 no dibuja como campos propios (solo las casillas de servicios y de programas). Si el producto no quiere los selectores, hay que fijar cómo derivarlos (p. ej. servicios marcados → `SERVICIOS_IDENTIFICADOS`, ninguno → `NO_DISPONE`; internet ← casilla Internet; `fk_internet_estudiar` no se puede derivar). Hasta entonces, el formulario del portal debe incluirlos, igual que el de funcionario.
- Al guardar una caracterización que aún no existe, el back la crea (como el guardado de funcionario) y, al crearla, el flujo común puede encolar el aviso «complete o confirme la caracterización» al propio acudiente; lo normal es que la fila ya exista por la tarea diaria.
- El aviso «Servicio social pendiente» y los de la caracterización siguen enlazando a rutas de funcionario (pendiente de la sección «Avisos»).

## Notas del back A (W.8, W.10, W.11, W.12; V882 a V884)

- Archivos de W.12: `fn_portal_puede_ver_archivo` (V873) deja abrir al **acudiente** (no al estudiante) las pruebas de la apertura, el acto de decisión y el acto de resolución de un recurso, solo si ya tienen notificación emitida y el proceso no está anulado. El escrito del recurso y las pruebas de descargos no se abren.
- `confirmado_en` solo viene si el acudiente confirmó por el portal; una notificación presencial trae `canal: "PRESENCIAL"` y `recibido_el`, sin `confirmado_en`. Mostrar «Recibido el {recibido_el}» cuando `puede_confirmar` es false y `recibido_el` no es null (con `confirmado_en` la fecha es la de la confirmación); el botón *Confirmar recibido* solo con `puede_confirmar`.
- `decision.notificada_el` es la fecha de la decisión (cuando se emite); `recibido_el` es cuando el acudiente la recibió y desde ahí corre el plazo (Regla 35). `limite_recursos` es el último día para recurrir y llega null hasta que se confirma, o si el último acto del proceso es la resolución de un recurso sin confirmar.
- Una decisión de Archivar no tiene notificación: el proceso queda `ARCHIVADO` con `decision: null`. La revocación de un recurso se informa (`resultado`) sin `acto` ni notificación.
- `recursos[]` no trae los argumentos del acudiente ni el escrito. La resolución (`resuelto_el`, `resultado`, `motivacion`, `acto`, `sanciones` del recurso) solo llega si tiene notificación o revoca.
- `gravedad` es el nombre de la clasificación de la falta del establecimiento (Leve, Grave, Muy grave).
- `registrado_por` en anotaciones y reconocimientos es el nombre completo del funcionario; en Tipo II y III es null.
- Rol: `GET anotaciones` abre a `CEVAL-ACUDIENTE` y `CEVAL-ESTUDIANTE`; el resto de W.10 a W.12 solo `CEVAL-ACUDIENTE` (el estudiante recibe 403 «Solo el acudiente puede hacerlo.»).
- Avisos con enlace a rutas del funcionario: no se tocaron (siguen pendientes, ver Avisos).
