# Inicio — contrato propuesto para el back

Propuesta del front para la vista **Inicio** (módulo H, 150 pantallas). El front se construye contra mocks de MSW (`src/mocks/db/inicio`, `src/mocks/handlers/inicio.ts`), que ya cumplen este contrato. El back puede cambiar nombres y formas: si lo hace, se ajusta el archivo de query del front (`src/features/inicio/api/query`) y su mock.

Fuentes:
- Administración del Sistema, Sección 4.5 «Vista Inicio» y Reglas 40 a 52.
- Guía de Diseño UX, Sección 23 «Pantallas del Inicio» y Sección 24 (desgloses `H.1.IND.*` y configuración `H.1.IND.CNF.*` / `H.1.CMP.*`).
- Secciones «Tarjetas del Inicio» de cada informe: Cobertura 5.7, Establecimiento 6.7, Comunicaciones 7.2, Gestión Académica 9.1, Gestión Estudiantil 11.1 y Evaluación del Desempeño 13.1.

## Idea general

El Inicio **no calcula nada propio**: cada tarjeta resume una vista que ya existe y lleva a ella con el filtro aplicado (Regla 40). El catálogo de tarjetas de cada rol lo compone el Superadministrador en *Tarjetas del Inicio* (S.14, Regla 52). Por eso el front no programa 150 pantallas: dibuja **tarjetas genéricas** a partir de lo que manda el back.

- Cada tarjeta trae su **patrón** (cómo se dibuja) y sus **datos**.
- Hay seis patrones (Guía, Sección 23):

  | Patrón | Contenido |
  |---|---|
  | 0 | Cifra con mensaje |
  | 1 | Cifra con línea de cantidad, con anillo opcional |
  | 2 | Cifra con tendencia y Ampliar |
  | 3 | Cifra con barras y Ampliar |
  | 4 | Cifra con lista y Ampliar |
  | 5 | Cifra con mapa de calor y Ampliar |

- Los permisos los resuelve el back. Una tarjeta sale solo si el rol tiene Acceso a su vista de origen y el indicador no está apagado. Con lo sensible de la Regla 1, la tarjeta no sale o trae solo conteos.
- El alcance (sedes, jornadas, grupos, establecimientos a cargo) también lo resuelve el back, con la sesión y el perfil elegido.
- Las cifras se calculan al abrir y con **Actualizar**. No hay sondeo (Regla 42).

Convenciones (CLAUDE.md §7):
- Prefijo `/eval-col/inicio`.
- Respuestas en `{ rows: [...] }` con campos en snake_case.
- Cuerpos en UPPER_SNAKE.
- Los valores de lista salen de `GET /eval-col/select/:CATEGORIA`.

## Listas de valores nuevas (TLISTA_VALOR)

| Categoría | Valores (`VALOR` → nombre) | Uso |
|---|---|---|
| `PERIODO_INICIO` | `VIGENTE` Vigente · `ACUMULADO` Acumulado · `PE1` Primer período · `PE2` Segundo período · `PE3` Tercer período · `PE4` Cuarto período | Selector *Período del Inicio* (Regla 45) |
| `ORDEN_AMPLIAR` | `VALOR` Valor · `NOMBRE` Nombre · `URGENCIA` Urgencia | *Ordenar por* del panel Ampliar |
| `AGRUPACION_DESGLOSE` | `ESTABLECIMIENTO` · `OFERENTE` · `SEDE_JORNADA` · `JORNADA` · `NIVEL_ENSENANZA` · `GRADO` · `GRUPO` · `PROFESIONAL` Profesional de orientación · `TIPO_EVALUADO` Tipo de evaluado (Docente o Coordinador) | *Agrupar por* del desglose |
| `MOSTRAR_DESGLOSE` | `RESULTADO` Resultado · `EXCLUIDOS` Excluidos y sus motivos | *Mostrar* del desglose con excluidos |
| `COMPARAR_CON` | `PE_ANTERIOR` Período de Evaluación anterior · `PA_ANTERIOR` Período Académico anterior · `MES_ANTERIOR` Mes anterior · `ANIO_ANTERIOR` Año anterior | Modal *Configurar la comparación* |

Mock: `src/mocks/db/inicio/listas.ts`, servidas por el handler de `select` existente.

---

## 1. Contexto del Inicio (cabecera)

`GET /eval-col/inicio/contexto`

Saludo, rol y filtros que la persona puede usar. Cada filtro trae solo las opciones de su alcance; si no aplica al rol, va en `null` y el front no lo dibuja (tabla *Filtros de la cabecera*, Sección 4.5).

```jsonc
{ "rows": [{
  "nombre": "Camila",
  "rol": "Administrador del establecimiento",
  "designaciones": ["rector evaluador"],          // funciones de Evaluación del Desempeño y Responsable de grupo «7°A»
  "ambito": "IE Central",                          // «Secretaría de Educación», «Toda la instalación», «Sede Principal · Mañana»
  "entorno_prueba": false,                         // H.1.ADM.1k
  "filtros": {
    "establecimiento": null,                       // [{ id, nombre }] solo con más de uno; valor inicial «Todos» / «Todos a cargo»
    "sede": [{ "id": 1, "nombre": "Sede Principal" }],
    "jornada": [{ "id": 1, "nombre": "Mañana" }],
    "nivel_educativo": [{ "id": 3, "nombre": "Básica secundaria" }],
    "grado_grupo": null,                           // [{ id, nombre }]
    "periodo": true                                 // siempre; opciones de PERIODO_INICIO
  },
  "puede_personalizar": true,
  "configuracion_inicio": null                     // ATE/STE: { indicadores_apagados: "EDITAR" | "CONSULTAR", corte: "EDITAR" | "CONSULTAR" }
}] }
```

## 2. Tarjetas del Inicio

`POST /eval-col/inicio/tarjetas`

```jsonc
// cuerpo: los filtros de la cabecera (null = Todos/Todas)
{ "ESTABLECIMIENTO": null, "SEDE": null, "JORNADA": null, "NIVEL_EDUCATIVO": null, "GRADO_GRUPO": null, "PERIODO": "VIGENTE" }
```

```jsonc
{ "rows": [{
  "calculado_en": "2026-12-04T08:15:00-05:00",    // tooltip de Actualizar
  "sin_resultados_filtros": false,                // H.1.ADM.1h: «No hay datos para los filtros aplicados.»
  "atencion": [ /* Tarjeta, en el orden de la persona; vacío = «Todo al día» (H.1.ADM.1g) */ ],
  "indicadores": [ /* Tarjeta, solo las visibles, en el orden de la persona */ ],
  "accesos_directos": null,                       // H.1.GES.1b: [{ vista, ruta, permiso: "Acceso" }] para un rol sin tarjetas
  "hay_tarjetas_nuevas": true                     // punto del botón Personalizar (Regla 50)
}] }
```

**Carga por tarjeta (2026-12-14).** La página ya no usa `POST /inicio/tarjetas`: con toda la entidad territorial la
consulta pasaba del límite del query-service (`QUERY_TIMEOUT`). Pide `POST /eval-col/inicio/tarjetas/lista` (mismo
cuerpo y forma, pero `atencion` e `indicadores` son `[{ codigo, titulo }]` sin calcular) y luego, de a 4 a la vez,
`POST /eval-col/inicio/tarjetas/:CODIGO/calculo` (mismo cuerpo) → `{ "rows": [{ "tarjeta": Tarjeta }] }`. Las de
Requiere su atención que llegan con `estado: "SIN_CASOS"` no se muestran; si no queda ninguna, «Todo al día».

### Tarjeta

```jsonc
{
  "codigo": "GE_RIESGO_EXTRAEDAD",                // estable: lo usan Personalizar, Ampliar, desglose y configuración
  "calculo": null,                                // solo en una tarjeta propia de la Bitácora: el código de la base con que el front la completa
  "titulo": "Riesgo de extraedad intervenido antes de materializarse",
  "patron": "CIFRA_LINEA",                         // CIFRA | CIFRA_LINEA | CIFRA_TENDENCIA | CIFRA_BARRAS | CIFRA_LISTA | CIFRA_MAPA_CALOR
  "ficha": { "que_mide": "…", "como_se_lee": "…", "como_se_calcula": "…" },   // ⓘ; null en las de pendientes
  "ver": { "ruta": "/app/inicio/desglose/GE_RIESGO_EXTRAEDAD", "destino": "Desglose del indicador", "filtros": { } }, // null si no lleva (Horas efectivas)
  "ampliar": false,
  "engranaje": null,                              // { tipo: "INDICADOR" | "COMPARACION", modo: "EDITAR" | "CONSULTAR" }
  "linea_grupo": null,                            // «Grupo 7°A» (Responsable de grupo)
  "estado": "CON_DATOS",                          // CON_DATOS | SIN_DATOS_PERIODO | SIN_CASOS | FALTA_INSUMO
  "estado_mensaje": null,                         // «Falta cargar la matrícula contratada del SIMAT» (H.1.ATE.1f)
  "estado_accion": null,                          // { texto: "Cargar matrícula del SIMAT", ruta } solo para quien puede
  "aviso_periodo": null,                          // «1 período académico no tiene un Segundo período y no se incluye.» (⚠, H.1.ADM.1j)
  "aviso_escalas": false,                         // «Escalas distintas: agrupado por tipo» (H.1.ADM.1c)
  "marca": null,                                  // «Plazo distinto del de la entidad territorial»
  "cifras": [{                                    // una; dos en «Establecimientos y funcionarios activos»
    "valor": 88.6, "unidad": "PORCENTAJE",        // PORCENTAJE | CANTIDAD | RANGO | DIAS | PROMEDIO (nota en la escala, «3,8»)
    "texto": null,                                // para RANGO: «5 a 29»
    "estilo": "GRANDE",                           // GRANDE | ANILLO
    "mensaje": "intervenidos con plan 62 de 70 estudiantes con riesgo exigible",
    "variacion": null                              // solo con dos cifras: la de la segunda (la de la primera es la de la tarjeta)
  }],
  "variacion": null,                              // { valor: -12, porcentaje: null, mostrar_como: "CANTIDAD", lectura: "MAYOR_PEOR", base: "PA_ANTERIOR", texto: "12 menos que en el período académico anterior" }
  "nivel": {                                      // null sin umbrales (Regla 47)
    "rotulo": "Nivel de intervención", "valor": "MEDIO",   // BAJO | MEDIO | ALTO
    "lectura": "MAYOR_MEJOR",                     // MAYOR_MEJOR | MAYOR_PEOR | SIN_JUICIO
    "texto_lectura": "Alto = mejor intervención oportuna",
    "umbral_medio": 70, "umbral_alto": 90
  },
  "grafica": null,                                // ver abajo
  "lista": null                                   // ver abajo
}
```

### Gráfica

```jsonc
{
  "tipo": "BARRAS",                               // BARRAS | BARRAS_APILADAS | LINEA | AREA | MAPA_CALOR
  "titulo": "Estudiantes sin profesional a cargo",// opcional, sobre las barras
  "series": [{ "id": "matriculados", "nombre": "Matriculados", "tono": 1, "tipo": null }],  // tono: posición; el color lo pone el front (Sección 17). tipo: "APROBATORIA" | "NO_APROBATORIA" en series de valoraciones (Regla 46: fríos y cálidos)
  "categorias": ["Transición", "1°"],             // filas (barras) o puntos (línea) o filas del mapa
  "columnas": null,                               // solo MAPA_CALOR: ["Preesc.", "Primaria", "Básica", "Media"]
  "valores": [[130, 13], [127, 13]],              // [categoria][serie]; en MAPA_CALOR [fila][columna]
  "escala_mapa": null                             // MAPA_CALOR: "RANGO" | "ASISTENCIA" (cinco tonos fijos, Sección 23) | "DESFAVORABLE" (más es peor: ausentismo, escala naranja)
  "valoraciones": null,                           // opcional: [{ nombre: "Alto", tipo: "APROBATORIA" | "NO_APROBATORIA" } | null] por categoría; los valores son promedios en la escala («4,1 · Alto»)
  "niveles": null                                 // opcional: nivel de cada categoría ("BAJO" | "MEDIO" | "ALTO" | null), alineado con categorias; solo si la barra es el mismo porcentaje que mide el nivel de la tarjeta (p. ej. eficiencia por sede) y hay umbrales. Cada barra toma el color de su nivel según la lectura de la tarjeta
}
```

### Lista (patrón 4 y pendientes)

```jsonc
{ "total": 6, "items": [{ "texto": "Ana Ruiz Gómez · 6°A", "detalle": "Hace 1 día", "fecha": "2026-12-03", "ruta": null }] }
```
Trae a lo sumo 5 ítems; si `total > 5`, el front muestra «Mostrando 5 de M» y Ampliar.

## 3. Panel Ampliar

`POST /eval-col/inicio/tarjetas/:CODIGO/ampliar`. Cuerpo: los filtros de la cabecera más `ORDEN` (`VALOR` | `NOMBRE` | `URGENCIA`) y `DESC`.

```jsonc
{ "rows": [{
  "tarjeta": { /* la misma Tarjeta, con la gráfica completa */ },
  "tabla": {
    "columnas": [{ "id": "sede", "rotulo": "Sede", "tipo": "TEXTO" }, { "id": "matriculados", "rotulo": "Matriculados", "tipo": "CANTIDAD", "serie": "matriculados" }, { "id": "pct", "rotulo": "%", "tipo": "PORCENTAJE" }],
    "filas": [{ "sede": "Sede Principal", "matriculados": 1050, "pct": 36.6 }],
    "total": { "sede": "Total", "matriculados": 2870, "pct": 100 }    // null si no se puede sumar
  }
}] }
```

## 4. Personalizar (Reglas 49 y 50)

Preferencia por persona y por rol, guardada en la base de datos y no en la Bitácora.

`GET /eval-col/inicio/personalizacion`

```jsonc
{ "rows": [
  { "codigo": "CO_INSCRIPCIONES_PENDIENTES", "titulo": "Inscripciones Pendientes por admitir", "zona": "ATENCION", "fija": true, "visible": true, "posicion": 1, "nueva": false },
  { "codigo": "GE_MAPEO_BAP", "titulo": "Mapeo de población con BAP", "zona": "INDICADORES", "fija": false, "visible": false, "posicion": 14, "nueva": false },
  { "codigo": "GE_CONVIVENCIA", "titulo": "Convivencia por tipo de situación", "zona": "INDICADORES", "fija": false, "visible": false, "posicion": null, "nueva": true }
] }
```

`PUT /eval-col/inicio/personalizacion`. Cuerpo: `{ "TARJETAS": [{ "CODIGO", "VISIBLE": "S" | "N", "POSICION" }], "DESCARTADAS": ["CODIGO"] }`.
- Las fijas solo cambian de posición.
- Al quitar una tarjeta, el back recuerda su posición para devolverla ahí al agregarla de nuevo.

`POST /eval-col/inicio/personalizacion/restablecer` → **Restablecer**: vuelve el catálogo del rol a su orden de origen, con todo visible.

## 5. Configurar indicador y comparación

`GET /eval-col/inicio/indicadores/:CODIGO/configuracion`

```jsonc
{ "rows": [{
  "titulo": "Alertas de extraedad valoradas con plan de acción",
  "modo": "EDITAR",                              // EDITAR | CONSULTAR (Ver configuración)
  "texto_lectura": "Alto = mejor valoración oportuna",
  "plazo": { "rotulo": "Plazo para valorar la alerta (días hábiles)", "valor": 10, "min": 1, "max": 180, "editable": true, "nota": null }, // null si no tiene plazo; nota «Lo fija la entidad territorial»
  "umbrales": true,                               // false: el indicador no tiene nivel
  "umbral_medio": 70, "umbral_alto": 90           // null = sin umbrales
}] }
```

`PUT /eval-col/inicio/indicadores/:CODIGO/configuracion`. Cuerpo: `{ "PLAZO": 10, "UMBRAL_MEDIO": 70, "UMBRAL_ALTO": 90 }`.
- El back valida que el Medio sea menor que el Alto, y que los dos umbrales vayan juntos o ninguno.
- Registra el cambio en la Bitácora. El nuevo valor rige para lo que se calcule desde ese momento.

`GET` y `PUT /eval-col/inicio/tarjetas/:CODIGO/comparacion` → `{ "comparar_con": "PA_ANTERIOR", "modo": "EDITAR" | "CONSULTAR" }`, con cuerpo `{ "COMPARAR_CON": "MES_ANTERIOR" }` (H.1.CMP.1 a H.1.CMP.3).

## 6. Configuración del Inicio (columna derecha, ATE y STE)

- `GET` y `PUT /eval-col/inicio/indicadores-apagados` → `{ "horas_efectivas": "N" }`, con cuerpo `{ "HORAS_EFECTIVAS": "S" | "N" }` (Regla 43).
- `GET` y `PUT /eval-col/inicio/corte` → `{ "meses_entre_cortes": 1, "dia_corte": 1 }`. Los meses van de 1 a 12 y el día de 1 a 28.

Los dos cambios quedan en la Bitácora.

### Ampliar con columnas de texto propias (H.1.SUP.1b y H.1.ATE.1n)

La tabla de Ampliar puede traer columnas `TEXTO` además de la primera: van a la izquierda y respetan los saltos de línea (`\n`). *Información pendiente de los establecimientos* manda «Establecimiento · Pendientes · Qué falta» con una causa por línea; *Avance de la evaluación de desempeño* (territorial) manda «Reservado» como texto en *Avance* y *Evaluaciones en firme* de los establecimientos con menos de 5 evaluaciones, que van siempre al final.

## 7. Desglose de un indicador (H.1.IND.*)

`GET /eval-col/inicio/indicadores/:CODIGO/desglose/opciones`

Devuelve el título, el corte, los filtros (selección múltiple, solo los del alcance), las opciones de *Agrupar por* con su valor inicial y si el indicador tiene *Mostrar*.

```jsonc
{ "rows": [{
  "titulo": "Riesgo de extraedad intervenido antes de materializarse",
  "corte": "2027-04-30",
  "nivel": "TERRITORIAL",                          // TERRITORIAL | ESTABLECIMIENTO
  "descripcion": null,                             // opcional: línea bajo el título («14 estudiantes · hoy» en IND.4)
  "filtros": [{ "id": "ESTABLECIMIENTO", "rotulo": "Establecimiento", "opciones": [{ "id": 1, "nombre": "IE Central" }] }],
  "agrupar_por": ["ESTABLECIMIENTO", "JORNADA", "NIVEL_ENSENANZA", "GRADO", "GRUPO"],  // [] en IND.12 y 20
  "agrupar_inicial": "ESTABLECIMIENTO",
  "mostrar": false                                 // true en Cupo contratado, Alternativas educativas, PIAR elaborados y Apoyos y ajustes
}] }
```

`POST /eval-col/inicio/indicadores/:CODIGO/desglose`. Cuerpo: `{ "FILTROS": { "ESTABLECIMIENTO": [1, 2] }, "AGRUPAR_POR": "ESTABLECIMIENTO", "MOSTRAR": "RESULTADO", "PAGE_INDEX": 0, "PAGE_SIZE": 50 }`.

```jsonc
{ "rows": [{
  "columnas": [{ "id": "grupo", "rotulo": "Establecimiento", "ayuda": null, "tipo": "TEXTO" }, { "id": "total", "rotulo": "Total", "tipo": "CANTIDAD" }, { "id": "resultado", "rotulo": "Resultado", "ayuda": "Intervenidos entre las exigibles", "tipo": "PORCENTAJE" }, { "id": "faltan", "rotulo": "Faltan", "tipo": "CANTIDAD", "enlace": "ESTUDIANTES" }],
  "filas": [{ "clave": 1, "grupo": "IE Central", "total": 60, "resultado": 79.9, "faltan": 3 }],
  "total": { "grupo": "Total", "total": 185, "resultado": 79.9 },
  "total_count": 15
}] }
```

- **Exportar** va por el `reporting-service`, como los demás exports: `POST /reportes/inicio-desglose`, con `filters: { CODIGO, FILTROS, AGRUPAR_POR, MOSTRAR }` (sin paginar; mismo gate que la pantalla). Como cada indicador trae sus columnas, el reporte las declara fijas `c01`…`c12`: el back llena cada fila en el orden de `columnas` y añade el Total al final; el front manda `columns` (las que tiene) y `columnLabels` (sus rótulos), y en `filtersLabel` los filtros con sus nombres. El front ofrece Excel y PDF, porque la regla de UI del proyecto es el menú común de Exportar; la guía pide solo Excel.
- La primera columna lleva como rótulo el nombre de la agrupación elegida («Sede y Jornada», «Grado»…).
- **Columnas propias de cada indicador**: el back manda las de su pantalla (p. ej. IND.1: Oferente, Cumplen, Deben cumplir, Resultado, Faltan por matricular; IND.18a: Sede y Jornada, Estudiante retirado, Condición especial retirada, Total excluidos). El front no conoce ninguna: pinta lo que llega.
- **Listas sin agrupación** (IND.4 Matrícula duplicada, IND.14 y 22 Estudiantes por profesional, IND.32 Avance de los rectores): `agrupar_por: []`, `agrupar_inicial: null` y filas con varias columnas de texto.
- **Buscar en una lista** (2026-12-29, prototipo H.1.IND.4 Matrícula duplicada): las opciones traen `"buscar": true` y `"corte": null` (la lista es a la fecha de hoy). El front dibuja «Buscar por nombre o documento» en lugar de filtros y agrupación, y solo entonces manda `"TEXTO"` (nombre o documento, sin tildes ni mayúsculas; vacío = todos) en el cuerpo del desglose y en `filters` de `inicio-desglose`; `total_count` cuenta lo encontrado.
- **Tablas fijas** (2026-12-29, prototipos H.1.IND.12 y H.1.IND.20, Condición especial con profesional de orientación): a la fecha de hoy, sin filtros ni Agrupar por: `filtros: []`, `agrupar_por: []`, `agrupar_inicial: null` y `corte: null`. El encabezado «% con profesional a cargo» trae `ayuda` (la guía pide decir que es sobre los estudiantes con condición especial).
- **Estudiantes por profesional de orientación** (2026-12-29, prototipos H.1.IND.14 y H.1.IND.22): filtro `ESTABLECIMIENTO` (en IND.22, `SEDE_JORNADA`), `agrupar_por: ["PROFESIONAL", "ESTABLECIMIENTO"]` (IND.22: `["PROFESIONAL", "SEDE_JORNADA"]`), `agrupar_inicial: "PROFESIONAL"` y `corte: "HOY"`. Con PROFESIONAL, una fila por profesional (nombre, Establecimiento, Sede y Jornada, Estudiantes a cargo) de mayor a menor carga; con ESTABLECIMIENTO o SEDE_JORNADA, por grupo: Profesionales, Estudiantes a cargo, Menor carga, Mayor carga y Estudiantes sin profesional a cargo, con Total.
- **Corte a la fecha de hoy**: `corte: "HOY"` dibuja el Corte de solo lectura con «A la fecha de hoy» (los desgloses que se miden a hoy y sí muestran Corte, como IND.14).
- **Avance de la evaluación de desempeño** (2026-12-29, prototipos H.1.IND.30 y 31): `ciclo: "Ciclo 2026 de los establecimientos"` (campo nuevo de las opciones: el front lo dibuja de solo lectura, antes de los filtros), `corte: null`, solo el filtro `ESTABLECIMIENTO` (IND.31: `SEDE_JORNADA`) y `agrupar_por: ["ESTABLECIMIENTO", "TIPO_EVALUADO"]` (IND.31: `["SEDE_JORNADA", "TIPO_EVALUADO"]`). IND.31 elige el ciclo, como dibuja la guía (2026-12-29): en lugar de `ciclo` manda `ciclos: [{ "id": 3, "nombre": "Ciclo 2026" }, { "id": 2, "nombre": "Ciclo 2025" }]` (el primero, el vigente) y el front dibuja el selector «Ciclo» y manda `"CICLO": 3` en el cuerpo del desglose y en `filters` de `inicio-desglose` (solo cuando hay `ciclos`; sin `CICLO`, el vigente). El membrete del Exportar lleva «Ciclo: …» en los tres.
- **Avance de rectores** (2026-12-29, prototipo H.1.IND.32): `ciclo: "Ciclo de rectores 2026"`, `corte: null`, solo el filtro `ESTABLECIMIENTO`, `agrupar_por: []`; la columna Estado de la evaluación trae `tonos` (En seguimiento, Valorada y Notificada `info`; En recurso `warning`; En firme `success`).
- **Porcentajes en las tablas** (desglose y Ampliar): siempre con un decimal («97,0 %»), como el prototipo; las barras y umbrales siguen como antes.
- **Columnas de estado** (IND.4 Condición y Solicitud de retiro): la columna trae `"tonos": { "Pendiente": "warning", "Sin solicitud": "muted" }` (`warning` · `muted` · `success` · `destructive` · `info`) y cada valor se ve como etiqueta de ese tono; un valor sin tono va gris.
- **Estudiantes de una celda** (H.1.IND.3): la columna con `"enlace": "ESTUDIANTES"` habilita en cada fila el ícono *Ver estudiantes* (la celda no es un enlace, regla de UI del proyecto), deshabilitado si la cifra es 0. Abre `/app/inicio/desglose/:CODIGO/estudiantes?clave=` con la miga «← Desglose», que vuelve a la misma agrupación y filtros.

`POST /eval-col/inicio/indicadores/:CODIGO/desglose/estudiantes`. Cuerpo: `{ "CLAVE": 2, "AGRUPAR_POR": "OFERENTE", "FILTROS": { "JORNADA": [3] }, "TEXTO": "", "SEDE": null, "GRADO": null, "PAGE_INDEX": 0, "PAGE_SIZE": 50 }` (`CLAVE` = `clave` de la fila; `AGRUPAR_POR` y `FILTROS` los del desglose de origen, porque la clave solo tiene sentido con ellos). Hoy solo la columna Faltan de Cupo contratado con ingreso confirmado; otro indicador da 400.

```jsonc
{ "rows": [{
  "titulo": "Faltan por matricular · Fundación Educativa del Caribe",   // columna · fila de origen
  "descripcion": "58 estudiantes · corte 30/04/2027",
  "columnas": [{ "id": "documento", "rotulo": "Documento", "tipo": "TEXTO" }, { "id": "estudiante", "rotulo": "Estudiante", "tipo": "TEXTO" }, { "id": "sede_grado", "rotulo": "Sede y grado", "tipo": "TEXTO" }, { "id": "estado", "rotulo": "Estado de la reserva", "tipo": "TEXTO" }, { "id": "dias", "rotulo": "Días desde la asignación", "tipo": "CANTIDAD" }],
  "filas": [{ "clave": 1, "documento": "1098765432", "estudiante": "Ana Sofía Pérez Gómez", "sede_grado": "Sede 2 · 6°", "estado": "Reservada", "dias": 34 }],
  "total": null,
  "total_count": 58
}] }
```

Solo datos no sensibles, y solo para los roles con acceso a la vista de origen (Regla 1).

- **Buscar** (2026-12-29, prototipo H.1.IND.3): `TEXTO` filtra por nombre o documento, sin tildes ni mayúsculas (vacío = todos); `total_count` cuenta lo encontrado.
- **Sede y Grado** (2026-12-29, embudo del buscador de H.1.IND.3): la respuesta trae `"sedes": [{ "id": 1, "nombre": "Sede 2" }]` y `"grados": [{ "id": 1, "nombre": "6°" }]` con los de los estudiantes de la celda (sin filtrar, para que las opciones no cambien al elegir); el front manda el id elegido en `SEDE` y `GRADO` (`null` = todas o todos).
- **Exportar**: `POST /reportes/inicio-desglose-estudiantes` con `filters: { CODIGO, CLAVE, AGRUPAR_POR, FILTROS, TEXTO, SEDE, GRADO }` (sin paginar), columnas fijas `c01`…`c12` con `columnLabels`, como `inicio-desglose`.

## 8. Consulta de los acudientes del grupo (H.1.RGR.1b)

`GET /eval-col/inicio/consulta-acudientes` → `{ "grupo": "7°A", "filas": [{ "estudiante", "acudiente", "semanas": 0-4, "ultima_consulta": "2026-11-12" | null, "situacion": "3_4" | "1_2" | "SIN" }] }`. Solo el Responsable de grupo (403 para los demás). Cuenta consultas efectivas en el portal, no el inicio de sesión: las registra el front con `POST /eval-col/portal/consultas` (`{ FK_TMATRICULA, SECCION }` → `{ ok }`) al abrir una sección de `/app/portal/*`, una vez por estudiante, sección y día.

## 9. Inicio del portal del acudiente (H.1.ACU.1, 1a y 1b)

Mismo Inicio y mismos endpoints. Lo propio del portal (2026-12-15):

- `POST /inicio/tarjetas/lista` añade `estudiantes: [{ matricula_id, nombre, grado_grupo }] | null` (los que tiene a cargo, con matrícula activa; `null` para los roles del establecimiento) y `resumen_estudiante: "PO_RESUMEN_ESTUDIANTE" | null`.
- *Requiere su atención* es común a todos sus estudiantes (cada ítem de la Lista puede traer `matricula`). *Indicadores y gráficas* se piden **una vez por estudiante**: `…/:CODIGO/calculo` y `…/:CODIGO/ampliar` aceptan `MATRICULA` (opcional; el front solo lo manda cuando lo hay, porque el validador rechaza hojas no declaradas).
- Con 1 a 3 estudiantes, una zona por estudiante («Nombre · grado·grupo») con las mismas tarjetas; con 4 o más, la zona «Mis estudiantes a cargo» con una tarjeta Cifra por estudiante (`resumen_estudiante`, calculada con su `MATRICULA`) y su Ver abre la vista con ese estudiante elegido en la cabecera.
- Personalizar trata cada tipo de tarjeta como una sola entrada para todos los estudiantes. Sin alertas, salud mental ni BAP. Solo el filtro Período.
- Valoraciones por área (`CIFRA_BARRAS`): la Gráfica añade `valoraciones: [{ nombre, tipo: "APROBATORIA" | "NO_APROBATORIA", posicion }]` alineado con `categorias`; el front colorea cada barra por su valoración (Regla 46) y escribe «· Alto» junto al valor.
- Códigos de las tarjetas: atención `CO_ACU_RESERVAS_DATOS`, `CM_ACU_COMUNICADOS_NUEVOS`, `GE_ACU_COMPROMISOS_CITACIONES`, `GA_ACU_AUSENCIAS_POR_INFORMAR`, `CM_MENSAJES_SIN_LEER` (la misma del Responsable de enseñanza), `AS_ACU_AUTORIZACION_DATOS`, `CO_ACU_PREMATRICULA_POSTULACION`; indicadores `GA_ACU_ASISTENCIA`, `GA_ACU_VALORACIONES_AREA`, `GE_ACU_ANOTACIONES_TIPO`, `GE_ACU_RECONOCIMIENTOS`, `GA_ACU_PROXIMAS_ACTIVIDADES`, `GA_ACU_ENTREGAS_A_TIEMPO`, `GA_ACU_HORARIO_HOY`, `GA_ACU_NIVELACIONES`, `GE_ACU_OBSERVACIONES`.
- Rutas de Ver que aún no existen en el front (el mock las marca en `rutasPendientes`): `/app/portal/{asistencia,informes-de-periodo,anotaciones-y-reconocimientos,agenda,horario,observaciones-y-sugerencias,citaciones}`.
- El menú del acudiente necesita el ítem **Inicio** (`/app/inicio`).
- 2026-12-15, back (SSO, V803 a V806 y V871): ámbito `PORTAL` para quien solo tiene el rol Acudiente o Estudiante, sus 15 tarjetas sembradas y con `role_query` en contexto, lista, cálculo, ampliar y personalización; el ítem Inicio va al Acudiente (al Estudiante, desde V899, también; ver la sección 10). Una `MATRICULA` que no es suya da 403 «El estudiante no está a su cargo.». La Regla 40 del portal mira el menú de su rol. Falta `GA_ACU_AUSENCIAS_POR_INFORMAR`: espera el modelo de «Ausencias por informar» (otra rama, V864 a V870); el mock la mantiene. «Observaciones y sugerencias nuevas» cuenta las del período elegido (no hay marca de lectura) y el título de Entregas es «Entregas en línea del estudiante a tiempo» (el otro ya existe).

## 10. Inicio del portal del estudiante (H.1.EST.1, 1a y 1b)

Mismo ámbito `PORTAL`, mismos endpoints y misma forma de tarjeta que el acudiente (2026-12-17, SSO V898.1, V898.2 y V899.2 a V899.4; semilla local `sso-local/semilla/15-estudiante-inicio.sql`).

**Contexto y lista**
- `contexto`: `rol` «Estudiante»; `ambito` = grado·grupo («11A») en lugar de «N estudiantes a cargo».
- `tarjetas/lista`: `estudiantes` trae solo su matrícula propia (1 elemento). El front debe pintar **plano, sin zonas por estudiante**, y no mandar `MATRICULA` (con una sola matrícula el back la fija solo; una ajena da 403).
- Una tarjeta que no aplica **no se lista**, no sale en Personalizar y su `calculo`/`ampliar` da 403 «No tiene acceso». Si aun así se calcula directo, responde `aplica: false` y `estado: "NO_APLICA"`.

**Perfil activo (cuenta con dos perfiles)**
- Parámetro opcional `PERFIL` (`ACUDIENTE` | `ESTUDIANTE` | `FUNCIONARIO`, sin distinguir mayúsculas): en `QUERY` para `contexto` y `personalizacion` (GET); en el cuerpo para `tarjetas`, `tarjetas/lista`, `…/calculo`, `…/ampliar`, `personalizacion` (guardar y restablecer). Valor inválido: 400 (22023) «El perfil no es válido.».
- Sin `PERFIL` se conserva el comportamiento anterior (Acudiente tiene preferencia). El front ya conoce el perfil activo (`perfilActivo()`, el mismo que manda a `/my-menus?perfil=`): **hay que enviarlo en cada llamada de Inicio**. `my-menus?perfil=` ya lo respetaba.

**Tarjetas** (`código` · patrón · Ver)
- Atención: `CM_EST_COMUNICADOS_ACTIVIDADES` · Lista · `/app/portal/comunicados`. Una sola tarjeta: filas «Comunicado: título» (detalle «Hace N días») y luego «título · asignatura» (detalle «Entrega DD/MM»). Sin pendientes no llega («Todo al día»). Sin cuerpo del comunicado.
- `GA_EST_ASISTENCIA` · Cifra con tendencia, `LINEA` · `/app/portal/asistencia`.
- `GA_EST_VALORACIONES` · Cifra con barras · `/app/portal/informes-de-periodo`. Sin dato del período: `SIN_DATOS_PERIODO`. Nunca nota parcial ni proyectada.
- `GA_EST_HORARIO_HOY` · Lista (sin aula) · `/app/portal/horario`.
- `GE_EST_RECONOCIMIENTOS` · Lista · `/app/portal/anotaciones`.
- `GE_EST_ANOTACIONES_TIPO` · Cifra con barras (solo tipo y cantidad, sin detalle) · `/app/portal/anotaciones`.
- `GA_EST_ENTREGAS_A_TIEMPO` · Cifra con nivel (70/85, «Nivel de entregas a tiempo») · `/app/portal/agenda`, sin Ampliar. **Solo se lista si hay cuestionarios en línea** para su matrícula.
- `GA_EST_NIVELACIONES` · Lista · `/app/portal/informes-de-periodo`.
- `GA_EST_EVOLUCION_PERIODO` · Cifra con tendencia, `LINEA` · `/app/portal/informes-de-periodo`. **Solo enfoque Evaluativo** (si el grado es Formativo no se lista). Usa la definitiva guardada de cada período (nunca parciales). Ignora el filtro de Período; `grafica.maximo` = nota máxima de la escala del establecimiento. Mensaje del tipo «rendimiento del tercer período · en el segundo período fue 4,1».
- `GE_EST_HORAS_SERVICIO_SOCIAL` · Cifra con línea, estilo `ANILLO` (porcentaje) · `/app/portal/actividades-y-servicio-social`, sin Ampliar. Mensaje «60 de 80 horas de servicio social cumplidas». **Solo aplica** con grado de Media o de servicio social (regla de V885); suma las horas de todas sus matrículas.
- Cifras y mensajes usan coma decimal. Solo filtro Período. Sin alertas, salud mental ni datos sensibles.

**Menú** (`/eval-col/my-menus`)
- El ítem **Inicio** va primero; el landing de `/app` pasa a `/app/inicio`.
- Se quitó `PORTAL_ENCUESTAS` y el ítem legado `COMUNICACIONES` llega con `visible: false` (solo para el Estudiante; Acudiente y funcionarios sin cambios, comprobado contra las 24 cuentas locales).
- «Actividades y servicio social» solo llega si aplica el servicio social (misma regla): el back sí filtra por grado.

**Encuestas (Etapa 2) apagadas para el estudiante**
- `GET /portal/encuestas` devuelve `[]`; `afirmaciones` y `respuesta` dan 404; la aplicación de una encuesta ya no avisa a `ESTUDIANTES`. El Acudiente (D.7.ENC.4) no cambia.
- Reactivar: `CREATE OR REPLACE` de `fn_ed_portal_estudiante_habilitada()` devolviendo `TRUE` y reponer `TROL_MENU` de `PORTAL_ENCUESTAS` para ESTUDIANTE con `ACTIVE = TRUE`.

**Pendientes del front**: enviar `PERFIL`; tratar el PORTAL del estudiante como plano; mocks `tarjetas-est.ts`; ocultar lo que no venga en la lista. Las rutas del Acudiente en el catálogo usan `/app/portal/anotaciones-y-reconocimientos`, distinta de la real `/app/portal/anotaciones`.

## Estado del back (SSO, CU-1dfvn9hag95)

- 2026-12-09: implementados las secciones 1 a 6 y las listas `PERIODO_INICIO`, `ORDEN_AMPLIAR` y `COMPARAR_CON`, con el catálogo del Superadministrador (`AS_*` y `ES_INFORMACION_PENDIENTE`). Los filtros de la cabecera solo aplican Establecimiento por ahora; Licencia y Solicitudes de ampliación del cupo esperan el modelo de la licencia.
- Las tres tarjetas de la Bitácora (`AS_BITACORA_INSTALACION`, `AS_RESTAURACIONES`, `AS_DESCARGAS_INSTALACION`) llegan sin cifra ni gráfica porque eval-col no lee ClickHouse: las completa `api/bitacora.ts` con `GET /audit-cval/inicio/bitacora/{actividad,restauraciones,exportaciones}`, también en Ampliar.
- En Requiere su atención, una tarjeta sin pendientes no llega (vacía = «Todo al día»).
- 2026-12-09: Inicio del Administrador del establecimiento (H.1.ADM.1) con sus 5 tarjetas de atención y 24 indicadores; los filtros Sede, Jornada, Nivel educativo, Grado·grupo y Período ya aplican en el ámbito del establecimiento. La Bitácora del establecimiento (`AS_BITACORA_ESTABLECIMIENTO`) trae su establecimiento y sede en `ver.filtros` y la completa `api/bitacora.ts` con `GET /audit-cval/inicio/bitacora/actividad-establecimiento`.
- Contrastado con la especificación publicada (Gestión Estudiantil 5.6, 9.4 y 11.1; Gestión Académica 9.1; Cobertura 5.7): Eficiencia docente con sus dos plazos por establecimiento; Descargas del establecimiento (`AS_DESCARGAS_ESTABLECIMIENTO`, `GET /audit-cval/inicio/bitacora/exportaciones-establecimiento`, la exportación guarda ahora los establecimientos de quien exporta). *Convivencia en el tiempo* llega como `BARRAS_APILADAS` por semana (Tipo I, II y III) y *Horas efectivas* como Cifra con nivel.
- Sin modelo todavía: Avance de la evaluación de desempeño (el módulo Evaluación del Desempeño no existe en el back: ciclos, estados y tipo de evaluado) y Avance de la planeación, la calificación y la asistencia (la vista Seguimiento de la enseñanza no está construida).
- Desgloses del establecimiento (sección 7) de los 13 indicadores del ADM con Ver › al desglose: misma cifra en la tarjeta y en la fila Total. Extraedad (riesgo, alertas, alternativas) y planes solo se agrupan por Sede y Jornada o Jornada (su cálculo es de Gestión Estudiantil y no baja a grupo); Condición con orientación y Estudiantes por profesional son listas sin agrupar. Los ids de los filtros: SEDE_JORNADA = Período Académico vigente, GRADO = un grado representativo por nombre, GRUPO = PK del grupo.
- 2026-12-10: Exportar del desglose hecho (`fn_inicio_desglose_reporte` y clave `inicio-desglose` del reporting-service).
- 2026-12-10: Inicio territorial, fase T1 (Administrador y Supervisor territorial). Los filtros llevan la lista de establecimientos del alcance (todos los activos o los que tiene a cargo, o el elegido en la cabecera) y las tarjetas y los desgloses del ADM suman sus unidades sobre todos ellos, así la cifra de la tarjeta es el Total del desglose. Tarjetas: los 13 indicadores con desglose, Ausentismo (en sesiones), Ausentismo crónico, Rendimiento por establecimiento, Alertas abiertas por señal, Evolución de las alertas por mes, Convivencia en el tiempo y Deserción. Desglose territorial: Agrupar por Establecimiento (inicial), Jornada, Nivel de enseñanza, Grado o Grupo (extraedad y planes, solo Establecimiento o Jornada); filtros Establecimiento, Jornada, Nivel de enseñanza y Grado. Convivencia muestra «menos de 5» en Tipo II y III. Estudiantes por profesional sigue siendo lista sin agrupar: la variante «Agrupar por Establecimiento» de la Guía (H.1.IND.14) no está.
- 2026-12-10: Actividad de la Bitácora por módulo de sus establecimientos (`AS_BITACORA_ESTABLECIMIENTOS`): eval-col la manda sin cifra y el front la completa con `GET /audit-cval/inicio/bitacora/actividad-establecimientos` (`ESTABLECIMIENTO` opcional, el de la cabecera), con el alcance de la Bitácora de quien consulta.
- 2026-12-10: Inicio territorial, fase T2 (Cobertura). Atención: Proyecciones de cupo por aprobar y Solicitudes de retiro por decidir (solo el Administrador territorial), Demanda no atendida y Establecimientos con demanda no atendida. Indicadores: Cupos frente a reservas, Avance de la matrícula, Estudiantes fuera de matrícula y los cuatro de matrícula contratada, con desglose por Oferente (inicial), Jornada, Nivel de enseñanza, Grado o Grupo; lo que no tiene la dimensión va en «Sin asignar» para que las filas sumen el Total. Concordancia sale de la última carga del SIMAT confirmada; sin carga, `FALTA_INSUMO` con «Falta cargar la matrícula contratada del SIMAT» (`estado_accion` solo para quien configura). Matrícula duplicada abre la lista de estudiantes (IND.4).
- Diferencias con la spec: Demanda no atendida va sin variación (ningún informe guarda el período anterior) y la proyección usa como plazo el cierre de inscripción más próximo de sus períodos (no tiene fecha propia).
- 2026-12-10: `POST …/desglose/estudiantes` (H.1.IND.3) hecho: los Faltan por matricular de la fila, con la misma agrupación y filtros del desglose (la lista suma la cifra), de la asignación más antigua a la más reciente.
- 2026-12-16: Avance de la planeación, la calificación y la asistencia por sede (Administrador y Gestor), por docente (Supervisor de sede) y por grupo (Responsable de enseñanza, sin asistencia); Ausencias por justificar y Regularidad de consulta de los acudientes (Responsable de grupo), con la sección 8. El avance de planeación es la parte de las asignaturas con docente que tienen al menos una actividad en el período: el informe no lo define. Rendimiento por área y del grupo llegan en la escala del establecimiento, con su valoración.

## Solo en los mocks

`GET /eval-col/inicio/mock/roles` alimenta el selector «Ver como» de la página; no es parte del contrato y el back no debe implementarlo.

## Preguntas abiertas para el back

1. ¿El catálogo de tarjetas (S.14) ya existe en base de datos, o el back arranca con las tarjetas base fijas por rol y el constructor llega después?
2. ¿Los cálculos se hacen en vivo o salen de una tabla de cortes (la *Corte de los indicadores* hace pensar en lo segundo para los 15 indicadores territoriales)?
3. El menú: hace falta un ítem **Inicio** (`/app/inicio`, primero en todos los roles) en `/eval-col/my-menus` para que el guard lo deje pasar y `/app` aterrice ahí.
4. ¿Los avisos de la columna derecha salen del endpoint de notificaciones que ya existe (los 5 más recientes)? El front lo da por hecho.
5. ¿Qué devuelve el back con varios roles en la misma Sede y Jornada: la unión ya armada (Regla de unión sin duplicar) o una lista por rol?
