# Portal del acudiente y del estudiante — Matrícula (W.5, W.6, W.7)

Prematrícula (W.5), Postulación a especialidades (W.6) y Constancia de estudio (W.7), del grupo **Matrícula** del menú.
Fuente: prototipo (`W.5.*`, `W.6.AUT.1`, `RES.1`, `MOD.1`, `MOD.2`, `W.6.EST.1/1a/1b`, `W.7.CON.1`) y Cobertura Educativa (Reglas 31, 36, 52, 80, 81; Secciones 2.16.2, 3.1 y 3.2).

Cada pantalla es del estudiante elegido en la cabecera (`useEstudiantePortal`), igual que Académico: `?MATRICULA=<fk_tmatricula>`.
Con una matrícula que no es suya, **403 «El estudiante no está a su cargo.»**. Los nombres de campo van en snake_case, dentro de `{ rows: [...] }`.
El estudiante y su acudiente ven y hacen lo mismo en Postulación; en Constancia el estudiante solo si cursa Básica secundaria o Media.

## 0. Prematrícula (W.5) — ya construida

Back y front existen (V502 a V510, V636; `features/portal/prematricula`). Solo se revisa contra el prototipo vigente:
- **W.5.PRE.2a (MODIFICADA)**: la confirmación roja de Cancelar prematrícula dice «Se cancelará la prematrícula de {estudiante} y se liberará el cupo reservado. Puede volver a prematricular mientras la etapa de reservas esté abierta.», con **Volver** y **Cancelar prematrícula** (rojo).

## 1. Menú

Grupo **Matrícula** (`PORTAL_MATRICULA`, ya existe con Prematrícula): se agregan **Postulación a especialidades** (`/app/portal/postulacion`, `PORTAL_POSTULACION`) y **Constancia de estudio** (`/app/portal/constancia`, `PORTAL_CONSTANCIA`), para Acudiente y Estudiante.

## 2. Postulación a especialidades (W.6.*)

Ruta `/app/portal/postulacion`. Título «Postulación a especialidades {anio}» y, en el encabezado, el chip del estado de la postulación.

`GET /portal/matricula/postulacion?MATRICULA` → una fila `{ datos }` (JSON):

```
{ anio, grado, grupo, jornada, establecimiento,
  convocatoria: null | { id, receptor, forma: "ABIERTA" | "ORIGEN", estado: "PROGRAMADA"|"EN_POSTULACION"|"EN_SELECCION"|"PUBLICADA"|"CERRADA",
                         inicio, cierre, publicacion, limite_matricula, lista_espera },
  postulacion: null | { id, numero, estado, registrada_por: "ESTUDIANTE"|"ACUDIENTE"|"ESTABLECIMIENTO", registro,
                        resultado_publicado, posicion, limite_matricula, motivo_anulacion,
                        opcion: { orden: 1, receptor, es_adscripcion, sede, jornada, grado, especialidad, cupo_id } },
  puede_postular, puede_modificar, puede_anular,
  opciones: null | { especialidad_principal_id,
                     convocatorias: [{ id, receptor_id, receptor, cierre_postulacion, limite_matricula,
                                       especialidades: [{ id, nombre, ficha: { descripcion, actividades } }],
                                       cupos: [{ id, label, especialidad_id, cupo, disponibles, en_espera }] }] } }
```

- **Estado visible** (`postulacion.estado`): con la forma Abierta, antes de la Fecha de publicación (`resultado_publicado = false`) siempre `INSCRITO` y sin `posicion`: los resultados no se ven antes (Regla 52). Con la forma Por el establecimiento de origen se ve el real desde el inicio (`REGISTRADO`, `EN_LISTA_ESPERA` con `posicion`).
  Estados: `INSCRITO` («Inscrito»; en la fila de la opción, «Pendiente»), `EN_LISTA_ESPERA` («En lista de espera», «Posición N»), `REGISTRADO` («Registrado»), `ADSCRITO`, `NO_SELECCIONADA`, `DESCARTADA`, `RETIRADA`, `ANULADA`.
- `convocatoria.forma = "ORIGEN"`: **solo lectura** (W.6.EST.1a y 1b). Texto: «Tu colegio ({receptor del origen}) hace la postulación a especialidades.»; sin Nueva postulación, Cambiar cupo ni Anular. `puede_*` vienen en `false`.
- `opciones` solo viene cuando no hay postulación vigente, la convocatoria es Abierta y está En postulación (`puede_postular = true`). Con ella el formulario (W.6.EST.1): **Opción de especialidad** → establecimiento que recibe → especialidad → cupo («Sede Principal · Tarde · Contabilidad»), una sola opción, sin casilla de autorización y con el aviso «Al continuar con la postulación, se confirma y acepta la Política de tratamiento de datos.» (+ enlace «Ver la política»). Las especialidades del propio colegio no aparecen. Botón **Enviar postulación**; ayuda «Puedes postularte hasta el {cierre}. Los resultados se publican el {publicacion}.».
- Con postulación vigente (W.6.AUT.1): tarjeta con «Postulación {numero} · {grado} · {jornada} · Registrada por el estudiante el {registro}», tabla Orden · Establecimiento (con la etiqueta «Otro establecimiento (adscripción)») · Sede · Jornada · Especialidad · Estado, y las acciones **Cambiar cupo** y **Anular postulación** (menú de la cabecera, `puede_modificar` / `puede_anular`).
- Resultados (W.6.RES.1): con `resultado_publicado` y `REGISTRADO`: «{estudiante} tiene cupo en {especialidad} ({receptor}, jornada {jornada}). {receptor} hará la matrícula complementaria hasta el {limite_matricula}.». Título «Resultados de la postulación {anio}».
- **Cambiar cupo** (W.6.MOD.1): el mismo formulario con una sola opción y **Guardar cambios** en el encabezado, ayuda «Puede cambiar el cupo hasta el {cierre}.».
- **Anular** (W.6.MOD.2): diálogo «Anular postulación {numero}», «La postulación de {estudiante} quedará Anulada y su opción quedará Descartada.», **Motivo de anulación** obligatorio (lista `MOTIVO_ANULACION_POSTULACION` por `GET /select/MOTIVO_ANULACION_POSTULACION`), **Cancelar** / **Anular postulación**.
- Sin convocatoria ni postulación: «No hay una convocatoria de especialidades abierta para su estudiante.» (texto propio, el prototipo no trae este vacío).

Escrituras (un acudiente o el estudiante; solo con la forma Abierta y la convocatoria En postulación):

- `POST /portal/matricula/postulacion` body `{ MATRICULA, CUPO }` → `{ pk_postulacion, numero, estado }`. Siempre sin autorización (la política se acepta al ingresar). 400/23505 si ya hay una vigente; 400 si el cupo no es de su grado, jornada o convenio.
- `PUT /portal/matricula/postulacion/:ID/cupo` body `{ CUPO }` → `{ pk_postulacion, estado }`. El establecimiento que recibe queda fijo.
- `PUT /portal/matricula/postulacion/:ID/anular` body `{ MOTIVO }` → `{ pk_postulacion, estado: "ANULADA" }`.

Con la forma Por el establecimiento de origen o fuera de En postulación, las tres devuelven 400 «La postulación la hace su establecimiento.» / «La postulación ya no está abierta.».
`:ID` ajeno a la matrícula → 403.

## 3. Constancia de estudio (W.7.CON.1)

Ruta `/app/portal/constancia`.

`GET /portal/matricula/constancia?MATRICULA` → una fila:
`{ estudiante, establecimiento, grado, grupo, jornada, anio, estado, disponible, motivo, dirigida_a_defecto }`.
- `estado`: «Cursando» (chip) o el de la matrícula.
- `disponible`: el establecimiento la habilita en el portal **y** la matrícula está Cursando **y**, si quien entra es el estudiante, cursa Básica secundaria o Media.
- `motivo` (si no está disponible): `SIN_MATRICULA` → «No hay una matrícula vigente para expedir la constancia.»; `NO_HABILITADA` → «Su establecimiento no ofrece la constancia de estudio en el portal.» (texto propio); `NIVEL` → «La constancia de estudio está disponible para el estudiante de Básica secundaria y Media.» (texto propio).
- `dirigida_a_defecto`: «A quien interese».

Pantalla: «Constancia de estudio», subtítulo «Ana Ruiz Gómez · IE Central · Sexto · 6°A · Mañana · 2027» + chip `estado`, campo obligatorio **Dirigida a** (máximo 150, contador), botón **Descargar constancia**.
PDF: el mismo de Matrícula, `downloadReport("matricula-constancia", { format: "pdf", filters: { IDS: [matricula], DIRIGIDA_A, BORRADOR: "N" } })` (ver `coverage/matricula/api/acciones-lote.ts`). Cada descarga es un documento emitido independiente, con su número y QR; no reemplaza a las anteriores.

## 4. Estados comunes

Cargando: `Skeleton`. Error: el mensaje del back. Sin conexión: `OfflineEmptyState`. Las escrituras no se guardan sin conexión.

## Pendiente del back

- `TCONFIGURACION_REPORTE.HABILITA_PORTAL`: nada de la pantalla de Configuración de Reportes lo expone todavía; mientras tanto se enciende por SQL.

## Estado del back

Migraciones V877 a V880 (más V281 con la rama del portal). Endpoints: `GET/POST /portal/matricula/postulacion`, `PUT /portal/matricula/postulacion/:ID/cupo`, `PUT .../anular`, `GET /portal/matricula/constancia`; el PDF sale de `POST /reportes/matricula-constancia`.
- `opciones` llega sin postulación vigente y también cuando se puede modificar (forma Abierta, En postulación, estado Inscrito o En lista de espera), para el selector de cambiar cupo.
- Verificado en local: 403 con matrícula ajena, constancia no habilitada/habilitada, emisión numerada con QR desde el portal y 403 si no es suya. **Sin verificar con datos**: crear, cambiar cupo y anular (el entorno local no tiene convocatoria con convenio).
