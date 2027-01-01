# Evaluación del Desempeño — contrato propuesto para el back

Propuesta del front para el módulo **D** (116 pantallas; inventario en [inventario.md](inventario.md)). El front se construye contra mocks de MSW que cumplen este contrato. El back puede cambiar nombres y formas: si lo hace, se ajustan los archivos de query del front y sus mocks.

Fuentes:
- Prototipo navegable, módulo D, y Guía de Diseño UX, Sección 24. Los campos, listas y estados salen de la extracción de la guía en [referencia-guia.md](referencia-guia.md).
- Validado contra el texto de las 116 pantallas renderizadas (04/12/2026). Las diferencias encontradas y su respaldo están en [validacion-pantallas.md](validacion-pantallas.md).
- Informe «Evaluación del Desempeño» (secciones y reglas que cita cada pantalla).

## Idea general

- **Convenciones del proyecto** (CLAUDE.md §7): prefijo `/eval-col/evaluacion-desempeno`, respuestas en `{ rows: [...] }` con campos snake_case, cuerpos en UPPER_SNAKE, flags `"S" | "N"`, paginación 0-based con `total_count` repetido en cada fila, bajas lógicas (nada se elimina). Los valores de lista salen de `GET /eval-col/select/:CATEGORIA`.
- **El back decide qué ve cada persona.** Lo que se ve en Evaluaciones depende de la **función de la persona en cada caso** (evaluador, apoyo del evaluador, superior jerárquico, evaluado), no del rol ni de la Sede y Jornada. Por eso cada evaluación llega con su `funcion` y con banderas `puede_*` de las acciones permitidas en su estado. El front no recalcula permisos: muestra, deshabilita o esconde según esas banderas.
- **Reserva (Regla 3):** el back **no manda** calificaciones, puntajes ni nivel a quien no puede verlos. No basta con que el front los oculte. Ninguna lista, exportación, aviso ni correo los lleva.
- **Plazos (Regla 9):** el back calcula todas las fechas límite en días hábiles administrativos (lunes a viernes, sin los festivos de la entidad, hasta las 11:59 p. m.) y las manda ya calculadas (`limite`, `desfijacion`, `recurso_hasta`…). El front no cuenta días.
- **Cálculos (Regla 5):** promedios, calificación de cada valoración (70 % funcional y 30 % comportamental), calificación final con los pesos del cronograma, nivel de desempeño y meses acumulados los calcula el back. El front puede mostrar una vista previa mientras se escribe, pero lo que vale es lo que devuelve el back.
- **Archivos:** como en Convivencia y Compromisos, en dos pasos: cada archivo se sube solo con `POST /files/eval-col/evaluacion-desempeno/soporte` (campo `SOPORTE`), que devuelve `{ pk_tarchivo }`, y el formulario manda después sus ids (`SOPORTES: [ids]`) en JSON. query-service no admite varios archivos en un mismo campo. Hecho en todos los formularios con archivos: excluir, reincorporar, anular por autoridad, evidencias, protocolo firmado, recursos, recusación e impedimento.
- **Bitácora:** cada escritura queda en la Bitácora › Evaluación del Desempeño (B.1.EVA.1). El front no la escribe.

## Listas de valores nuevas (TLISTA_VALOR)

Valores tomados de la guía. «(incompleta)» = la guía solo muestra algunos; el back completa la lista.

| Categoría | Valores | Uso |
|---|---|---|
| `ED_ESTADO_EVALUACION` | `EN_SEGUIMIENTO` En seguimiento · `VALORADA` Valorada · `NOTIFICADA` Notificada · `EN_RECURSO` En recurso · `EN_FIRME` En firme · `EXCLUIDA` Excluida del ciclo · `ANULADA` Anulada (ver pregunta 2) | Listados, filtros, ficha |
| `ED_ESTADO_CICLO` | `PROGRAMADO` Programado · `ABIERTO` Abierto · `CERRADO` Cerrado | Ciclos |
| `ED_TIPO_ETAPA` | `PLANEACION` Planeación · `SEGUIMIENTO` Seguimiento · `VALORACION_INTERMEDIA` Valoración intermedia · `VALORACION_FINAL` Valoración final · `NOTIFICACION_RECURSOS` Notificación y recursos | Cronograma, avance del ciclo |
| `ED_ESTADO_ETAPA` | `PROGRAMADA` Programada · `EN_CURSO` En curso · `TERMINADA` Terminada | Avance del ciclo |
| `ED_TIPO_EVALUADO` | `DOCENTE` Docente · `DOCENTE_ORIENTADOR` Docente orientador · `COORDINADOR` Coordinador · `RECTOR` Rector | Participantes, períodos de servicio, «Aplica a» de las competencias |
| `ED_CONDICION_VINCULACION` | En propiedad y en carrera · En período de prueba (incompleta) | Participantes |
| `ED_MOTIVO_EXCLUSION` | No cumple tres meses de servicio (incompleta) | Excluir del ciclo |
| `ED_ALCANCE_APOYO` | `CICLO` Todo el ciclo · `EVALUACION` Solo esta evaluación | Designar apoyo |
| `ED_TIPO_EVIDENCIA` | Planeación · Observación de clase · Seguimiento · Planeación o registro académico (incompleta) | Aportar evidencia |
| `ED_ESTADO_COMPROMISO` | `EN_CONCERTACION` En concertación · `CONCERTADO` Concertado · `DEVUELTO` Devuelto (nombre por confirmar) | Compromisos |
| `ED_TIPO_COMPETENCIA` | `FUNCIONAL` Funcional · `COMPORTAMENTAL` Comportamental | Protocolo, valoración |
| `ED_AREA_GESTION` | Académica · Administrativa (incompleta) | Protocolo, valoración, consolidado |
| `ED_NIVEL_DESEMPENO` | `SOBRESALIENTE` Sobresaliente (90 a 100) · `SATISFACTORIO` Satisfactorio (60 a 89) · `NO_SATISFACTORIO` No satisfactorio (1 a 59) | Valoración, consolidado, Mi evaluación, PDF del protocolo |
| `ED_TIPO_NOTIFICACION` | `PERSONAL` Personal · `ELECTRONICA` Electrónica · `EDICTO` Por edicto | Notificación |
| `ED_ESTADO_PLAN` | `EN_CONCERTACION` En concertación · `CONCERTADO` Concertado · `CERRADO` Cerrado | Plan de desarrollo |
| `ED_ESTADO_ACCION` | `PENDIENTE` Pendiente · `EN_CURSO` En curso · `CUMPLIDA` Cumplida · `NO_CUMPLIDA` No cumplida (propuesta de diseño) | Plan de desarrollo |
| `ED_TIPO_RECURSO` | `REPOSICION` Reposición · `APELACION` Apelación | Recursos |
| `ED_DECISION_RECURSO` | `CONFIRMA` Confirma la evaluación · `MODIFICA` Modifica la evaluación | Resolver recurso |
| `ED_ESTADO_RECURSO` | `PRESENTADO` Presentado · `RESUELTO` Resuelto | Recursos |
| `ED_TIPO_SOLICITUD` | `IMPEDIMENTO` Impedimento · `RECUSACION` Recusación | Solicitudes |
| `ED_DECISION_SOLICITUD` | `ACEPTADA` Aceptada · `RECHAZADA` Rechazada | Decidir solicitud |
| `ED_ESTADO_SOLICITUD` | `PRESENTADA` Presentada · `DECIDIDA` Decidida | Solicitudes |
| `ED_AGRUPAR_CONSOLIDADO` | `ESTABLECIMIENTO` Establecimiento · `SEDE` Sede · `TIPO_EVALUADO` Tipo de evaluado · `AREA_GESTION` Área de gestión evaluada | Consolidado |

Decisiones de un paso (Aceptar / Devolver con observaciones) y estados de borrador de una valoración (Borrador / Registrada) son fijos del flujo, no listas. El origen de una versión de la valoración se muestra como «Valoración registrada» o «Ajustada por el recurso», con la marca «Vigente».

Los rangos del nivel salen de la escala del PDF del protocolo (D.2.DOC.1: «Escala: Sobresaliente 90 a 100 · Satisfactorio 60 a 89 · No satisfactorio 1 a 59.»). El nivel de cada competencia usa la misma escala.

---

## 1. Contexto del módulo

`GET /eval-col/evaluacion-desempeno/contexto`

Qué vistas y funciones tiene la persona en el módulo. Con esto el front arma las pestañas de cada vista y decide qué vista mostrar en Ciclos (la del establecimiento o la territorial).

```jsonc
{ "rows": [{
  "nivel": "ESTABLECIMIENTO",              // ESTABLECIMIENTO | TERRITORIAL
  "es_evaluador": "S",                      // rector por cargo con evaluaciones a su cargo
  "es_apoyo": "N",
  "es_evaluador_rectores": "N",
  "es_superior_jerarquico": "N",
  "tiene_evaluacion_propia": "S",           // Mi evaluación con contenido o con su estado vacío
  "puede_configurar": "N",                  // edita la Configuración (Administrador territorial)
  "puede_gestionar_ciclos": "S",            // establecimiento: abre, cierra y administra participantes;
                                            // territorial: ciclo de rectores, evaluadores, superiores y reapertura
  "puede_ver_consolidado": "S",             // Consolidado (§6): Administrador del establecimiento y roles territoriales
  "establecimiento": { "id": 12, "nombre": "IE Central", "oficial": "S" }
}] }
```

---

## 2. Configuración (D.5)

Las gestiona el Administrador territorial; el Superadministrador respalda los protocolos.

### 2.1 Protocolos de evaluación (D.5.PRO.1 y 2)

- `POST /protocolos/query` — cuerpo `{ "BUSCAR": "", "ESTADO": ["ACTIVO"], "PAGE_INDEX": 0, "PAGE_SIZE": 50 }`. Filas: `id`, `nombre`, `version`, `acto_adopcion`, `vigente_desde`, `usado_en_ciclos`, `estado` (`ACTIVO` | `INACTIVO`), `puede_editar` (`"N"` si ya se usó en un ciclo: Regla 6). Columnas en pantalla: Nombre, Versión, Acto de adopción, Vigente desde, Usado en ciclos, Estado.
- `GET /protocolos/:id` — el protocolo con sus competencias: `id`, `nombre`, `tipo` (`ED_TIPO_COMPETENCIA`), `aplica_a` (`ED_TIPO_EVALUADO[]`), `area_gestion` (solo funcionales, y puede ir nula: «Acompañamiento socioemocional y vocacional» es funcional y sin área), `descriptor` (lo pide la nota de la guía; la tabla de la pantalla no lo muestra) y `peso` relativo (entero pequeño en los ejemplos: 1 o 2).
- `POST /protocolos` — crea. `PUT /protocolos/:id` — edita mientras no se haya usado. `POST /protocolos/:id/version` — crea una versión nueva a partir de uno usado. `PATCH /protocolos/:id/inactivar` y `.../activar`.
- Cuerpo de crear/editar:
  ```jsonc
  { "NOMBRE": "Protocolo CNSC", "VERSION": 1, "ACTO_ADOPCION": "Acuerdo 6176 de 2018", "DESDE": "2026-01-15",
    "COMPETENCIAS": [{ "NOMBRE": "Planeación pedagógica", "TIPO": "FUNCIONAL", "APLICA_A": ["DOCENTE"],
                       "AREA_GESTION": "ACADEMICA", "DESCRIPTOR": "…", "PESO": 2 }] }    // de 1 a 50 competencias
  ```
- Los valores de lista (`TIPO`, `APLICA_A`, `AREA_GESTION`) van por su código de TLISTA_VALOR.
- Validación del back: por cada tipo de evaluado que el protocolo cubre (los que aparecen en algún «Aplica a»), al menos una competencia funcional y una comportamental. Con solo las cuatro competencias que dibuja el prototipo, el Docente orientador no tendría comportamental ni el Rector funcional (pregunta 17). El peso pondera dentro de su tipo; el 70/30 entre tipos no se configura.

### 2.2 Cronograma del ciclo (D.5.CRO.1 a 3)

- `GET /cronogramas?ANIO=2026&CALENDARIO=A` — el cronograma vigente (o en borrador) del año y calendario:
  ```jsonc
  { "rows": [{
    "id": 4, "anio": 2026, "calendario": "A", "version": 2, "estado": "BORRADOR",   // BORRADOR | PUBLICADO
    "protocolo": { "id": 1, "nombre": "Protocolo CNSC", "version": 1 },
    "etapas": [
      { "id": 10, "tipo": "SEGUIMIENTO", "nombre": "Seguimiento I", "inicio": "2026-03-02", "fin": "2026-05-29", "peso": null },
      { "id": 13, "tipo": "VALORACION_INTERMEDIA", "nombre": "Valoración I", "inicio": "2026-06-01", "fin": "2026-06-19", "peso": 40 },
      { "id": 15, "tipo": "VALORACION_FINAL", "nombre": null, "inicio": "2026-11-02", "fin": "2026-11-20", "peso": 60 }
    ]
  }] }
  ```
- `PUT /cronogramas/:id` — guarda el borrador (`PROTOCOLO`, `ETAPAS[]`). `POST /cronogramas` si no existe.
- `nombre` de la etapa: de 3 a 60 caracteres, obligatorio en Seguimiento y Valoración intermedia; nulo en las etapas únicas (Planeación, Valoración final, Notificación y recursos), que la pantalla muestra con «—».
- `POST /cronogramas/:id/publicar` — valida y publica. Errores con mensaje para el usuario: pesos de las valoraciones que no suman 100, etapas que se traslapan (salvo Notificación y recursos con Valoración final), más de 3 seguimientos o 2 valoraciones intermedias. Publicar un cambio sobre uno ya publicado crea una versión nueva y avisa a evaluadores y evaluados de los ciclos abiertos; «las etapas cerradas no se cambian ni se acortan las que están en curso» (D.5.CRO.3).
- Sin valoraciones intermedias, la final vale 100 y no pide peso.

### 2.3 Parámetros (D.5.PAR.1)

- `GET /parametros` y `PUT /parametros`. Registro único de la instalación: no se crea ni se elimina.
  ```jsonc
  { "DIAS_RESOLVER_RECURSOS": 15, "DIAS_DECIDIR_IMPEDIMENTO": 5, "DIAS_DECIDIR_RECUSACION": 10,
    "PLAZO_INTERPONER_RECURSOS": 10, "DIAS_ABRIR_NOTIFICACION_ELECTRONICA": 5, "DIAS_FIJACION_EDICTO": 10,
    "DIAS_RECORDATORIO_RECURSO": 10, "GRUPO_MINIMO_RESULTADOS": 5 }    // grupo mínimo: de 3 a 20
  ```
- Un cambio no altera los plazos de recursos ya presentados.

---

## 3. Ciclos y participantes (D.1)

### 3.1 Ciclos del establecimiento (D.1.CIC.1 a 5)

- `POST /ciclos/query` — `{ "BUSCAR": "", "ANIO": [], "CALENDARIO": [], "ESTADO": [], "PAGE_INDEX": 0, "PAGE_SIZE": 50 }` (`BUSCAR` por año o calendario). Filas **solo con cantidades**: `id`, `anio`, `calendario`, `estado`, `participantes`, `valoradas`, `notificadas`, `en_firme`, `excluidas`, `puede_cerrar`, `total_count`. Cómo se cuentan (propuesta del mock, porque las cifras del prototipo no cuadran entre pantallas): `participantes` = todas las evaluaciones del ciclo salvo las anuladas, incluidas las excluidas; `valoradas` = Valorada o más adelante (Notificada, En recurso, En firme); `notificadas` = Notificada o más adelante. Así salen las cifras de D.1.CIC.1 del ciclo 2026 (38, 24, 18, 11, 2).
- `GET /ciclos/apertura` — lo que necesita el modal Abrir ciclo:
  ```jsonc
  { "rows": [{
    "establecimientos": [{ "id": 12, "nombre": "IE Central" }],            // donde puede abrir (sector Oficial)
    "cronogramas": [{ "anio": 2026, "calendario": "B", "version": 1, "publicado_el": "2026-07-15",
                      "protocolo": "Protocolo CNSC · versión 1", "desde": "2026-08-03" }], // publicados; desde = fecha de apertura
    "existentes": [{ "fk_establecimiento": 12, "anio": 2026, "calendario": "A" }],          // no se abre otro igual
    "hoy": "2026-12-04"
  }] }
  ```
  Si el cronograma vigente va en borrador de una versión nueva, se congela la publicada. El cronograma de la Configuración no tiene un campo «Fecha de apertura»: el mock usa el inicio de su primera etapa (pregunta 19).
- `POST /ciclos` — `{ "FK_ESTABLECIMIENTO": 12, "ANIO": 2026, "CALENDARIO": "A" }`. Congela cronograma y protocolo (Regla 6) y genera participantes y evaluaciones En seguimiento (los funcionarios con Estatuto docente 1278 y asignación activa en el año). Errores con mensaje: «Ya hay un ciclo 2026 · calendario A en IE Central.», «No hay un cronograma publicado para 2027 · calendario A.», «El ciclo … se puede abrir desde el …».
- `GET /ciclos/:id` — detalle: `establecimiento`, `cronograma` y `protocolo` congelados (texto), `periodo_desde` y `periodo_hasta` (año escolar del ciclo: los períodos de servicio de un participante van dentro), avance por etapa (`etapa` con su nombre —Seguimiento I, Seguimiento II, Valoración intermedia: el de la versión congelada—, `tipo`, `inicio`, `fin`, `estado` de `ED_ESTADO_ETAPA`, `pendientes`, nulo en las Programadas), `por_estado` (las seis cantidades, también en cero) y las banderas `puede_cerrar`, `puede_reabrir`, `puede_ver_participantes`, `puede_gestionar_participantes`. Sin nombres ni calificaciones (Regla 3), aunque quien consulta sea el rector. Los pendientes los calcula el back; el mock cuenta En seguimiento en la Valoración final y Valoradas más En recurso en Notificación y recursos.
- `GET /ciclos/:id/cierre` — conteo de evaluaciones sin terminar (En seguimiento, Valorada, Notificada y En recurso) por estado, para la advertencia: `sin_terminar`, `en_firme`, `por_estado[]` (solo los que tienen alguna). `PUT /ciclos/:id/cerrar` (solo Abierto; lo cierra quien administra el establecimiento).

### 3.2 Participantes (D.1.PAR.1 a 6)

- `POST /ciclos/:id/participantes/query` — `{ "BUSCAR": "", "TIPO_EVALUADO": [], "ELEGIBLE": "S" | "N" | null, "PAGE_INDEX": 0, "PAGE_SIZE": 50 }` (`BUSCAR` por nombre o documento). Filas: `id_evaluacion`, `funcionario` (`id`, `nombre`, `tipo_documento`, `documento` sin puntos, `cargo`: la pantalla muestra «CC 79.445.120»), `tipo_evaluado`, `condicion_vinculacion`, `meses_acumulados`, `elegible`, `estado`, `con_solicitud` (marca bajo el nombre), `puede_excluir`, `puede_reincorporar`, `puede_designar_apoyo`, `total_count`. Solo para quien administra el establecimiento del ciclo (403 a los demás, también a la entidad territorial).
- `GET /ciclos/:id/participantes/:id_evaluacion` — **nuevo** («Ver participante»): lo de la fila más `periodos[]`, `evaluador` («Martha López (rector)»), `apoyos[]` (`nombre`, `alcance`), `origen` (`PROPUESTA` | `MANUAL`), `establecimiento` e `historial[]` (`fecha`, `tipo`: `INCLUSION` | `EXCLUSION` | `REINCORPORACION`, `motivo` ya con su etiqueta, `soportes[]`). Sin calificaciones. En el ciclo de rectores lo consulta la entidad territorial.
- `GET /ciclos/:id/participantes/candidatos` — **nuevo**: funcionarios del establecimiento que aún no participan (combo Funcionario de D.1.PAR.3), con `id`, `nombre`, `tipo_documento`, `documento`, `cargo`.
- `POST /ciclos/:id/participantes` — agregar un funcionario que el sistema no propuso:
  ```jsonc
  { "FK_FUNCIONARIO": 301, "CONDICION_VINCULACION": "PROPIEDAD_CARRERA", "MOTIVO": "…",   // motivo de 10 a 500
    "PERIODOS": [{ "INICIO": "2026-02-03", "FIN": "2026-11-30", "TIPO": "DOCENTE" }] }     // de 1 a 6
  ```
  Valores de lista por su código, como en el resto del módulo. El back calcula tipo de evaluado, meses acumulados y elegibilidad y rechaza períodos fuera del año escolar del ciclo o cruzados entre sí. Para la vista previa del modal: `POST /ciclos/:id/participantes/calcular` con `{ "PERIODOS": [...], "CONDICION_VINCULACION": "…" }` (la condición hace falta para la elegibilidad) → `tipo_evaluado`, `meses_acumulados`, `elegible`. Con el ciclo Cerrado responde 409 («no se agregan participantes»).
- Reglas del cálculo que usa el mock (propuesta, `lib/participantes.ts`): meses = días distintos de servicio / (365/12) con un decimal (03/02 a 30/11 = 9,9); tipo de evaluado = el del cargo con más días (empate: el más reciente); elegible = «En propiedad y en carrera» y al menos 3 meses.
- `PUT /evaluaciones/:id/excluir` — `MOTIVO` (código de `ED_MOTIVO_EXCLUSION`) y `SOPORTES`: de 1 a 3 `pk_tarchivo` subidos antes con `POST /soporte` (archivos de 10 MB, PDF e imágenes). Solo En seguimiento y con el ciclo Abierto. Avisa a la persona con el motivo.
- `PUT /evaluaciones/:id/reincorporar` — `MOTIVO` (propuesta: 10 a 500) y `SOPORTES`: de 1 a 3 `pk_tarchivo` subidos antes con `POST /soporte`. Solo con el ciclo Abierto y la evaluación Excluida del ciclo.
- `GET /ciclos/:id/apoyos/candidatos` — **nuevo**: quiénes pueden ser apoyo del evaluador (el mock ofrece coordinadores y docentes orientadores del establecimiento; el back define la regla).
- `POST /ciclos/:id/apoyos` — `{ "FUNCIONARIOS": [207, 208], "ALCANCE": "CICLO" | "EVALUACION", "FK_EVALUACION": null }`. Con `CICLO` se suma a todas las evaluaciones del ciclo que siguen en curso y a las que se agreguen después; nunca a la propia evaluación del apoyo. Con `EVALUACION`, error si el apoyo es el mismo evaluado («Carmen Medina no puede ser apoyo de su propia evaluación.»).

### 3.3 Vista territorial (D.1.REC.1 a 7)

- `POST /ciclos-establecimientos/query` — los ciclos de la instalación, solo con cantidades (pestaña del Administrador territorial; el Supervisor territorial la ve sin acciones). Filas como 3.1 más `establecimiento` y `puede_reabrir`.
- `GET /ciclos/:id/reapertura` — conteos para la advertencia, misma forma que `/cierre`: `sin_terminar` y `en_firme` («Sin terminar: 3 · En firme, sin cambios: 28»).
- `PUT /ciclos/:id/reabrir` — `{ "MOTIVO": "…" }` (propuesta: 10 a 500). Solo un ciclo Cerrado, solo el Administrador territorial, y solo para las evaluaciones que no están En firme.
- `GET /ciclos/:id` también sirve a la entidad territorial («Ver detalle» de D.1.REC.2): avance y cantidades, sin la pestaña Participantes.
- `GET /ciclos-rectores/actual` — cabecera de la vista: `id`, `anio`, `calendario`, `estado` («Ciclo de rectores 2026 · Abierto»: el abierto más reciente), o `rows: []` para el estado vacío «No hay un ciclo de rectores abierto.».
- `POST /ciclos-rectores/query` — `{ "FK_CICLO": 50, "BUSCAR": "", "ESTADO": [], "EVALUADOR_RECTORES": [88], "PAGE_INDEX": 0, "PAGE_SIZE": 50 }` (`BUSCAR` por rector o establecimiento; `EVALUADOR_RECTORES` por id de usuario). Filas: `id_evaluacion`, `rector`, `fk_establecimiento`, `establecimiento`, `fk_evaluador`, `evaluador_rectores` (nulo = «Sin asignar»), `estado`, `total_count`.
- `GET /ciclos-rectores/apertura` — `cronogramas` (como en `/ciclos/apertura`), `existentes` (`anio`, `calendario`), `elegibles` y `total` («15 rectores elegibles de 17 (sector Oficial)»), `hoy`. `POST /ciclos-rectores` — `{ "ANIO": 2026, "CALENDARIO": "A" }`: abre el ciclo de rectores de la instalación con las evaluaciones de los rectores elegibles, sin evaluador asignado.
- `GET /usuarios-territoriales` — **nuevo**: usuarios con rol territorial (`id`, `nombre`, `rol`) para los combos de evaluador de rectores y superior jerárquico («Jorge Salazar · Supervisor territorial») y el filtro Evaluador de rectores.
- `POST /ciclos-rectores/:id/evaluadores` — `{ "ASIGNAR_POR": "GRUPO" | "RECTOR", "ESTABLECIMIENTOS": [], "EVALUACIONES": [], "FK_USUARIO": 88, "ACTO_DESIGNACION": "…" }` (acto opcional, hasta 200). Solo usuarios con rol territorial. Llena solo los rectores sin evaluador y responde `{ actualizadas }`; si no cambia ninguno, 400 «No se asignó el evaluador…». Cambiar uno ya asignado es una reasignación con motivo (Secciones 3.3 y 7.1): `PUT /evaluaciones/:id/reasignar`, desde la fila del rector.
- `POST /superiores-jerarquicos` — `{ "APLICA_A": "CICLO_RECTORES" | "ESTABLECIMIENTOS", "FK_CICLO": 7, "ESTABLECIMIENTOS": [], "FK_USUARIO": 90, "ACTO_DESIGNACION": "…" }`. El back rechaza a quien sea evaluador de un caso que resolvería («Solo usuarios con rol territorial y distintos del evaluador de cada caso.»). El modal muestra, en solo lectura, los evaluadores de rectores del ciclo: `GET /ciclos-rectores/:id/evaluadores`.

---

## 4. Evaluaciones y ficha (D.2)

### 4.1 Listado (D.2.LIS.1 a 6)

- `POST /evaluaciones/query` — `{ "BUSCAR": "", "CICLO": [], "ESTADO": [], "TIPO_EVALUADO": [], "CON_PENDIENTES": null, "PAGE_INDEX": 0, "PAGE_SIZE": 50 }`. Devuelve **solo** las evaluaciones donde la persona es evaluador, apoyo o superior jerárquico. Nunca la calificación.
  ```jsonc
  { "rows": [{
    "id": 501, "funcionario": { "nombre": "Juan Ramírez", "documento": "1098765432" },
    "tipo_evaluado": "DOCENTE", "ciclo": 2026, "estado": "EN_SEGUIMIENTO",
    "etapa_actual": "Seguimiento II", "limite": "2026-09-30", "pendientes": 2,
    "con_solicitud": "N",                       // marca «Con solicitud sobre el evaluador»
    "funcion": "EVALUADOR",                     // EVALUADOR | APOYO | SUPERIOR
    "puede": { "registrar_seguimiento": "S", "aportar_evidencia": "S", "registrar_valoracion": "N",
               "notificar": "N", "resolver_recurso": "N", "anular": "S", "reasignar_evaluador": "N" },
    "total_count": 18
  }] }
  ```
- Columnas en pantalla: Funcionario, Tipo de evaluado, Ciclo, Estado, Etapa actual, Fecha límite, Pendientes. **Reasignar al evaluador se abre desde el listado** (D.2.FIC.9), para la entidad territorial.
- Cada fila trae además `fk_ciclo`, `establecimiento` y `en_firme_desde`, y `puede` completo: `abrir_ficha`, `registrar_seguimiento`, `aportar_evidencia`, `registrar_valoracion`, `notificar`, `resolver_recurso`, `anular`, `reasignar_evaluador`, `anular_autoridad`. `funcion` llega nula cuando la persona no tiene función en el caso (vista territorial).
- `CON_PENDIENTES` va como `"S" | "N" | null`. Sin filtro de estado no se devuelven las anuladas: solo con `"ESTADO": ["ANULADA"]`.
- Implementado en el mock (fase 3a): el superior jerárquico ve las de su designación desde que están Notificadas (resuelve la apelación y anula después de notificar); el apoyo, las que apoya; el evaluador, las suyas de todos los ciclos.
- **Etapa actual y pendientes** (los calcula el back; el mock usa `lib/ficha.ts`): En seguimiento, la etapa es el primer seguimiento ya iniciado sin registrar (aunque haya vencido: «Seguimiento II · 30/09/2026» de Juan Ramírez el 04/12/2026) y, con los seguimientos al día, la valoración final; Valorada, Notificada y En recurso, Notificación y recursos; En firme, ninguna. Pendientes: seguimientos ya iniciados sin registrar, evidencias esperadas de compromisos concertados aún no aportadas y la valoración final cuando ya es la etapa actual; Valorada, la notificación; En recurso, la decisión. Así salen «2 (un seguimiento y una evidencia por aportar)» de Juan Ramírez y los 3 de Sandra Pineda.
- Administrador territorial (D.2.LIS.5 y D.2.FIC.9): el mismo endpoint le devuelve todas las evaluaciones de su alcance (D.2.FIC.9 lo muestra con el listado completo, y D.2.LIS.5 con el filtro `"ESTADO": ["EN_FIRME"]`), con `establecimiento` y `en_firme_desde`, **sin ficha** (`GET /evaluaciones/:id` le responde 403) y con dos acciones: `reasignar_evaluador` (evaluaciones en curso) y `anular_autoridad` (solo En firme). La pantalla le muestra Funcionario, Establecimiento, Tipo de evaluado, Ciclo, Estado, Etapa actual y En firme desde.
- `GET /evaluaciones/:id/evaluadores-candidatos` — **nuevo**: el combo «Evaluador sustituto» de D.2.FIC.9 (`id` del usuario, `nombre`, `cargo`). El mock ofrece los coordinadores del establecimiento (D.2.FIC.9 propone a Carmen Medina) sin el evaluado ni el evaluador actual; en el ciclo de rectores, los usuarios territoriales sin el superior jerárquico. Quien pasa a evaluar deja de ser apoyo de esa evaluación.
- `PUT /evaluaciones/:id/anular` — `{ "MOTIVO": "…" }`. El evaluador antes de notificar; el superior jerárquico después.
- `PUT /evaluaciones/:id/anular-autoridad` — `MOTIVO` y `SOPORTES`: de 1 a 3 `pk_tarchivo` (PDF o imagen, 10 MB) subidos antes con `POST /soporte`. Solo En firme, Administrador territorial (Regla 25).
- Exportar (PDF y Excel): `POST /reportes/ed-evaluaciones` con los mismos filtros; columnas Funcionario, Estado y Etapa, sin calificaciones.
- Recordar compromisos (en lote, D.2.LIS.1): `POST /evaluaciones/recordar-compromisos` con `{ "EVALUACIONES": [] }` (vacío = todas las del evaluador En seguimiento). El mock avisa a las que tienen compromisos En concertación o ninguno y responde `{ "avisados": n }`. Solo el evaluador.

### 4.2 Ficha — resumen y pestañas (D.2.FIC.1, 1a, 9)

`GET /evaluaciones/:id` — el resumen y lo que la persona puede ver y hacer en esta evaluación.

```jsonc
{ "rows": [{
  "id": 501, "ciclo": 2026, "estado": "EN_SEGUIMIENTO", "funcion": "EVALUADOR",
  "evaluado": { "nombre": "Juan Ramírez", "tipo_documento": "CC", "documento": "79445120", "tipo_evaluado": "DOCENTE" },
  "evaluador": { "nombre": "Martha López", "cargo": "rector" },          // la pantalla: «Martha López (rector)»
  "apoyos": [{ "nombre": "Luis Herrera", "cargo": "Coordinador" }],
  "etapa_actual": { "nombre": "Seguimiento II", "hasta": "2026-09-30" },
  "pendientes": { "cantidad": 2, "detalle": "un seguimiento y una evidencia por aportar" },   // «2 (un seguimiento y una evidencia por aportar)»
  "con_solicitud": "N",
  "plan_anterior": null,                        // D.2.FIC.1a: { ciclo, nivel, estado_plan, acciones[{ competencia, accion, fecha_limite, estado }] }
  "pestanas": ["RESUMEN", "COMPROMISOS", "EVIDENCIAS", "SEGUIMIENTOS", "VALORACION_PRELIMINAR", "VALORACION"],
  "puede": { "reasignar_evaluador": "N", "proponer_compromiso": "S", "aportar_evidencia": "S", … }
}] }
```

- Implementado en el mock (fase 3a) con además: `fk_ciclo`, `establecimiento`, `persona` (quien consulta: firma «Aportada por: Martha López · Evaluador» en D.2.FIC.12), `rango_ciclo` (`desde`, `hasta`: año escolar, para las fechas de evidencias y compromisos), `hoy` (tope de las fechas; no se registra a futuro) y `puede` con `proponer_compromiso`, `aportar_evidencia`, `registrar_seguimiento` (evaluador), `observar_seguimiento` (apoyo), `registrar_valoracion`, `notificar` y `anular`. `plan_anterior` lleva el nivel del ciclo anterior: solo lo reciben el evaluador y el evaluado (Regla 3).
- La entidad territorial no abre la ficha (403). Una evaluación anulada no se abre (404).

- `pestanas` sale de la función y del estado: el apoyo no recibe `VALORACION` ni `PLAN`; `VALORACION_PRELIMINAR` la reciben el apoyo (para escribirla) y el evaluador (para leerla); `NOTIFICACION` y `PLAN` aparecen solo después de registrar la valoración final (el prototipo se contradice en esto: pregunta 14); `COMPROMISOS` solo si el cronograma activa la etapa. En el Resumen la etiqueta del apoyo es «Apoyo del evaluador».
- `PUT /evaluaciones/:id/reasignar` — `{ "FK_EVALUADOR": 77, "MOTIVO": "…" }`. Solo la entidad territorial. El evaluador anterior pierde el acceso.

### 4.3 Compromisos (D.2.FIC.2, 10, 11)

- `GET /evaluaciones/:id/compromisos` — filas: `id`, `fk_competencia`, `competencia`, `compromiso`, `evidencia_esperada`, `fecha_revision`, `propuesto_por` (`nombre`, `funcion`), `estado`, `observaciones` (de la devolución), `puede_decidir` (solo la parte que no lo propuso, mientras está En concertación y la evaluación En seguimiento).
- `GET /evaluaciones/:id/competencias` — **nuevo**: las competencias del protocolo congelado en el ciclo que aplican al tipo de evaluado (`id`, `nombre`, `tipo`, `area_gestion`), para los combos de Proponer compromiso y Aportar evidencia.
- Proponen el evaluador y el evaluado, con la evaluación En seguimiento (el apoyo y el superior consultan). Las observaciones solo se mandan al devolver.
- `POST /evaluaciones/:id/compromisos` — `{ "FK_COMPETENCIA": 3, "COMPROMISO": "…", "EVIDENCIA_ESPERADA": "…", "FECHA_REVISION": null }` (20 a 500 y 10 a 300; competencia del protocolo congelado que aplica al tipo de evaluado).
- `PUT /compromisos/:id/decision` — `{ "DECISION": "ACEPTAR" | "DEVOLVER", "OBSERVACIONES": "…" }` (observaciones de 10 a 500, obligatorias al devolver).

### 4.4 Evidencias (D.2.FIC.3, 12, 13)

- `GET /evaluaciones/:id/evidencias` — filas: `id`, `fecha`, `tipo`, `competencias[]`, `descripcion`, `aportada_por` (`nombre`, `funcion`), `archivos[]` (ids del file-service), `puede_retirar`.
- `POST /evaluaciones/:id/evidencias` — `TIPO`, `FECHA` (dentro del año escolar), `COMPETENCIAS[]` (una o más), `DESCRIPCION` (10 a 500) y `ARCHIVOS`: hasta 5 `pk_tarchivo` de 10 MB sin ejecutables, subidos antes con `POST /soporte`. Solo En seguimiento. Avisa a la contraparte si la aporta otra persona.
- `PUT /evidencias/:id/retirar` — solo quien la aportó y antes de la valoración. No se elimina.
- `archivos[]` llega como `{ id, nombre }` (id del file-service; nulo en los datos de prueba del mock). La fecha va dentro del año escolar y no es futura. El superior jerárquico no aporta.

### 4.5 Seguimientos (D.2.FIC.4, 14, 14a; D.6.MIE.12)

- `GET /evaluaciones/:id/seguimientos` — **todos** los ítems de seguimiento del cronograma, también los que aún no se registran («Seguimiento II · hasta el 30/09/2026 · Aún no registrado»): `etapa`, `hasta`, `registrado` (S/N), `fecha`, `observaciones_evaluador`, `acuerdos`, `observaciones_apoyo`, `observaciones_evaluado`, `observaciones_evaluado_hasta` («Disponible hasta»).
- `POST /evaluaciones/:id/seguimientos` — evaluador: `{ "FK_ETAPA": 11, "FECHA": "…", "OBSERVACIONES": "…", "ACUERDOS": "…" }` (20 a 2000 y hasta 1000). No se modifica: una corrección es un seguimiento nuevo (Regla 16).
- `PUT /seguimientos/:id/observaciones-apoyo` — `{ "FECHA": "…", "OBSERVACIONES": "…" }` (propuesta: 10 a 2000). D.2.FIC.14a pide la fecha al apoyo y le deja escribir en un seguimiento que el evaluador aún no registra; se registran una vez.
- Cada ítem trae `id`, `fk_etapa`, `inicio` y los permisos `puede_registrar` (evaluador), `puede_observar_apoyo` y `puede_observar_evaluado`. El modal registra el primer ítem ya iniciado que falta; la fecha va del inicio de la etapa a hoy.
- `PUT /seguimientos/:id/observaciones-evaluado` — `{ "OBSERVACIONES": "…" }` (hasta 1000), hasta el cierre de la etapa.

### 4.6 Valoración (D.2.FIC.5, 5a, 5a-bis, 5b, 6, 6a, 15)

Solo para el evaluador. El apoyo, el superior jerárquico y quien administra el establecimiento reciben 403. El evaluado (Mi evaluación) la recibe desde Notificada, solo lo registrado; antes, `reservada: "S"` sin valoraciones (Regla 18).

- `GET /evaluaciones/:id/valoraciones` — una sola fila (implementado en el mock, fase 3b):
  ```jsonc
  { "rows": [{
    "valoraciones": [{
      "id": 50101, "nombre": "Valoración I", "tipo": "VALORACION_INTERMEDIA", "peso": 40, "estado": "REGISTRADA",
      "inicio": "2026-10-01", "fin": "2026-10-15", "registrada_el": "2026-10-14",
      "competencias": [{ "id": 1, "nombre": "Gestión académica", "tipo": "FUNCIONAL", "area_gestion": "ACADEMICA", "peso_relativo": 2,
                         "puntaje": 80, "sustento": "…", "evidencias": [{ "id": 7000, "descripcion": "Plan de aula del primer período" }],
                         "nivel": "SATISFACTORIO" }],
      "promedio_funcional": 80.00, "promedio_comportamental": 73.33, "calificacion": 78.00, "nivel": "SATISFACTORIO",
      "observaciones_generales": null,
      "puede_editar": "N", "puede_registrar": "N", "motivo_no_registra": "La valoración ya está registrada: no se modifica.",
      "base_preliminar": null                       // { autor, copiada_el } mientras se puede deshacer la copia de la preliminar
    }, { "id": 50102, "nombre": "Valoración final", "tipo": "VALORACION_FINAL", "peso": 60, "estado": "BORRADOR", … }],
    "calificacion_final": 80, "nivel": "SATISFACTORIO", "reservada": "N"
  }] }
  ```
- Las valoraciones son las etapas de valoración del cronograma congelado; el `peso` sale del cronograma (D.5.CRO.1). El nombre: las intermedias «Valoración I», «II»… y «Valoración final» (pregunta 16). Cada competencia trae `area_gestion` («Funcional · Académica» bajo el nombre) y `peso_relativo` (del protocolo). Las evidencias son de la carpeta y llegan con su descripción.
- Cálculo (Regla 5; reglas puras en `lib/valoracion.ts`, las mismas del mock y de la vista previa): promedio de cada tipo ponderado con el peso relativo de cada competencia dentro del tipo; calificación = 0,70 · funcional + 0,30 · comportamental, con dos decimales y solo con todas las competencias puntuadas; calificación final = las calificaciones ponderadas con los pesos del cronograma, redondeada a entero solo al final (78,00 y 82,00 → 80); nivel con la escala de D.2.DOC.1, también por competencia. Mientras el evaluador escribe, el back devuelve la final con el borrador (es lo que muestra «Calificación final (con la Valoración I: 78)»).
- `puede_editar`: el evaluador, En seguimiento, con la valoración en borrador. `puede_registrar`, con su motivo cuando no: ya registrada, ya no está En seguimiento, **solicitud sobre el evaluador sin decidir**, la etapa aún no empieza, o falta registrar una anterior ya iniciada («Primero registre la Valoración I.»).
- `PUT /valoraciones/:id/borrador` — `{ "COMPETENCIAS": [{ "FK_COMPETENCIA": 3, "PUNTAJE": 85, "SUSTENTO": "…", "EVIDENCIAS": [41] }], "OBSERVACIONES_GENERALES": "…" }`. Admite lo incompleto (`PUNTAJE: null`), pero lo escrito va en rango: puntaje entero de 1 a 100, sustento hasta 1000, observaciones hasta 2000, evidencias de la carpeta. Guardar confirma una copia de la preliminar (ya no se deshace).
- `POST /valoraciones/:id/registrar` — valida que cada competencia tenga puntaje (1 a 100) y sustento (20 a 1000); el error nombra las que faltan. Queda registrada y no se modifica (Regla 17). La final pasa la evaluación a Valorada; una intermedia la deja En seguimiento. Respuesta: `{ "id", "estado_evaluacion", "nivel", "aviso_consecutiva": "S" | "N", "ciclos_consecutivos": [2025, 2026] }` (D.2.FIC.15: el sistema solo avisa; el nivel anterior es el del plan del ciclo anterior o el de la evaluación del ciclo anterior). El front, con cambios sin guardar, guarda el borrador antes de registrar.
- `POST /valoraciones/:id/deshacer-base` restaura el borrador anterior a la copia de la preliminar (D.2.FIC.5a-bis y 5b); 409 si ya no hay copia que deshacer.

### 4.7 Valoración preliminar del apoyo (D.2.FIC.20 a 20d)

- `GET /evaluaciones/:id/valoracion-preliminar` — una fila: `estado` (`BORRADOR` | `ENVIADA` | `null`), `autor`, `enviada_el`, `cambios_sin_enviar`, `competencias[]` (`id`, `nombre`, `tipo`, `area_gestion`, `puntaje_sugerido`, `sustento`, `evidencias[{ id, descripcion }]`), `puede_editar`, `puede_enviar`, `puede_usar_como_base`, `fk_valoracion_destino` y `motivo_no_usa`. No calcula promedios ni nivel. No aplica a rectores (404); el superior y el evaluado reciben 403.
- Al **apoyo** le llega su borrador (todas las competencias del protocolo, vacías si aún no escribe); `ENVIADA` cuando lo guardado es igual a lo último enviado, `BORRADOR` con `cambios_sin_enviar: "S"` si lo corrigió después de enviarlo. Al **evaluador** le llega **solo lo último enviado** (el borrador del apoyo nunca); sin envío, `estado: null` y `competencias: []` (D.2.FIC.20b).
- `PUT /evaluaciones/:id/valoracion-preliminar` — `{ "COMPETENCIAS": [ … como el borrador ] }`, mismos rangos que el borrador de la valoración.
- `POST /evaluaciones/:id/valoracion-preliminar/enviar` — exige cada competencia completa (puntaje 1 a 100, sustento 20 a 1000). Avisa al evaluador sin puntajes. Se corrige y se reenvía mientras no se registre la valoración final; después, 409.
- `POST /valoraciones/:id/usar-preliminar` — copia puntajes, sustentos y evidencias de lo enviado al borrador del evaluador (reemplaza el que hubiera y guarda el anterior para Deshacer). El destino (`fk_valoracion_destino`) es la primera valoración en borrador cuya etapa ya empezó y cuyas anteriores están registradas.

### 4.8 Notificación (D.2.FIC.7, 7a, 7b, 16 a 16b; D.2.DOC.1 y 2)

- `GET /evaluaciones/:id/notificacion` — una fila, desde Valorada (antes, 409). La reciben el evaluador, el superior jerárquico (consulta) y el evaluado; el apoyo, 403. Sin calificaciones:
  ```jsonc
  { "rows": [{
    "electronica_autorizada": "S", "autorizada_el": "2026-11-28T09:12", "correo": "j.ramirez@iecentral.edu.co",
    "dias_fijacion_edicto": 10, "dias_abrir_electronica": 5,
    "registrada": { "id": 9003, "tipo": "PERSONAL", "registrada_el": "2026-11-25", "fecha_hora": "2026-12-02T09:00", "lugar": "Rectoría",
                    "asistio": null, "fijacion": null, "desfijacion": null, "enviada_el": null, "correo": null, "abierta_el": null },
    "notificada_el": null, "recurso_hasta": null,            // desde Notificada: «Plazo para interponer recursos hasta…»
    "protocolo_firmado": null,                                // { id, nombre }
    "puede_notificar": "S", "motivo_no_notifica": null,
    "puede_registrar_asistencia": "S", "puede_cargar_protocolo": "S",
    "desfijacion": "2026-12-17"                               // solo con ?FIJACION=2026-12-02
  }] }
  ```
  `?FIJACION=` devuelve la desfijación calculada en días hábiles (el front la pide de nuevo al cambiar la fecha y no cuenta días). El correo y la autorización solo van si el evaluado autorizó la notificación electrónica (`PUT /mi-evaluacion/notificacion-electronica`, fase 4).
- `POST /evaluaciones/:id/notificacion` — según el tipo (`PERSONAL`: `FECHA_HORA` y `LUGAR` de 3 a 100; `EDICTO`: `FIJACION`; `ELECTRONICA`: nada, 409 sin autorización). La citación y la fijación no van antes de la valoración final. Bloqueado con una solicitud sobre el evaluador. Se puede registrar otra notificación mientras la evaluación siga Valorada (p. ej. por edicto si no asistió a la citación); la última es la vigente.
- `PUT /notificaciones/:id/asistio` — `{ "ASISTIO": "S" | "N" }`, una vez y solo desde la fecha de la citación («Se registra después de la fecha de la citación.»). «S» deja la evaluación Notificada en la fecha de la citación; «N» la deja Valorada para notificar por edicto. Electrónica pasa a Notificada cuando el evaluado abre el enlace (en 5 días hábiles) y por edicto al llegar la desfijación: los dos los resuelve el back.
- `POST /evaluaciones/:id/protocolo-firmado` — `{ "ARCHIVO": pk_tarchivo }` de un PDF de hasta 10 MB subido antes con `POST /soporte`; reemplaza el anterior. El evaluador, desde Valorada hasta En recurso.
- `puede.descargar_protocolo` en la ficha (§4.2): el evaluador desde Valorada y el evaluado desde Notificada.

#### Documentos PDF por el `reporting-service` (D.2.DOC.1 y 2)

`POST /reportes/ed-protocolo` y `POST /reportes/ed-edicto` con `{ "format": "pdf", "filters": { "FK_EVALUACION": 501 } }` (el edicto, además `FIJACION` mientras no esté registrado). A4 vertical, sin QR, con el membrete del establecimiento (nombre, DANE, NIT, municipio y «Generado el» con fecha y hora). El mock responde un PDF mínimo; el de protocolo responde 403 a quien no es el evaluador (desde Valorada) ni el evaluado (desde Notificada).

- **Protocolo de evaluación de desempeño** (D.2.DOC.1), con calificaciones; solo lo descargan el evaluador y el evaluado y no se envía por correo:
  - Título «PROTOCOLO DE EVALUACIÓN DE DESEMPEÑO» y subtítulo «Ciclo 2026 · Calendario A · Protocolo CNSC, versión 1».
  - Datos: Evaluado, Documento, Tipo de evaluado, Condición de vinculación, Evaluador (nombre · cargo), Establecimiento.
  - **Valoraciones**: Valoración, Fechas (de la etapa), Peso, Calificación con dos decimales («78,00»).
  - **Competencias de la valoración final**: Competencia, Tipo, Peso relativo, Puntaje, Nivel.
  - **Resultado**: Promedio funcional, Promedio comportamental (dos decimales), Calificación final (entera), Nivel de desempeño, y la nota «Escala: Sobresaliente 90 a 100 · Satisfactorio 60 a 89 · No satisfactorio 1 a 59.».
  - **Constancia de notificación**: Tipo de notificación, Fecha y hora, Lugar, Asistió (por edicto: fijación y desfijación; electrónica: envío y apertura).
  - **Firmas** fijas: evaluador (cargo · Evaluador) y evaluado (tipo · Evaluado).
  - Pie: «Protocolo de evaluación de desempeño · Documento reservado: solo evaluador y evaluado» y «Página n de m».
- **Edicto de notificación** (D.2.DOC.2), **sin calificaciones**:
  - Título «EDICTO DE NOTIFICACIÓN» y subtítulo «Evaluación anual de desempeño · Ciclo 2026».
  - Texto: «El rector de la Institución Educativa IE Central hace saber que no fue posible notificar personalmente el resultado de la evaluación anual de desempeño laboral del funcionario que se identifica abajo, y por eso se notifica por edicto, que se fija en un lugar visible del establecimiento.»
  - Datos: Funcionario, Documento, Tipo de evaluado, Ciclo (año · calendario), Evaluador, Establecimiento.
  - **Fijación y desfijación**: Fecha de fijación, Fecha de desfijación (calculada en días hábiles), Días de fijación («10 días hábiles», parámetro D.5.PAR.1), Efecto «La notificación se surte al desfijar el edicto.».
  - Nota: «Contra la evaluación proceden los recursos de reposición y apelación, que se presentan en Mi evaluación dentro del plazo para interponer recursos, contado desde la notificación.»
  - **Constancia**: firma de quien notifica (nombre, «Rector · Quien notifica»). Pie: «Edicto de notificación · IE Central» y «Página n de m».

### 4.9 Plan de desarrollo (D.2.FIC.8, 8a, 17 a 19; D.6.MIE.10, 10a, 13)

- `GET /evaluaciones/:id/plan` — una fila; solo evaluador y evaluado (el apoyo y el superior, 403):
  ```jsonc
  { "rows": [{
    "estado": "EN_CONCERTACION",          // null sin acciones; CONCERTADO cuando el evaluado aceptó todas; CERRADO
    "obligatorio": "N",                   // "S" con un No satisfactorio (solo al evaluador y, desde Notificada, al evaluado)
    "fecha_minima": "2026-11-25",         // las fechas límite van después: la notificación o, antes, hoy
    "acciones": [{ "id": 9500, "fk_competencia": 4, "competencia": "Liderazgo", "accion": "Curso de liderazgo pedagógico.",
                   "responsable": "Juan Ramírez", "fecha_limite": "2027-05-30", "concertacion": "CONCERTADO", "estado": "PENDIENTE",
                   "observaciones": null, "creada": "2026-11-25",
                   "avances": [{ "fecha": "2026-12-03", "estado": "EN_CURSO", "avance": "…", "por": { "nombre": "Martha López", "funcion": "EVALUADOR" } }],
                   "puede_registrar_avance": "S", "puede_decidir": "N" }],
    "puede_proponer": "S", "puede_cerrar": "N", "motivo_no_cierra": "Se cierra cuando toda acción esté Cumplida o No cumplida."
  }] }
  ```
- `POST /evaluaciones/:id/plan/acciones` — `{ "FK_COMPETENCIA": 3, "ACCION": "…", "RESPONSABLE": "…", "FECHA_LIMITE": "…" }` (10 a 500, 3 a 100; fecha posterior a `fecha_minima`). El evaluador, desde Valorada y con el plan abierto. Nace Pendiente y En concertación.
- `PUT /acciones/:id/decision` — el evaluado: `{ "DECISION": "ACEPTAR" | "DEVOLVER", "OBSERVACIONES": "…" }` (10 a 500 al devolver). La devuelta queda `DEVUELTO` (nombre por confirmar, como en compromisos).
- `POST /acciones/:id/avances` — `{ "FECHA": "…", "ESTADO": "EN_CURSO", "AVANCE": "…" }` (10 a 1000; fecha entre la creación de la acción y hoy). El evaluador en toda acción concertada; el evaluado en las que tiene a su cargo (`responsable` igual a su nombre); desde Notificada y con el plan abierto. El estado del avance pasa a la acción.
- `PUT /evaluaciones/:id/plan/cerrar` — solo si toda acción está Cumplida o No cumplida; después no se registran avances ni se proponen acciones.

---

## 5. Recursos y solicitudes sobre el evaluador (D.3)

- `POST /recursos/query` — `{ "BUSCAR": "", "ESTADO": ["PRESENTADO"], "PAGE_INDEX": 0, "PAGE_SIZE": 50 }`. Filas: `id`, `evaluado`, `tipo`, `presentado` (fecha y hora; la lista muestra solo la fecha), `resuelve` (`EVALUADOR` | `SUPERIOR`), `estado`, `plazo_vencido` (marca), `puede_resolver`. La apelación se remite sola al superior jerárquico.
- `GET /recursos/:id` — motivos, soportes y, si está resuelto, quién resolvió (nombre y función: «Martha López (evaluador)»), `resuelto` en fecha y hora, la decisión, su motivación y las versiones de la valoración (D.3.REC.5): `version`, `origen` (`REGISTRADA` | `AJUSTADA`), `fecha`, calificación de cada valoración, final, nivel y `vigente`. Solo quien resolvió y el evaluado.
- `PUT /recursos/:id/resolver` — `{ "DECISION": "CONFIRMA" | "MODIFICA", "MOTIVACION": "…" }` (hasta 3000). Con `MODIFICA` va además la valoración ajustada:
  ```jsonc
  { "AJUSTES": [{ "FK_VALORACION": 902, "COMPETENCIAS": [{ "FK_COMPETENCIA": 3, "PUNTAJE": 70, "SUSTENTO": "…" }] }] }
  ```
  El back recalcula (Regla 19), conserva la versión anterior y vuelve la evaluación a Notificada. Avisa al evaluado sin calificaciones. Para la vista previa del antes y después: `POST /recursos/:id/calcular-ajuste`.
- `POST /solicitudes/query` — `{ "BUSCAR": "", "TIPO": [], "ESTADO": [], "PAGE_INDEX": 0, "PAGE_SIZE": 50 }`. Filas: `id`, `evaluado`, `evaluador` (no se muestra cuando quien consulta es el evaluador), `tipo`, `presentada`, `estado`, `puede_decidir`.
- `POST /solicitudes` — impedimento (lo presenta el evaluador): `FK_EVALUACION`, `CAUSAL` (hasta 1000) y `SOPORTES`: hasta 3 `pk_tarchivo` de 10 MB subidos antes con `POST /soporte`. Marca la evaluación «Con solicitud sobre el evaluador».
- `PUT /solicitudes/:id/decidir` — `{ "DECISION": "ACEPTADA" | "RECHAZADA", "FK_SUSTITUTO": 79, "MOTIVACION": "…" }`. El «Evaluador sustituto» nunca es el evaluador anterior ni el evaluado. Contra la decisión no hay recurso.
- Implementado en el mock (fase 5, `evaluacion-desempeno-recursos.ts`; datos en `mocks/db/evaluacion-desempeno/recursos.ts`; reglas puras en `lib/recursos.ts`):
  - **Quién ve qué.** Recursos: el evaluador, los de sus evaluaciones (resuelve la reposición); el superior jerárquico, los de su designación (resuelve la apelación); el Administrador territorial, todos, en consulta; el evaluado, los suyos (sin la marca). Solicitudes: el superior jerárquico las de su designación (decide); el evaluador las que lo involucran (contra él o presentadas por él) con `evaluador: null`; el Administrador territorial, todas; el evaluado, las suyas. Cada fila trae `fk_evaluacion` y la `funcion` de quien consulta (`EVALUADOR` | `SUPERIOR` | `TERRITORIAL` | `EVALUADO`), y el porqué de lo que no puede (`motivo_no_resuelve`, `motivo_no_decide`) para el tooltip. Orden: primero lo que está por resolver o decidir y, dentro, lo más reciente.
  - **`plazo_vencido`**: el recurso sigue Presentado después del día de `resolver_hasta` (vence a las 11:59 p. m.). No se manda al evaluado.
  - **`GET /recursos/:id`** trae además `fk_evaluacion`, `tipo_evaluado`, `ciclo`, `resuelve_por` («Martha López (evaluador)», también antes de resolver: quien lo resolverá), `resolver_hasta`, `con_calificaciones` (S/N), `puede_resolver`, `funcion` y dos bloques con calificaciones que llegan en `null` a quien no puede verlos (Regla 3): `valoraciones` (las registradas del ciclo con `id`, `nombre`, `peso`, `calificacion` y sus competencias con `id`, `nombre`, `tipo`, `area_gestion`, `peso` relativo y `puntaje`: la base de la valoración ajustada, solo para quien puede resolver) y `versiones` (de la más reciente a la primera: `version`, `origen`, `fecha`, `valoraciones: [{ nombre, peso, calificacion }]`, `calificacion_final`, `nivel`, `vigente`; solo resuelto y solo para quien lo resolvió y el evaluado). El superior y el Administrador territorial ven el detalle de un recurso que no resolvieron sin versiones.
  - **Vista previa (D.3.REC.4):** el front la calcula con las reglas de la ficha (`vistaPreviaAjuste`); el mock no implementa `POST /recursos/:id/calcular-ajuste`. Lo que vale es lo que recalcula el back al resolver.
  - **`PUT /recursos/:id/resolver`:** con `MODIFICA`, de una a tres valoraciones registradas, distintas, con competencias de esa valoración; puntaje de 1 a 100; sustento (20 a 1000, como el de la valoración) en cada competencia cuyo puntaje cambia; al menos un cambio (si no, «la decisión es Confirma la evaluación»). Guarda la versión anterior (la primera, «Valoración registrada», con la fecha de registro de la valoración final), aplica los puntajes y el sustento del ajuste a las competencias y agrega la ajustada como Vigente. La evaluación vuelve al estado que tenía al presentarse el recurso (Notificada) si no queda otro por resolver. Responde `{ id, estado_evaluacion, aviso: "Se avisó a Luisa Duarte, sin calificaciones." }`. 403 a quien no resuelve ese tipo; 409 si ya está resuelto.
  - **`GET /solicitudes/:id`** (Ver detalle y Decidir): la fila más `causal`, `soportes`, `presentada_por` (`{ nombre, funcion }`) y `decision` (`{ decision, sustituto, motivacion, decidida_el, por }` o null).
  - **`GET /solicitudes/evaluaciones-impedimento`** (D.3.SOL.3): las evaluaciones donde quien consulta es el evaluador, En seguimiento, Valorada o Notificada, sin otro impedimento por decidir: `id`, `evaluado`, `tipo_evaluado`, `ciclo` («Sandra Pineda · Docente · Ciclo 2026»). Vacía para quien no evalúa: el botón «Presentar impedimento» se ofrece a quien tiene `es_evaluador` o `es_evaluador_rectores`.
  - **`GET /solicitudes/:id/sustitutos`** (solo el superior): los directivos del establecimiento (en el ciclo de rectores, los usuarios territoriales), sin el evaluador anterior ni el evaluado. `FK_SUSTITUTO` debe ser uno de ellos.
  - **`POST /solicitudes`** responde `{ id }` (201) y pone la marca. **`PUT /solicitudes/:id/decidir`** responde `{ id, evaluador }`: la marca se quita si no queda otra solicitud presentada y, aceptada, el sustituto pasa a ser el evaluador (el anterior pierde el acceso a la ficha y deja de verla en Evaluaciones). 409 si ya está decidida.
  - **Mi evaluación** (§7) trae además `recurso_resuelto` (`{ id, tipo, resuelto, decision }`, el último): el aviso al evaluado, sin calificaciones, con el enlace al detalle del recurso.

---

## 6. Consolidado (D.4)

Lo consultan el Administrador del establecimiento (solo el suyo) y los roles territoriales (los establecimientos de su alcance); los demás reciben 403 y el contexto llega con `puede_ver_consolidado: "N"`. Solo los ciclos de los establecimientos (el ciclo de rectores no entra: pregunta 58). Sin `CICLO` se cuentan todos los ciclos del alcance. Paginación 0-based con `total_count`.

- `POST /consolidado/avance` — `{ "CICLO": 2026 | null, "BUSCAR": "", "PAGE_INDEX": 0, "PAGE_SIZE": 50 }` (`BUSCAR` = nombre del establecimiento, sin tildes ni mayúsculas). Una fila por ciclo: `establecimiento_id`, `establecimiento`, `ciclo_id`, `ciclo` (año), `en_seguimiento`, `valoradas`, `notificadas`, `en_recurso`, `en_firme`, `excluidas` (cantidades por estado actual; las anuladas no cuentan en ninguno). Nunca nombres (Regla 11).
- `POST /consolidado/resultados` — el mismo cuerpo más `"AGRUPAR_POR": "ESTABLECIMIENTO" | "SEDE" | "TIPO_EVALUADO" | "AREA_GESTION"` (`ED_AGRUPAR_CONSOLIDADO`). Solo En firme (no cuentan En recurso, Anulada ni Excluida), con la calificación y el nivel de la versión vigente de la valoración. Filas: `grupo` (texto ya resuelto: «IE Central», «IE Central · Sede principal», «Docente», «Académica»), `en_firme`, `sobresaliente`, `satisfactorio`, `no_satisfactorio`, `reservadas` y `grupo_minimo`.
  - **El back reserva las celdas** (regla en `lib/consolidado.ts`, compartida con el mock): una celda con menos evaluaciones que el grupo mínimo (`GRUPO_MINIMO_RESULTADOS` de los parámetros, 5 por defecto) se reserva, también el 0; si en el grupo queda una sola reservada, se reserva también la más pequeña de las demás, porque el total («Evaluaciones en firme», siempre visible) la dejaría deducir. Las reservadas llegan en `null` y listadas con su motivo: `"reservadas": [{ "celda": "no_satisfactorio", "motivo": "GRUPO_MINIMO" }, { "celda": "sobresaliente", "motivo": "DEDUCIBLE" }]`. El front escribe «Reservado» con un ⓘ que explica el motivo.
  - Área de gestión evaluada: una evaluación cuenta en cada área que evalúan las competencias de su protocolo, con el nivel de esas competencias (ponderadas por su peso relativo y las valoraciones por los pesos del cronograma). Las que no tienen competencias con área no cuentan (pregunta 59).
  - Sin filas: «No hay resultados en firme para mostrar.»
- Exportar (las dos pestañas): `POST /reportes/ed-consolidado` con los mismos filtros más `VISTA: "AVANCE" | "RESULTADOS"` y las mismas celdas reservadas. La exportación estructurada (D.8) es de la Etapa 3.

---

## 7. Mi evaluación (D.6)

`GET /mi-evaluacion` — la evaluación en curso de la propia persona, o `rows: []` (estado vacío D.6.MIE.6). Misma forma que la ficha (4.2) con `funcion: "EVALUADO"`, más:

```jsonc
{ "autoriza_notificacion_electronica": "S", "autorizada_el": "2026-03-10",
  "notificada_el": null, "recurso_hasta": null,          // D.6.MIE.2: «Puede presentar recurso hasta el 16/12/2026.»
  "resultado": null,                                      // { calificacion_final, nivel, promedio_funcional, promedio_comportamental } desde Notificada (Regla 18)
  "resumen_seguimientos": "Seguimiento I registrado el 12/06/2026", "resumen_compromisos": "1 concertado, 1 por aceptar",
  "pestanas": ["RESUMEN", "COMPROMISOS", "EVIDENCIAS", "SEGUIMIENTOS", "VALORACION", "PLAN", "ANTERIORES"],
  "puede": { "presentar_recurso": "N", "recusar": "S", "solicitar_evaluacion": "N", "descargar_protocolo": "N", … } }
```

- Pestañas del evaluado: Resumen, Compromisos, Evidencias, Seguimientos, Valoración, Plan de desarrollo y Evaluaciones anteriores, siempre (también En seguimiento) y nunca «Notificación y recursos». Usan los mismos endpoints de la ficha con el id de la evaluación propia; el back aplica la función de evaluado. Notificada, se ofrece «Ver protocolo (PDF)».
- `PUT /mi-evaluacion/notificacion-electronica` — `{ "AUTORIZA": "S" | "N" }` (se puede apagar).
- `POST /mi-evaluacion/recursos` — `TIPO`, `MOTIVOS` (hasta 3000) y `SOPORTES`: hasta 5 `pk_tarchivo` de 10 MB (PDF, imágenes y documentos de oficina) subidos antes con `POST /soporte`. La respuesta trae el texto del plazo («Se resolverá en 15 días hábiles desde su presentación.»). La apelación solo procede con la evaluación notificada.
- `POST /mi-evaluacion/recusacion` — `CAUSAL` (hasta 1000) y `SOPORTES`: hasta 3 `pk_tarchivo` de 10 MB (PDF e imágenes) subidos antes con `POST /soporte`. La pantalla la llama «Presentar solicitud sobre el evaluador».
- `POST /mi-evaluacion/solicitar-evaluacion` — cuando venció la etapa de valoración sin hacerse (art. 12). Avisa al evaluador y al superior jerárquico.
- `GET /mi-evaluacion/anteriores` — ciclos En firme propios: `ciclo`, `establecimiento`, `en_firme_desde`, `nivel`, `fk_protocolo_pdf`. Sin puntajes.
- Implementado en el mock (fase 4, `evaluacion-desempeno-mi-evaluacion.ts`):
  - «En curso» = la evaluación propia de un ciclo Abierto (la más reciente), sin las excluidas ni las anuladas; una En firme del ciclo abierto todavía se muestra. Sin ella, `rows: []`, y las escrituras responden 404.
  - Además de lo de arriba, la fila trae `correo`, `en_firme_desde`, `tipos_recurso` (los que proceden ahora: Notificada, dentro de `recurso_hasta`, cada tipo una vez), `recurso_presentado` (`id`, `tipo`, `presentado`, `resolver_hasta` = presentación + 15 días hábiles; aviso «Presentó un recurso de reposición el …»), `solicitud_presentada_el`, `evaluacion_solicitada_el`, `puede.autorizar_notificacion` (En seguimiento o Valorada) y `motivos` (`presentar_recurso`, `recusar`, `solicitar_evaluacion`: el porqué de lo que no puede, para el tooltip).
  - `resultado`: la calificación final y el nivel con lo registrado, y los promedios funcional y comportamental de la valoración final; nulo antes de Notificada (Regla 3).
  - `POST /mi-evaluacion/recursos` deja la evaluación En recurso y responde `{ id, plazo, resolver_hasta }`. Recusar procede En seguimiento, Valorada y Notificada (D.6.MIE.2 la ofrece notificada) sin otra solicitud por decidir, y pone la marca «Con solicitud sobre el evaluador». Solicitar la evaluación procede En seguimiento con la Valoración final vencida, una vez; responde `{ avisados: ["Martha López (evaluador)", "Raúl Méndez (superior jerárquico)"] }`.
  - Los recursos y las solicitudes quedan en la evaluación (`recursos`, `solicitudes`, `solicitudEvaluacion` de `EvaluacionMock`, en `mocks/db/evaluacion-desempeno/recursos.ts`) para Recursos y solicitudes (D.3, fase 5).
  - Las observaciones del evaluado en un seguimiento (D.6.MIE.12) usan `PUT /seguimientos/:id/observaciones-evaluado` (§4.5): una vez, en un seguimiento registrado, hasta el cierre de su etapa.

---

## 8. Avisos (campana) y correos

El back los genera; el front solo los muestra en la campana. Ninguno lleva calificaciones. Entre otros: participante excluido o reincorporado, compromiso propuesto o devuelto, evidencia aportada por otra persona, preliminar enviada, notificación (con enlace en la electrónica), recurso resuelto, solicitud decidida, solicitar la evaluación, fecha límite de una acción del plan, cronograma con versión nueva.

---

## 9. Encuesta del portal (D.7.ENC.4, etapa 2 de la Sección 2.1)

Pantalla `/app/portal/encuestas/:id`, oculta: la abre el ítem de menú `PORTAL_ENCUESTAS` (`/app/portal/encuestas`, `visible: false`), que el back concede a acudientes y estudiantes cuando el ciclo habilita la etapa 2. Sin él, el guard la bloquea. El acudiente responde por el estudiante elegido en la cabecera (2026-12-15).

- `GET /eval-col/portal/encuestas/:ID?MATRICULA=` → `{ rows: [{ pk_encuesta, titulo, cierra: "yyyy-MM-dd", abierta, ya_respondio, afirmaciones: [{ id, texto }] }] }`. 404 si la encuesta no es para esa matrícula o la matrícula no es del usuario.
- `POST /eval-col/portal/encuestas/:ID/respuestas` con `{ MATRICULA, RESPUESTAS: [{ AFIRMACION, FK_TLV_RESPUESTA }], COMENTARIOS: string | null }`. Errores: 409 «Ya respondió esta encuesta.» y «La encuesta ya cerró.»; 400 si falta una afirmación o los comentarios pasan de 500.
- Anónima: el back guarda las respuestas **sin** el usuario ni la matrícula y, aparte, solo que esa matrícula ya respondió (para `ya_respondio` y el 409). No se edita.
- Lista nueva `RESPUESTA_ENCUESTA` (Siempre, Casi siempre, A veces, Nunca), por `GET /eval-col/select/RESPUESTA_ENCUESTA`.

## Preguntas abiertas para el back

1. **Paso a En firme:** la guía no dice cuándo pasa una evaluación a En firme. ¿Al vencer el plazo para interponer recursos sin recurso, y al resolverse el último recurso?
2. **Anulada:** no hay un estado «Anulada» con nombre. ¿Se agrega a la lista, o la anulada sale de los listados y solo queda para auditoría?
3. **Ciclo Programado:** el modal de apertura muestra «Programado» pero los listados muestran «Abierto». ¿Cuándo pasa de uno a otro?
4. **Quién excluye participantes y quién cierra el ciclo:** ¿el Administrador del establecimiento, como en la reincorporación?
5. **Días hábiles:** el prototipo se contradice. La misma fijación del edicto (02/12/2026, 10 días hábiles) da desfijación el 17/12 en la ficha y el 16/12 en el PDF del edicto; el plazo de recurso desde el 02/12 vence el 16/12. ¿Cuenta el día de la notificación y qué calendario de festivos se usa?
6. ~~Redondeo~~: resuelto por las pantallas. La calificación de cada valoración lleva decimales y solo la final se redondea (D.2.DOC.1, D.3.REC.5). Falta confirmar con cuántos decimales se muestra en la ficha (el PDF usa dos y el recurso uno).
7. ~~Rangos del nivel de desempeño~~: resuelto por D.2.DOC.1 (90 a 100, 60 a 89, 1 a 59).
8. **Listas incompletas:** Condición de vinculación, Motivo de exclusión del ciclo, Tipo de evidencia, Área de gestión y Calendario (las pantallas solo muestran los valores de ejemplo).
9. **Longitudes y rangos que faltan:** mínimos de los motivos y motivaciones con contador (anular, reasignar, recurso, solicitud), rango del peso relativo de las competencias (los ejemplos usan 1 y 2) y de los parámetros en días.
10. **Aportar evidencia con la evaluación Notificada:** Mi evaluación (D.6.MIE.2) lo ofrece, pero la regla dice que solo En seguimiento.
11. **Código D.2.FIC.5a repetido** en el prototipo: la segunda pantalla («tras usar la preliminar como base») necesita otro código.
12. **Etapa de compromisos:** ¿es la de Planeación del cronograma?
13. **Ciclo de rectores:** ¿la reposición la resuelve el Evaluador de rectores?
14. **Cuándo aparecen Notificación y Plan en la ficha:** D.2.FIC.1 a 6a no los muestran con la evaluación En seguimiento, pero D.2.FIC.20a a 20c, 5a y 5b sí. El contrato asume que aparecen después de la valoración final.
15. **Versión 0 de un protocolo:** el protocolo inactivo de ejemplo tiene versión 0. ¿Se admite?
16. **Nombre de la valoración intermedia en el avance del ciclo:** D.1.CIC.5 dice «Valoración intermedia» y el cronograma la llama «Valoración I». ¿Cuál se muestra?
17. **Protocolo de ejemplo incompleto:** las cuatro competencias de D.5.PRO.2 no cumplen la regla de la Sección 8.1 para el Docente orientador ni para el Rector. ¿La regla aplica a todos los tipos de evaluado o solo a los que el protocolo cubre? El mock agrega «Gestión directiva» y «Trabajo en equipo» para que sea válido.
18. **Datos de ejemplo del prototipo que no cuadran** (para los mocks se usa el cálculo correcto): Mi evaluación muestra calificación final 82 cuando la ficha y el PDF dan 80; en D.1.PAR.2a el menú «Reincorporar al ciclo» aparece en la fila de una persona En seguimiento, no en la excluida.
19. **Fecha de apertura del cronograma:** «Abrir ciclo» solo procede «desde la Fecha de apertura del cronograma», pero el cronograma de la Configuración (D.5.CRO) no tiene ese campo. El mock usa el inicio de su primera etapa. ¿Es un campo nuevo del cronograma, la fecha de publicación o el inicio de la Planeación?
20. **Cifras de los ciclos que no cuadran entre pantallas:** D.1.CIC.1 da para 2026 «38 · 24 · 18 · 11 · 2», D.1.CIC.5 cuenta 6 + 6 + 7 + 1 + 11 + 2 = 33 por estado y D.1.CIC.4 dice 9 sin terminar (6 + 2 + 1). Para 2024, «35 participantes, 35 valoradas, 1 excluida» no es posible si la excluida es participante. El mock cuenta todo desde las evaluaciones (participantes incluye a las excluidas; «valoradas» y «notificadas» son acumuladas) y conserva las cifras de D.1.CIC.1 de 2026; 2024 queda en 35 · 34 · 34 · 34 · 1. ¿Así se cuentan?
21. **Estado de las etapas en el avance:** con hoy 04/12/2026, D.1.CIC.5 muestra la Valoración final (10/11–30/11) «En curso» y Notificación y recursos (25/11–18/12) «Programada». El mock las calcula por fecha: Terminada y En curso. ¿El estado de la etapa depende de algo más que las fechas?
22. **Quién puede ser apoyo del evaluador:** D.1.PAR.5 ofrece a Carmen Medina y Andrés Lozano (coordinadores). El mock ofrece coordinadores y docentes orientadores del establecimiento. ¿Cualquier funcionario del establecimiento?
23. **Excluir después de la valoración:** el mock solo excluye evaluaciones En seguimiento. ¿Se puede excluir una Valorada o Notificada?
24. **Motivo de exclusión de Pedro Gómez:** D.1.PAR.4 lo excluye con «No cumple tres meses de servicio», pero tiene 5,0 meses; lo que lo deja sin elegibilidad es el período de prueba. El mock agrega el valor «En período de prueba» a `ED_MOTIVO_EXCLUSION` (lista incompleta).
25. **Cabecera del ciclo de rectores sin ciclo:** D.1.REC.5 muestra el estado «Programado» junto a «No hay un ciclo de rectores abierto.». Sin ciclo no hay estado: el front muestra solo el estado vacío.
26. **Competencias de la ficha de Juan Ramírez:** D.2.FIC.2 y 3 usan «Trabajo en equipo» y «Comunicación» con un docente, pero el protocolo de D.5.PRO.2 no las tiene para docentes, y la valoración de D.2.FIC.5 solo lista Gestión académica, Gestión administrativa y Liderazgo. El mock amplía «Trabajo en equipo» a docentes y agrega «Comunicación» (comportamental, docentes y coordinadores). ¿Cuáles son las competencias del protocolo para docentes?
27. **Quién puede ser evaluador sustituto (D.2.FIC.9):** la pantalla ofrece a Carmen Medina, coordinadora. ¿Directivos del establecimiento, otro rector o un usuario territorial?
28. **Corrección de un seguimiento:** «una corrección es un seguimiento nuevo» (Regla 16), pero los seguimientos son ítems del cronograma, uno por etapa. ¿La corrección es otro registro en la misma etapa? El mock no la permite (409).
29. **Lo que ve el superior jerárquico en Evaluaciones:** el mock le muestra las de su designación desde Notificada (apelación y anulación después de notificar). ¿Las ve antes?
30. **Recordar compromisos:** ¿a quién se avisa (evaluados con compromisos En concertación, sin compromisos, o ambos) y desde qué listado (las filas elegidas o todas las filtradas)?
31. **Etapa actual de una evaluación atrasada:** con hoy 04/12/2026, D.2.LIS.1 deja a Juan Ramírez en «Seguimiento II · 30/09/2026». El mock toma el primer seguimiento iniciado sin registrar; la valoración intermedia aún no cuenta (no hay valoraciones en los datos de la parte 3a). ¿Es la regla?
32. **Peso relativo en la valoración de Juan Ramírez:** D.5.PRO.2 da a Gestión académica peso 2 y a Gestión administrativa 1, pero D.2.DOC.1 los muestra con peso relativo 1 y D.2.FIC.5 promedia 88 y 82 como 85 (promedio simple). El mock pondera con el protocolo y usa 88 y 79 para que el promedio funcional siga en 85,00. ¿El promedio de cada tipo se pondera con el peso de la competencia?
33. **Decimales de la calificación de cada valoración en la ficha:** D.2.FIC.5 la muestra entera («82») y D.2.DOC.1 con dos decimales («82,00»). El front la muestra con dos decimales, como el contrato la guarda (ver pregunta 6).
34. **Competencias que la valoración debe cubrir:** la valoración de Juan Ramírez en D.2.FIC.5 solo lista Gestión académica, Gestión administrativa y Liderazgo, pero el protocolo del mock para docentes también tiene Trabajo en equipo y Comunicación (pregunta 26). El front y el mock piden puntaje y sustento de todas las competencias del protocolo congelado que aplican al tipo de evaluado.
35. **Texto de la confirmación de envío de la preliminar (D.2.FIC.20d):** dice «Martha López, la evaluadora, la verá… mientras ella no registre…». El front no conoce el género de quien evalúa y escribe «Martha López, quien evalúa, la verá como insumo para su valoración. Puede corregirla mientras no se registre la valoración final.». ¿El back manda el texto o el género?
36. **A qué valoración se aplica la preliminar:** el mock la copia al primer borrador cuya etapa ya empezó con las anteriores registradas (la final de Juan Ramírez). ¿La preliminar es solo para la valoración final, o una por cada valoración del ciclo?
37. **Solicitud sobre el evaluador y valoraciones intermedias:** el mock bloquea registrar cualquier valoración (no solo la final) mientras haya una solicitud sin decidir. ¿Es así?
38. **«Asistió» = No:** la guía solo nombra «Sí» (ND para «No»). El front ofrece Sí y No; «No» deja la evaluación Valorada para notificar por edicto, como dice el texto del edicto («no fue posible notificar personalmente»).
39. **Electrónica sin apertura:** si el evaluado no abre el enlace en los 5 días hábiles, ¿qué pasa? El mock la deja Valorada y permite registrar otra notificación (personal o por edicto).
40. **«Protocolo (PDF)» en la notificación electrónica:** D.2.FIC.7 (personal) lo ofrece y D.2.FIC.7b (electrónica) no. El front sigue las pantallas. ¿El correo lleva el protocolo, o se descarga desde Mi evaluación?
41. **Cuándo se proponen acciones del plan y desde cuándo hay avances:** la pestaña aparece desde Valorada (pregunta 14) y la fecha límite va «después de la notificación». El mock deja proponer desde Valorada (fecha límite después de hoy mientras no esté notificada) y registrar avances desde Notificada.
42. **Plazo de recursos con el festivo del 8 de diciembre:** el mock cuenta días hábiles sin festivos (02/12/2026 + 10 = 17/12/2026), igual que la desfijación de D.2.FIC.16a; D.6.MIE.2 dice «hasta el 16/12/2026» (pregunta 5).
43. **Observaciones del evaluado fuera de plazo en los datos:** D.6.MIE.12 ofrece «Registrar observaciones» en el Seguimiento I «Disponible hasta 30/06/2026» con la evaluación todavía en Seguimiento II; con hoy 04/12/2026 la etapa ya cerró y el mock no lo deja. ¿El plazo del evaluado es el cierre de la etapa del seguimiento o el de la etapa siguiente (o un número de días hábiles desde que se registra)?
44. **Autoría del compromiso En concertación de Juan Ramírez:** D.2.FIC.2 dice que lo propuso él y D.6.MIE.7 que lo propuso Martha López (por eso D.6.MIE.7a le deja aceptarlo). El mock sigue D.2.FIC.2; el evaluado acepta o devuelve los que propone el evaluador.
45. **Qué recursos proceden y cuándo:** el mock ofrece reposición y apelación solo con la evaluación Notificada y dentro del plazo, cada tipo una vez. ¿La apelación se puede presentar después de resolverse la reposición (con la evaluación de vuelta en Notificada) o en subsidio, junto con ella? ¿Recusar procede después de notificar, como lo dibuja D.6.MIE.2?
46. **«Plazo vencido» de la apelación de Rosa Beltrán (D.3.REC.1):** presentada el 20/11/2026, con 15 días hábiles vence el 14/12/2026; el 04/12 no estaría vencida. ¿El plazo de la apelación es otro?
47. **Mínimo de los motivos del recurso y de la causal de la recusación:** las pantallas solo dan el máximo (3000 y 1000); el front y el mock piden al menos un carácter (pregunta 9).
48. **Sustento del ajuste (D.3.REC.4):** la pantalla no da sus límites. El front y el mock usan los del sustento de la valoración (20 a 1000) y lo piden solo en las competencias cuyo puntaje cambia. ¿Es así, o se pide en todas las de la valoración ajustada?
49. **Competencias de Luisa Duarte en D.3.REC.4:** la valoración ajustada dibuja cuatro competencias (sin Comunicación), con las que Trabajo en equipo 55 → 85 da 69,9 → 74,4 y 73 → 76. Con las cinco del protocolo de docentes del mock (pregunta 26), el mismo ajuste da 72,9 y 75; para llegar a 74,4 y 76 hay que ajustar también Comunicación (65 → 80). Es la misma duda de la pregunta 26.
50. **Quién ve el detalle de un recurso:** «Quien resolvió y el evaluado» (D.3.REC.5). El mock deja abrir el detalle (sin versiones ni calificaciones) también al superior, al evaluador que no lo resolvió y al Administrador territorial, que ven el recurso en el listado. ¿Lo abren, o solo ven la fila?
51. **Fecha y hora de la resolución en D.3.REC.5:** el ejemplo dice 12/12/2026, 15:10, después de «hoy» (04/12/2026). El mock guarda la fecha y hora en que se resuelve.
52. **Impedimento de Hugo Prieto (D.3.SOL.1):** lo presentó Jorge Salazar el 28/10/2026 y se decidió (el mock lo deja aceptado, con Pilar Quintero de sustituta, que es la evaluadora de D.1.REC.1). Pero Hugo Prieto está excluido del ciclo desde el 02/03/2026 (D.1.REC.1) y el ciclo de rectores no tiene superior jerárquico designado (D.1.REC.7): ¿quién decide las solicitudes del ciclo de rectores?
53. **Solicitudes sobre la misma evaluación:** D.3.SOL.3 presenta un impedimento de Martha López sobre Sandra Pineda, que ya tiene una recusación contra ella sin decidir. El mock lo permite (una solicitud de cada tipo a la vez); la marca se quita cuando no queda ninguna presentada. Si se acepta una, ¿la otra queda sin objeto o también se decide?
54. **Filtro Estado por defecto en Recursos (D.3.REC.1):** el prototipo abre la lista con «Estado: Presentado» aplicado. El front la abre sin filtro (con todos los estados), como Solicitudes («Estado: Todos», D.3.SOL.1); el filtro se aplica desde el embudo.
55. **Paso a En firme después de un recurso:** al resolver, la evaluación vuelve a Notificada (contrato §5, D.3.REC.2). Ningún flujo del front ni del mock la pasa a En firme (pregunta 1): las evaluaciones En firme del mock son datos.
56. **Celdas con 0 en los resultados agregados:** el prototipo (D.4.CON.2) muestra «0» y celdas de 1 a 4 sin reservar (IE Central 3 · 7 · 1) y solo reserva dos de IE Norte (4 en firme). La guía dice que se reserva toda celda con menos evaluaciones que el grupo mínimo. El mock sigue la guía y reserva también el 0 («0 No satisfactorio» dice algo de cada persona del grupo). ¿Se reserva el 0? ¿Y si el total del grupo es menor que el grupo mínimo, se reserva también «Evaluaciones en firme»?
57. **Filtro Ciclo del Consolidado:** el prototipo abre con «Ciclo: 2026» aplicado y pagina «15 establecimientos» (los 15 ciclos de los 5 establecimientos). El front abre sin filtro (todos los ciclos, como en Recursos, pregunta 54); en Resultados agregados, sin Ciclo suma los En firme de todos los ciclos. ¿Se abre con el ciclo más reciente aplicado?
58. **Ciclo de rectores en el Consolidado:** el mock solo cuenta los ciclos de los establecimientos. ¿Las evaluaciones de los rectores entran en el consolidado territorial (en su establecimiento o como una fila «Ciclo de rectores»)?
59. **Agrupar por Sede y por Área de gestión evaluada:** las evaluaciones no tienen sede (el mock la toma de la ficha del funcionario) y el área de gestión es de las competencias, no de la evaluación. El mock cuenta cada evaluación en cada área de sus competencias con el nivel de esas competencias. ¿Es así, o el área es un dato del protocolo o del cargo?
