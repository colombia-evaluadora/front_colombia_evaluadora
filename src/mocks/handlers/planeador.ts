import { http, HttpResponse, delay } from "msw"

import {
  addActividad,
  deleteActividadById,
  motivoNoEditableMock,
  tieneResultadosMock,
  nombreArchivoMaterial,
  planeadorDb,
  registrarArchivoMaterial,
  urlArchivoMaterial,
} from "@/mocks/db/planeador"
import { findUserByEmail, findUserByToken } from "@/mocks/db/auth"
import {
  AUTOR_CRITERIO_SEED,
  criterioAutorDb,
  findCriterioUnidad,
  addActividadToUnidad,
  addCriterioToUnidad,
  addUnidad,
  cederUnidadMock,
  colegasDeUnidad,
  colegasOverrideE2E,
  deleteUnidadById,
  setPuntajeActividadUnidad,
  unidadesTematicasDb,
  unlinkActividadFromUnidad,
  updatePonderacionActividad,
  updateUnidadInfoGeneral,
} from "@/mocks/db/unidades-tematicas"
import { nextId } from "@/mocks/db/next-id"
import {
  actualizarCalificacionEstudiante,
  buildEstudiantes,
  buscarCalificacionMock,
  getCalificacionesByActividad,
  limpiarResultadoMock,
  periodoCalificableMock,
  registroResumenMock,
  validarMotivoMock,
} from "@/mocks/db/calificaciones"
import { campusesDb } from "@/mocks/db/campuses"
import { establishmentsRowsDb } from "@/mocks/db/establishments"

import type {
  Actividad,
  ExportFormat,
  ExportResult,
} from "@/features/planeador/api/types/actividad"
import { EXPORT_FORMAT_LABELS } from "@/features/planeador/api/types/actividad"
import type { NivelDesempenoCriterio, UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import type { SedesOptionsResponse } from "@/features/establishment/academic-period/api/types/sede-option"
import type {
  ActividadExportada,
  FilaInformeImportacion,
} from "@/features/planeador/api/types/actividad-intercambio"
import { statusToEstadoDerivado } from "@/features/planeador/lib/estado-derivado"
import { parseLocalDate, toDateOnly } from "@/features/academic-management/commons/utils/fechas"
import { hashString } from "@/mocks/handlers/planeador/docentes"
import { editableFila, rechazoNoEditable } from "@/mocks/handlers/_planeador-regla37"
import { grupoIdDe } from "@/mocks/db/planilla"
import { conflictoDeVersion, subirVersion, versionDe } from "@/mocks/db/versiones"
import { variantesEscalaMock } from "@/mocks/handlers/planeador/escala-precarga"

/**
 * Emula el `grado_grupo` real (colección Postman `planeador-delta-cambios`,
 * punto 3): si el nombre del grupo ya empieza por el grado (`"803M"`) se usa
 * tal cual; si no (sembrados a mano, `"01"`) se compone con el grado
 * (`"Pre-Jardin 01"`). El mock no tiene un código de grado separado del
 * nombre, así que compara contra el nombre — suficiente para no repetir el
 * bug que este campo existe para evitar.
 */
function gradoGrupoMock(grado: string, grupo: string): string {
  if (!grado) return grupo
  if (!grupo) return grado
  return grupo.startsWith(grado) ? grupo : `${grado} ${grupo}`
}

// Mismo esquema de ids sintéticos por hash que `docentes/grupos` y
// `docentes/grado-asignatura` (`hashString`, ver mocks/handlers/planeador/
// docentes.ts) — `unidadesTematicasDb` solo guarda el nombre del grado/
// asignatura, no un id propio, así que se deriva acá para que
// `UnidadTematica.gradoId` exista en mock (lo necesita el filtrado por
// pestaña de `GET /unidades/tabs`, ver `use-unidades-tabs-query.ts`).
function gradoIdMock(grado: string): number {
  return hashString(`grado-${grado}`) % 1000000
}
function asignaturaIdMock(asignatura: string): number {
  return hashString(`asignatura-${asignatura}`) % 1000000
}

/**
 * Rótulo de Ejecución mock para una actividad (grado+asignatura) — el mock
 * no modela `TREFERENTE_CURRICULAR` real, así que se aproxima mirando si ESE
 * grado tiene alguna unidad Formativa en `unidadesTematicasDb` (mismo criterio
 * que ya usa `UNIDAD_TABS_URL` para "instrumento"): un grado con unidades
 * Formativas es "Experiencia de aprendizaje", el resto "Actividad".
 */
function rotuloEjecucionMock(grado: string): string {
  const esFormativo = unidadesTematicasDb.some(
    (u) => u.grado === grado && u.enfoquePedagogico === "Formativo",
  )
  return esFormativo ? "Experiencia de aprendizaje" : "Actividad"
}

// Rótulos dinámicos de los dos niveles del árbol de referente curricular
// (colección Postman `planeador-flujo-unidad-actividad`: "Propósito"/
// "Imprescindible" en Preescolar, "Enunciado"/"Evidencia" en Primaria). El
// mock no modela "nivel educativo" aparte — se aproxima con el mismo campo
// que ya distingue las unidades formativas (Preescolar tiende a serlo) para
// que la UI tenga ALGO dinámico que mostrar en vez de un literal fijo.
function nivelEtiquetasMock(enfoquePedagogico: "Evaluativo" | "Formativo"): {
  nivel1: string
  nivel2: string
} {
  return enfoquePedagogico === "Formativo"
    ? { nivel1: "Propósito", nivel2: "Imprescindible" }
    : { nivel1: "Enunciado", nivel2: "Evidencia" }
}

// Evidencias (nivel 2) de ejemplo para un enunciado — el mock no tiene un
// catálogo real de evidencias por enunciado, así que arma un par de textos
// plausibles a partir del propio texto del enunciado, solo para que la
// sección de checkboxes de la actividad tenga algo real que ofrecer.
function evidenciasMock(enunciadoId: number, enunciadoTexto: string) {
  return [
    { pk: enunciadoId * 100 + 1, texto: `Aplica: ${enunciadoTexto}` },
    { pk: enunciadoId * 100 + 2, texto: `Refuerza: ${enunciadoTexto}` },
  ]
}

/**
 * Endpoints del Planeador bajo `/api/eval-col` — mismo prefijo que el resto
 * del microservicio (roles, menús, planes). El path se duplica acá con la
 * forma `/api/eval-col/...` (en lugar del helper `apiPath(mock, real)` que
 * usan otros handlers) porque hoy solo existe el mock: si mañana hay ruta
 * real, se sustituye la constante por una llamada a `apiPath`.
 *
 * URLs y verbos calcados de las colecciones Postman del contrato real
 * (`planeador-unidad`/`planeador-actividad`, `query-service eval-col`):
 * rutas plurales (`/actividades`, `/unidades`), sin `DELETE` (el motor solo
 * admite GET/POST/PUT/PATCH — los borrados/desvinculaciones son `PATCH`), y
 * paginación explícita por `size`/`offset` en los listados.
 */
const ACTIVIDAD_LIST_URL = "/api/eval-col/planeador/actividades"
// Registrados ANTES que `ACTIVIDAD_DETAIL_URL` (`/actividades/:id`): MSW
// matchea por orden de registro, no por especificidad, así que si
// `:id` fuera antes, "stats"/"calendario"/"mias" calzarían ahí como si
// fueran un id — mismo cuidado que las rutas estáticas vs. dinámicas de
// TanStack Router.
const ACTIVIDAD_STATS_URL = "/api/eval-col/planeador/actividades/stats"
const ACTIVIDAD_CALENDARIO_URL = "/api/eval-col/planeador/actividades/calendario"
const ACTIVIDAD_MIAS_URL = "/api/eval-col/planeador/actividades/mias"
const ACTIVIDAD_TABS_URL = "/api/eval-col/planeador/actividades/tabs"
const PLANEADOR_ESTUDIANTES_URL = "/api/eval-col/planeador/estudiantes"
const ACTIVIDAD_CONFIGURACION_CONTEXTO_URL = "/api/eval-col/planeador/actividades/configuracion"
const ACTIVIDAD_DETAIL_URL = "/api/eval-col/planeador/actividades/:id"
const ACTIVIDAD_CALIFICACIONES_URL =
  "/api/eval-col/planeador/actividades/:id/calificaciones"
const ESTUDIANTE_ASISTENCIA_URL = "/api/eval-col/planeador/actividades/estudiantes/:id/asistencia"
const ESTUDIANTE_ESTADO_RESULTADO_URL = "/api/eval-col/planeador/actividades/estudiantes/:id/estado-resultado"
function mensajeError(message: string, status = 400) {
  return HttpResponse.json({ status: "error", message }, { status })
}

const ACTIVIDAD_REGISTRO_RESUMEN_URL ="/api/eval-col/planeador/actividades/:id/registro-resumen"
const ESTUDIANTE_RESULTADO_ELIMINAR_URL = "/api/eval-col/planeador/actividades/estudiantes/:id/resultado/eliminar"
const ACTIVIDAD_RESULTADOS_ELIMINAR_URL = "/api/eval-col/planeador/actividades/:id/resultados/eliminar"
const ACTIVIDAD_COMPLETAR_URL = "/api/eval-col/planeador/actividades/:id/completar"
const ESTUDIANTE_DUPLICAR_OBSERVACION_URL = "/api/eval-col/planeador/actividades/estudiantes/:id/duplicar-observacion"
const ACTIVIDAD_ENVIAR_APROBACION_URL = "/api/eval-col/planeador/actividades/:id/recuperacion/enviar-aprobacion"
const ACTIVIDAD_EVIDENCIAS_URL ="/api/eval-col/planeador/actividades/:id/evidencias"
const ACTIVIDAD_CRITERIOS_URL = "/api/eval-col/planeador/actividades/:id/criterios"
const ACTIVIDAD_MATERIALES_URL = "/api/eval-col/planeador/actividades/:id/materiales"
// Paso 1 de la subida de un material tipo Archivo (V451). Va por /files
// porque el que intercepta es file-service, no el query-service.
const ACTIVIDAD_MATERIAL_ARCHIVO_URL =
  "*/api/files/eval-col/planeador/actividades/:id/materiales/archivo"
const ACTIVIDAD_MATERIAL_ARCHIVOS_URL =
  "/api/eval-col/planeador/actividades/:id/materiales/archivos"
// Biblioteca: los archivos subidos en OTRAS actividades, para reusarlos.
// Biblioteca: ancla por ACTIVIDAD (al editar) o por GRUPO (al crear), las
// dos por query string — ver V429.
const MATERIALES_REUTILIZABLES_URL = "/api/eval-col/planeador/materiales-reutilizables"
const ACTIVIDAD_ADAPTACIONES_URL = "/api/eval-col/planeador/actividades/:id/adaptaciones"
const ACTIVIDAD_ADAPTACION_ARCHIVO_URL =
  "*/api/files/eval-col/planeador/actividades/:id/adaptaciones/archivo"
const ACTIVIDAD_ESTUDIANTES_SET_URL = "/api/eval-col/planeador/actividades/:id/estudiantes"
const ACTIVIDAD_CREATE_URL = "/api/eval-col/planeador/actividades"
const ACTIVIDAD_DELETE_URL = "/api/eval-col/planeador/actividades/:id"
const ACTIVIDAD_EXPORT_ALL_URL = "/api/eval-col/planeador/actividades/export-all"
const ACTIVIDAD_EXPORTAR_JSON_URL = "/api/eval-col/planeador/actividades/exportar"
const ACTIVIDAD_IMPORTAR_JSON_URL = "/api/eval-col/planeador/actividades/importar"
const UNIDAD_LIST_URL = "/api/eval-col/planeador/unidades"
// Registrada ANTES que `UNIDAD_DETAIL_URL` (`/unidades/:id`) por el mismo
// motivo que `ACTIVIDAD_STATS_URL`/etc. arriba: si no, "tabs" calzaría ahí
// como si fuera un id.
const UNIDAD_TABS_URL = "/api/eval-col/planeador/unidades/tabs"
// Mismo motivo que `UNIDAD_TABS_URL`: registrada antes que `UNIDAD_DETAIL_URL`
// para que "enunciados" no calce ahí como si fuera un `:id`.
const UNIDAD_ENUNCIADO_UNLINK_URL = "/api/eval-col/planeador/unidades/enunciados/:id"
/**
 * El detalle de la actividad (`planeadorDb`) y la tabla de la unidad
 * (`unidadesTematicasDb`) son dos arrays: tras vincular/desvincular se copia
 * la unidad actual al detalle, como lo devuelve el backend real (`fk_tunidad`
 * del detalle). Sin esto el mock no deja ver el bug de invalidación del
 * detalle (seguía mostrando la unidad vieja aunque se refrescara).
 */
/**
 * Mock de las validaciones de unidad de `PUT /planeador/actividades/:ID`
 * (sso V496.4, Regla 36/39) que importan para QA 73. Devuelve la respuesta
 * de error o `null`:
 * - unidad inexistente → 404 (P0002);
 * - la unidad nueva ofrece evidencias y no se marcó ninguna → 400 (22023);
 * - fechas en un periodo cerrado → 400 (23514). El mock no modela periodos:
 *   toma como cerrado todo lo anterior a `PERIODO_CERRADO_HASTA`, y solo lo
 *   mira si las fechas cambian o se asigna/mueve la unidad (así no rompe las
 *   actividades semilla con fechas viejas).
 */
const PERIODO_CERRADO_HASTA = "2021-01-01"
/** Pk de la evidencia mock de un enunciado de unidad (ver `UNIDAD_REFERENTE_URL`). */
const evidenciaMockId = (enunciadoId: number) => 900_000 + enunciadoId
function validarUnidadEnPutActividad(
  actual: Actividad,
  body: Partial<Actividad>,
  fkTunidad: number | undefined,
  desvincular: boolean | undefined,
) {
  const error = (status: number, code: string, message: string) =>
    HttpResponse.json({ status: "error", code, message }, { status })
  if (desvincular && fkTunidad != null) {
    return error(400, "22023", "DESVINCULAR_UNIDAD no se puede combinar con FK_TUNIDAD.")
  }
  const mueve = fkTunidad != null && fkTunidad !== actual.unidad.id
  const fechaInicio = body.fechaInicio ?? actual.fechaInicio
  const fechaCierre = body.fechaCierre ?? actual.fechaCierre
  const fechasCambian = fechaInicio !== actual.fechaInicio || fechaCierre !== actual.fechaCierre
  if ((mueve || fechasCambian) && [fechaInicio, fechaCierre].some((f) => f && f < PERIODO_CERRADO_HASTA)) {
    return error(400, "23514", "Las fechas de la actividad caen en un periodo cerrado; elige fechas de un periodo abierto.")
  }
  if (!mueve) return null
  const unidad = unidadesTematicasDb.find((u) => u.id === fkTunidad)
  if (!unidad) return error(404, "P0002", "Unidad temática no encontrada.")
  if (unidad.enunciadosDba.length > 0 && (body.evidenciasIds ?? []).length === 0) {
    return error(400, "22023", "Debes marcar al menos una evidencia de la unidad temática para asociarle la actividad.")
  }
  return null
}

function sincronizarUnidadDeActividad(actividadId: number) {
  const actividad = planeadorDb.find((row) => row.id === actividadId)
  if (!actividad) return
  const unidad = unidadesTematicasDb.find((u) => u.actividades.some((a) => a.actividadId === actividadId))
  actividad.unidad = unidad ? { id: unidad.id, nombre: unidad.nombre } : { id: 0, nombre: "" }
}

const UNIDAD_DETAIL_URL = "/api/eval-col/planeador/unidades/:id"
const UNIDAD_CRITERIO_CREATE_URL = "/api/eval-col/planeador/unidades/:id/criterios"
const UNIDAD_CRITERIO_URL = "/api/eval-col/planeador/unidades/criterios/:id"

// QA 71 (paridad con sso fn_unidad_assert_criterio_propietario): el docente
// puro solo edita/elimina los criterios que creó; los directivos, todos. Sin
// token (tests de handlers en node) no hay a quién restringir.
function usuarioCriterioMock(request: Request) {
  const token = request.headers.get("Authorization")?.replace(/^Bearer /i, "") ?? ""
  return findUserByToken(token)
}
function esDocentePuroMock(roles: string[]) {
  return roles.includes("CEVAL-DOCENTE") && !roles.some((r) => /ADMIN|COORDINADOR|RECTOR/.test(r))
}
function puedeGestionarCriterioMock(request: Request, criterioId: number) {
  const user = usuarioCriterioMock(request)
  if (!user || !esDocentePuroMock(user.roles ?? [])) return true
  return criterioAutorDb.get(criterioId) === user.email
}
function autorCriterioMock(criterioId: number) {
  const email = criterioAutorDb.get(criterioId)
  if (!email) return AUTOR_CRITERIO_SEED
  return findUserByEmail(email)?.name ?? email
}
function rechazoCriterioAjeno(criterioId: number, descripcion: string) {
  return HttpResponse.json(
    {
      code: "42501",
      message: `El criterio "${descripcion}" lo creó ${autorCriterioMock(criterioId)}: puede usarlo, pero solo su autor lo edita o elimina`,
    },
    { status: 403 },
  )
}
const UNIDAD_VALORACIONES_URL = "/api/eval-col/planeador/unidades/:id/valoraciones"

/**
 * Interruptores del mock para reproducir el rechazo real de "Agregar
 * criterio" (INVALID_VALUE "La escala de valoración … no tiene niveles
 * activos") sin backend. Se activan desde la consola del navegador:
 *   localStorage.setItem("mock:escala-sin-niveles", "1")   // GET valoraciones → [] y POST → 400
 *   localStorage.setItem("mock:criterio-invalid-value", "1") // solo el POST → 400
 * Los handlers de MSW corren en la página, así que leen el localStorage de la app.
 */
function mockFlag(nombre: string): boolean {
  try {
    return globalThis.localStorage?.getItem(nombre) === "1"
  } catch {
    return false
  }
}
const ESCALA_SIN_NIVELES_ERROR = {
  code: "INVALID_VALUE",
  message: "La escala de valoración \"Básica primaria\" no tiene niveles activos",
}
const UNIDAD_REFERENTE_URL = "/api/eval-col/planeador/unidades/:id/referente"
const UNIDAD_CONFIGURACION_ACTIVIDAD_URL =
  "/api/eval-col/planeador/unidades/:id/configuracion-actividad"
const REFERENTE_CURRICULAR_URL = "/api/eval-col/planeador/referente-curricular"
const UNIDAD_ACTIVIDADES_VINCULADAS_URL = "/api/eval-col/planeador/unidades/:id/actividades"
const UNIDAD_ACTIVIDADES_DISPONIBLES_URL =
  "/api/eval-col/planeador/unidades/:id/actividades-disponibles"
const UNIDAD_ACTIVIDAD_LINK_URL =
  "/api/eval-col/planeador/unidades/:id/actividades/:actividadId"
const UNIDAD_ACTIVIDAD_UNLINK_URL = "/api/eval-col/planeador/unidades/actividades/:actividadId"
const UNIDAD_ACTIVIDAD_PONDERACION_URL =
  "/api/eval-col/planeador/unidades/actividades/:actividadId/ponderacion"
const UNIDAD_CREATE_URL = "/api/eval-col/planeador/unidades"
const UNIDAD_UPDATE_URL = "/api/eval-col/planeador/unidades/:id"
const UNIDAD_DELETE_URL = "/api/eval-col/planeador/unidades/:id"
const UNIDAD_COLEGAS_URL = "/api/eval-col/planeador/unidades/:id/colegas"
const UNIDAD_PROPIETARIO_URL = "/api/eval-col/planeador/unidades/:id/propietario"
const SEDES_OPCIONES_URL = "/api/eval-col/planeador/sedes/opciones"
const ROTULO_ACTIVIDAD_URL = "/api/eval-col/planeador/rotulo-actividad"

/**
 * Recorta `rows` según `?size=`/`?offset=` de la query string (el contrato
 * real los exige explícitos — devuelve 500 si faltan; acá, al ser mock, se
 * usa el total como default en vez de fallar). Devuelve también el sobre de
 * paginación (`pageCount`/`totalCount`) que ya espera `evalCol.getRows`.
 */
function paginate<T>(rows: T[], url: URL) {
  const total = rows.length
  const size = Number(url.searchParams.get("size") ?? total) || total || 1
  const offset = Number(url.searchParams.get("offset") ?? 0) || 0
  return {
    rows: rows.slice(offset, offset + size),
    pageCount: Math.max(1, Math.ceil(total / size)),
    totalCount: total,
  }
}

/** Ventana `[inicio, cierre]` (`yyyy-MM-dd`) de una fila con actividad
 *  propia, o de una unidad (derivada del min/max de sus actividades
 *  vinculadas — igual que el backend real, que no guarda fechas propias en
 *  la unidad). `null` cuando no hay ventana que evaluar (unidad sin
 *  actividades vinculadas). */
interface Ventana {
  inicio: string
  cierre: string
}

function estaVigente(ventana: Ventana | null, dia: string): boolean {
  return ventana != null && ventana.inicio <= dia && ventana.cierre >= dia
}

/** Día ocupado (alguna `ventana` lo cubre) más cercano a `desde`, saltando
 *  los vacíos, en la dirección pedida — mismo contrato que `dia_anterior`/
 *  `dia_siguiente` del backend real. Acota la búsqueda a ~2 años para no
 *  loopear para siempre si no queda ninguno de ese lado. */
function diaOcupadoCercano(
  ventanas: (Ventana | null)[],
  desde: string,
  direccion: 1 | -1,
): string | null {
  const base = parseLocalDate(desde)
  if (!base) return null
  for (let i = 1; i <= 730; i++) {
    const candidato = new Date(base)
    candidato.setDate(candidato.getDate() + i * direccion)
    const candidatoStr = toDateOnly(candidato)
    if (ventanas.some((v) => estaVigente(v, candidatoStr))) return candidatoStr
  }
  return null
}

/**
 * Paginado por "día activo" (`?dia=`, colecciones Postman `planeador-unidad`
 * 2.1 y `planeador-actividad` 4.1/8.3): filtra `rows` a las vigentes ese día
 * y calcula `dia_anterior`/`dia_siguiente`. Sin `dia`, no filtra y deja los
 * tres campos en `null` — mismo contrato que el real ("nada cambia").
 */
function filtrarPorDiaActivo<T>(
  rows: T[],
  ventanaDe: (row: T) => Ventana | null,
  dia: string | null,
): { rows: T[]; dia: string | null; diaAnterior: string | null; diaSiguiente: string | null } {
  if (!dia) return { rows, dia: null, diaAnterior: null, diaSiguiente: null }
  const ventanas = rows.map(ventanaDe)
  return {
    rows: rows.filter((_row, i) => estaVigente(ventanas[i]!, dia)),
    dia,
    diaAnterior: diaOcupadoCercano(ventanas, dia, -1),
    diaSiguiente: diaOcupadoCercano(ventanas, dia, 1),
  }
}

/**
 * `Actividad` (mock) → `ActividadExportada` (formato de intercambio real).
 * No es una traducción exhaustiva de cada campo del ejemplo capturado en la
 * colección Postman —el mock no diferencia rúbrica/cotejo/escala con la
 * misma fidelidad que el backend real—, alcanza para poder probar el
 * roundtrip exportar → importar en modo mock.
 */
function toActividadExportada(actividad: Actividad): ActividadExportada {
  const instrumentoLower = actividad.instrumento?.toLowerCase() ?? ""
  const esRubrica = instrumentoLower.includes("rúbrica") || instrumentoLower.includes("rubrica")
  const esCotejo = instrumentoLower.includes("cotejo")
  const esEscala = instrumentoLower.includes("escala")

  const exportada: ActividadExportada = {
    tipo: actividad.tipo,
    grado: actividad.grado,
    grupo: actividad.grupo,
    creado: new Date().toISOString(),
    nombre: actividad.nombre,
    semana: actividad.semana,
    unidad: actividad.unidad.nombre || null,
    duracion: actividad.duracionEstimada,
    recursos: actividad.recursos.map((recurso) => ({
      url: recurso.url,
      origen: "url",
      descripcion: recurso.descripcion,
    })),
    modalidad: actividad.modalidad,
    asignatura: actividad.asignatura,
    evaluativa: actividad.esEvaluativa ? "Si" : "No",
    materiales: actividad.materiales,
    descripcion: actividad.observaciones,
    instrumento: actividad.instrumento,
    adaptaciones: actividad.adaptaciones,
    fecha_inicio: actividad.fechaInicio,
    fecha_entrega: actividad.fechaCierre,
    observaciones: actividad.observaciones,
    tipo_evidencia: actividad.tipoEvidencia,
    genera_evidencias: actividad.generaEvidencias ? "Si" : "No",
    requiere_validacion: actividad.requiereValidacion ? "Si" : "No",
    _identificadores: {
      pkTactividad: actividad.id,
      ...(actividad.unidad.id !== 0 ? { pkTunidad: actividad.unidad.id } : {}),
    },
  }

  if (actividad.esEvaluativa) exportada.ponderacion = actividad.ponderacion

  if (esRubrica) {
    exportada.rubrica = actividad.rubrica.criterios.map((criterio) => ({
      nombre: criterio.nombre,
      niveles: [
        ...criterio.niveles.map((nivel) => ({
          nombre: nivel.nombre,
          descriptor: nivel.descripcion,
          ponderacion: nivel.ponderacion ?? 0,
        })),
        {
          nombre: "Excelente",
          descriptor: criterio.excelente,
          ponderacion: criterio.excelentePonderacion ?? 100,
        },
      ],
    }))
  } else if (esCotejo) {
    exportada.cotejo = actividad.listaCotejo.items.map((item) => item.descripcion)
  } else if (esEscala) {
    const esNumerica = actividad.escalaValoracion.tipo === "Numérica"
    exportada.escala = actividad.escalaValoracion.criterios.map((criterio) =>
      esNumerica
        ? {
            nombre: criterio.nombre,
            minimo: criterio.valorMinimo,
            maximo: criterio.valorMaximo,
            interpretacion: criterio.interpretacion,
          }
        : {
            nombre: criterio.nombre,
            niveles: criterio.niveles.map((nivel) => ({
              nombre: nivel.nombre,
              descriptor: nivel.descripcion,
              ponderacion: nivel.ponderacion ?? 0,
            })),
          },
    )
  }

  if (actividad.unidad.id !== 0) {
    exportada.unidad_meta = {
      nombre: actividad.unidad.nombre,
      objetivos: actividad.objetivos,
      contenidos: actividad.contenidos,
      descripcion: actividad.descripcionUnidad,
    }
  }

  return exportada
}

/**
 * Arma una `Actividad` completa con defaults vacíos para todos los campos
 * que el formato de intercambio no trae (recursos/rúbrica/adaptaciones de
 * detalle) — el importar real solo exige lo mínimo para crearla; el resto
 * queda como el form los inicializaría para una actividad nueva.
 */
function actividadFromImportRow(raw: Record<string, unknown>, id: number): Actividad {
  const nombre = String(raw.nombre ?? `Actividad ${id}`)
  const esEvaluativa = raw.evaluativa === "Si" || raw.evaluativa === "Sí"
  return {
    id,
    nombre,
    tipo: String(raw.tipo ?? ""),
    esRecuperacion: false,
    recuperacionDestino: "",
    recuperacionActividadId: undefined,
    recuperacionTipoAplicacion: "",
    recuperacionTipoCalculo: "",
    recuperacionValorPonderacion: undefined,
    unidad: { id: 0, nombre: String(raw.unidad ?? "") },
    evidenciasIds: [],
    criteriosUnidadIds: [],
    matriculasIds: [],
    asignarTodoElGrupo: true,
    asignatura: String(raw.asignatura ?? ""),
    grado: String(raw.grado ?? ""),
    grupo: String(raw.grupo ?? ""),
    fechaInicio: String(raw.fecha_inicio ?? ""),
    fechaCierre: String(raw.fecha_entrega ?? ""),
    status: "programada",
    evaluados: 0,
    totalEstudiantes: 0,
    materiales: String(raw.materiales ?? ""),
    recursos: [],
    duracionEstimada: String(raw.duracion ?? ""),
    semana: String(raw.semana ?? ""),
    modalidad: (raw.modalidad as Actividad["modalidad"]) ?? "Presencial",
    esEvaluativa,
    instrumento: String(raw.instrumento ?? ""),
    ponderacion: esEvaluativa ? Number(raw.ponderacion ?? 0) : 0,
    generaEvidencias: raw.genera_evidencias === "Si" || raw.genera_evidencias === "Sí",
    tipoEvidencia: String(raw.tipo_evidencia ?? ""),
    requiereValidacion: raw.requiere_validacion === "Si" || raw.requiere_validacion === "Sí",
    observaciones: String(raw.observaciones ?? raw.descripcion ?? ""),
    contenidos: [],
    objetivos: [],
    descripcionUnidad: [],
    rubrica: { id: 0, criterios: [] },
    listaCotejo: { id: 0, items: [] },
    escalaValoracion: {
      id: 0,
      tipo: "Cualitativa",
      criterios: [],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
    adaptaciones: [],
  }
}

export const planeadorHandlers = [
  // Listado: el cliente (`evalCol.getRows`) desenvuelve el sobre `{rows: [...]}`.
  // Paginado por `size`/`offset`, igual que `GET /planeador/actividades` real.
  http.get(ACTIVIDAD_LIST_URL, async ({ request }) => {
    await delay(150)
    const page = paginate(planeadorDb, new URL(request.url))
    return HttpResponse.json(page)
  }),

  // Stats del docente (cards de resumen). Contadores sobre TODO
  // `planeadorDb`, no sobre lo que devuelva `/mias` filtrado — mismo
  // criterio que el real: el universo no cambia con el buscador de abajo.
  // Sí respeta `?grado_asignatura_pares=` (pestaña de Rótulo de Ejecución
  // activa, mismo criterio que `ACTIVIDAD_MIAS_URL`/`ACTIVIDAD_CALENDARIO_URL`).
  http.get(ACTIVIDAD_STATS_URL, async ({ request }) => {
    await delay(150)
    const url = new URL(request.url)
    const paresParam = url.searchParams.get("grado_asignatura_pares")
    const pares = paresParam
      ? paresParam.split(",").map((par) => {
          const [gradoStr, asignaturaStr] = par.split(":")
          return { grado: Number(gradoStr), asignatura: asignaturaStr ? Number(asignaturaStr) : null }
        })
      : null
    const counts = { programadas: 0, pending: 0, in_progress: 0, completed: 0, cancelled: 0, asistencias_pendientes: 0 }
    for (const row of planeadorDb) {
      if (
        pares &&
        !pares.some(
          (p) =>
            p.grado === gradoIdMock(row.grado) &&
            (p.asignatura == null || p.asignatura === asignaturaIdMock(row.asignatura)),
        )
      ) {
        continue
      }
      if (row.status === "programada") counts.programadas++
      else if (row.status === "por-calificar") counts.pending++
      else if (row.status === "en-curso") counts.in_progress++
      else if (row.status === "completada") counts.completed++
      else if (row.status === "retrasada") counts.cancelled++
    }
    return HttpResponse.json({ rows: [counts] })
  }),

  // Calendario mensual: filtra por solapamiento `[fechaInicio, fechaCierre]`
  // contra `[fecha_desde, fecha_hasta]` (comparación lexicográfica, ambas
  // `yyyy-MM-dd`) y resuelve `fecha` como día de anclaje — el inicio si cae
  // dentro del rango pedido, si no el propio `fecha_desde` (la actividad ya
  // venía abierta de un mes anterior).
  http.get(ACTIVIDAD_CALENDARIO_URL, async ({ request }) => {
    await delay(150)
    const url = new URL(request.url)
    const fechaDesde = url.searchParams.get("fecha_desde") ?? ""
    const fechaHasta = url.searchParams.get("fecha_hasta") ?? ""
    // `?grado_asignatura_pares=` — misma pestaña de Rótulo de Ejecución que
    // ya filtra `ACTIVIDAD_MIAS_URL` más abajo: sin esto la grilla mensual
    // mezclaba actividades de todos los rótulos del docente en el mismo mes.
    const paresParam = url.searchParams.get("grado_asignatura_pares")
    const pares = paresParam
      ? paresParam.split(",").map((par) => {
          const [gradoStr, asignaturaStr] = par.split(":")
          return { grado: Number(gradoStr), asignatura: asignaturaStr ? Number(asignaturaStr) : null }
        })
      : null
    const rows = planeadorDb
      .filter((row) => row.fechaInicio <= fechaHasta && row.fechaCierre >= fechaDesde)
      .filter(
        (row) =>
          !pares ||
          pares.some(
            (p) =>
              p.grado === gradoIdMock(row.grado) &&
              (p.asignatura == null || p.asignatura === asignaturaIdMock(row.asignatura)),
          ),
      )
      .map((row) => ({
        fecha: row.fechaInicio >= fechaDesde ? row.fechaInicio : fechaDesde,
        fecha_inicio: row.fechaInicio,
        fecha_cierre: row.fechaCierre,
        pk_tactividad: row.id,
        titulo: row.nombre,
        grupo: row.grupo,
        asignatura: row.asignatura,
        area: null,
        estado: statusToEstadoDerivado(row.status),
        grado_grupo: gradoGrupoMock(row.grado, row.grupo),
      }))
    return HttpResponse.json({ rows })
  }),

  // Listado del docente para el rail izquierdo: `search` filtra por
  // nombre/asignatura/grupo, `estados` es una lista separada por coma de
  // estados DERIVADOS (`PENDIENTE_POR_EVALUAR`, …) — se traduce de vuelta a
  // `ActividadStatus` para filtrar `planeadorDb`, que guarda el status en
  // el formato del front.
  http.get(ACTIVIDAD_MIAS_URL, async ({ request }) => {
    await delay(150)
    const url = new URL(request.url)
    const search = (url.searchParams.get("search") ?? "").trim().toLowerCase()
    const estadosParam = url.searchParams.get("estados")
    const estadosDerivados = estadosParam ? estadosParam.split(",") : null
    const dia = url.searchParams.get("dia")
    // `?grado_asignatura_pares=` — pestaña de Rótulo de Ejecución activa
    // (`ACTIVIDAD_TABS_URL` más abajo). CSV de "grado:asignatura" (asignatura
    // vacío = comodín), NO JSON: mismo contrato que sso V526/V527 — un
    // parámetro de query string de un GET siempre llega como string al
    // binder real, nunca como objeto/arreglo (ver `paresToQueryParam`).
    const paresParam = url.searchParams.get("grado_asignatura_pares")
    const pares = paresParam
      ? paresParam.split(",").map((par) => {
          const [gradoStr, asignaturaStr] = par.split(":")
          return { grado: Number(gradoStr), asignatura: asignaturaStr ? Number(asignaturaStr) : null }
        })
      : null

    const filtered = planeadorDb.filter((row) => {
      if (estadosDerivados && !estadosDerivados.includes(statusToEstadoDerivado(row.status))) {
        return false
      }
      if (
        pares &&
        !pares.some(
          (p) =>
            p.grado === gradoIdMock(row.grado) &&
            (p.asignatura == null || p.asignatura === asignaturaIdMock(row.asignatura)),
        )
      ) {
        return false
      }
      if (!search) return true
      return [row.nombre, row.asignatura, row.grupo, row.tipo]
        .join(" ")
        .toLowerCase()
        .includes(search)
    })

    const porDia = filtrarPorDiaActivo(
      filtered,
      (row) => ({ inicio: row.fechaInicio, cierre: row.fechaCierre }),
      dia,
    )

    const page = paginate(porDia.rows, url)
    // Día vacío: una sola fila centinela con todo en `null` salvo la
    // navegación — mismo contrato que el real (ver `use-actividades-mias-
    // query.ts`, que la reconoce por `pk_tactividad === null`).
    if (dia && page.rows.length === 0) {
      return HttpResponse.json({
        rows: [
          {
            pk_tactividad: null,
            titulo: null,
            estado: null,
            fecha_inicio: null,
            fecha_cierre: null,
            asignatura: null,
            grupo: null,
            unidad: null,
            instrumento_evaluacion: null,
            ponderacion: null,
            es_evaluativa: null,
            estudiantes_asignados: null,
            estudiantes_evaluados: null,
            total_count: 0,
            dia: porDia.dia,
            dia_anterior: porDia.diaAnterior,
            dia_siguiente: porDia.diaSiguiente,
          },
        ],
      })
    }

    const rows = page.rows.map((row) => ({
      pk_tactividad: row.id,
      titulo: row.nombre,
      estado: statusToEstadoDerivado(row.status),
      fecha_inicio: row.fechaInicio,
      fecha_cierre: row.fechaCierre,
      asignatura: row.asignatura,
      grado: row.grado,
      grado_codigo: null,
      grado_grupo: gradoGrupoMock(row.grado, row.grupo),
      fk_tgrado: gradoIdMock(row.grado),
      rotulo_ejecucion: rotuloEjecucionMock(row.grado),
      grupo: row.grupo,
      unidad: row.unidad.nombre || null,
      instrumento_evaluacion: row.instrumento,
      ponderacion: row.ponderacion,
      es_evaluativa: row.esEvaluativa ? "S" : "N",
      es_recuperacion: row.esRecuperacion ? "S" : "N",
      estudiantes_asignados: row.totalEstudiantes,
      estudiantes_evaluados: row.evaluados,
      ...editableFila(row.id),
      total_count: page.totalCount,
      dia: porDia.dia,
      dia_anterior: porDia.diaAnterior,
      dia_siguiente: porDia.diaSiguiente,
    }))
    return HttpResponse.json({ rows })
  }),

  // Pestañas de "Actividades" por Rótulo de Ejecución (sso V525) — agrupa
  // por PAR (grado, asignatura), no por grado solo: ver `rotuloEjecucionMock`.
  http.get(ACTIVIDAD_TABS_URL, async () => {
    await delay(120)
    const porRotulo = new Map<
      string,
      { grados: Map<number, string>; asignaturas: Map<number, string>; pares: Map<string, { grado: number; asignatura: number | null }> }
    >()
    for (const actividad of planeadorDb) {
      const rotulo = rotuloEjecucionMock(actividad.grado)
      const entry = porRotulo.get(rotulo) ?? { grados: new Map(), asignaturas: new Map(), pares: new Map() }
      const gradoId = gradoIdMock(actividad.grado)
      const asignaturaId = asignaturaIdMock(actividad.asignatura)
      entry.grados.set(gradoId, actividad.grado)
      entry.asignaturas.set(asignaturaId, actividad.asignatura)
      entry.pares.set(`${gradoId}:${asignaturaId}`, { grado: gradoId, asignatura: asignaturaId })
      porRotulo.set(rotulo, entry)
    }
    const rows = Array.from(porRotulo.entries()).map(([rotulo, { grados, asignaturas, pares }]) => ({
      rotulo_ejecucion: rotulo,
      pk_referente_curricular: hashString(`referente-rotulo-${rotulo}`) % 1000000,
      grados: Array.from(grados, ([pk, nombre]) => ({ pk, nombre })),
      asignaturas: Array.from(asignaturas, ([pk, nombre]) => ({ pk, nombre })),
      grado_asignatura_pares: Array.from(pares.values()),
    }))
    return HttpResponse.json({ rows })
  }),

  // `GET /planeador/estudiantes?GRUPO=` (`fn_planeador_estudiantes_
  // candidatos_listar`, V422) — endpoint oficial que reemplaza al propio
  // `/planeador/actividades/estudiantes-grupo` que nunca se mergeó. Reusa
  // `buildEstudiantes` (mismo generador determinista que ya usa
  // `getCalificacionesByActividad`) con un grado/grupo sintético a partir
  // del `grupoId` — el mock no modela una tabla `TMATRICULA` real, así que
  // no hay de dónde sacar el grado/grupo "de verdad" del grupo pedido.
  http.get(PLANEADOR_ESTUDIANTES_URL, async ({ request }) => {
    await delay(150)
    const url = new URL(request.url)
    const grupoId = Number(url.searchParams.get("GRUPO"))
    if (!grupoId) {
      return HttpResponse.json({ message: "GRUPO es obligatorio" }, { status: 400 })
    }
    const estudiantes = buildEstudiantes(String(grupoId % 12), String(Math.floor(grupoId / 12) % 5))
    const rows = estudiantes.map((e) => ({
      pk_tmatricula: grupoId * 1000 + e.id,
      fk_testudiante: grupoId * 1000 + e.id,
      estudiante: `${e.nombres} ${e.apellidos}`,
      fk_tgrupo: grupoId,
      grupo: `Grupo ${grupoId}`,
      asignado: false,
      pk_tactividad_estudiante: null,
      total_count: estudiantes.length,
    }))
    return HttpResponse.json({ rows })
  }),

  // Registrada antes que `ACTIVIDAD_DETAIL_URL` (`:id`) por el mismo motivo
  // que `ACTIVIDAD_ESTUDIANTES_GRUPO_URL`. Ventana sintética pero plausible:
  // hoy±ventana del "periodo académico", días hábiles lunes a viernes — el
  // mock no modela `TPERIODO_ACADEMICO`/horario real, solo sirve para probar
  // que el front bloquea fechas/duración fuera de rango en vez de esperar
  // el 22023 de guardar.
  http.get(ACTIVIDAD_CONFIGURACION_CONTEXTO_URL, async ({ request }) => {
    await delay(150)
    const url = new URL(request.url)
    if (!url.searchParams.get("GRUPO") || !url.searchParams.get("ASIGNATURA")) {
      return HttpResponse.json({ message: "GRUPO y ASIGNATURA son obligatorios" }, { status: 400 })
    }
    const hoy = new Date()
    const min = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1)
    const max = new Date(hoy.getFullYear(), hoy.getMonth() + 4, 0)
    // El backend real numera domingo = 1 (1-7), no domingo = 0 como
    // `Date.getDay()` — confirmado por la propia respuesta real, que trae
    // `intensidadHoraria.diasHabiles` con nombre: `valor: 2` viene
    // etiquetado "Lunes". El mock tiene que reproducir esa misma numeración
    // (no la de `Date.getDay()`) para ejercitar de verdad la conversión que
    // hace `toDiaSemanaJs` en `use-programacion-actividad-query.ts` — lunes
    // a viernes acá es `[2, 3, 4, 5, 6]`, no `[1, 2, 3, 4, 5]`.
    const diasHabiles = [2, 3, 4, 5, 6]
    const rangoFecha = {
      min: min.toISOString().slice(0, 10),
      max: max.toISOString().slice(0, 10),
      diasHabiles,
      motivo: null,
    }
    // `ES_SUMATIVO` gatea `campos_disponibles.recuperacion`/`.ponderacion`
    // igual que en `UNIDAD_CONFIGURACION_ACTIVIDAD_URL` — acá no hay unidad
    // de la que leer `enfoquePedagogico`, así que se asume Evaluativo (el
    // caso común de una actividad sin unidad, ver `useRecuperacionAutoFill`
    // en `form-editar-actividad.tsx`, que es lo que ejercita este endpoint
    // en mock).
    const esEvaluativa = url.searchParams.get("ES_SUMATIVO") === "S"
    // Solo se calcula con `?RECUPERAR=S` — mismo contrato que el real:
    // `null` en cualquier otra consulta, no `[]` (`defaultRecuperacionCampoDisponible`
    // ya cubre ese default). Mismas cuatro reglas que filtra el backend real
    // (guía `planeador-recuperacion-actividad`, paso 2): sumativa, no es
    // ella misma una recuperación, y sin otra recuperación activa
    // apuntándole — "activa" no hace falta chequearla aparte: este mock
    // borra de verdad (splice) en vez de marcar inactivo, así que cualquier
    // fila presente en `planeadorDb` ya está activa.
    const grupoIdParam = Number(url.searchParams.get("GRUPO"))
    const asignaturaIdParam = Number(url.searchParams.get("ASIGNATURA"))
    const actividadesRecuperables =
      url.searchParams.get("RECUPERAR") === "S"
        ? planeadorDb
            .filter(
              (row) =>
                grupoIdDe(row.grado, row.grupo) === grupoIdParam &&
                asignaturaIdMock(row.asignatura) === asignaturaIdParam &&
                row.esEvaluativa &&
                !row.esRecuperacion &&
                !planeadorDb.some(
                  (otra) =>
                    otra.esRecuperacion &&
                    otra.recuperacionDestino === "ACTIVIDAD" &&
                    otra.recuperacionActividadId === row.id,
                ),
            )
            .map((row) => ({
              pk: row.id,
              titulo: row.nombre,
              fkTgrupo: grupoIdParam,
              fkTunidad: row.unidad.id || null,
              unidad: row.unidad.nombre || null,
              fechaInicio: row.fechaInicio,
              fechaCierre: row.fechaCierre,
              estudiantesAsignados: row.totalEstudiantes,
            }))
        : null
    return HttpResponse.json({
      rows: [
        {
          configuracion: {
            programacion: {
              periodoAcademico: {
                pk: 1,
                nombre: "Año escolar 2026",
                fechaInicio: rangoFecha.min,
                fechaFin: rangoFecha.max,
                semanas: 20,
              },
              intensidadHoraria: {
                bloquesPorSemana: 4,
                diasHabiles: diasHabiles.map((valor) => ({
                  valor,
                  nombre: ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"][valor - 1],
                })),
              },
              fechaInicio: rangoFecha,
              fechaCierre: rangoFecha,
              semanaCronograma: { min: 1, max: 20, motivo: null },
              duracionEstimada: { min: 1, max: 76, unidad: "BLOQUES", motivo: null },
            },
            // Mismo `campos_disponibles` que `UNIDAD_CONFIGURACION_ACTIVIDAD_URL`
            // más abajo — acá simplificado (sin unidad, no hay
            // criterio/ponderación reales que ofrecer) porque lo único que
            // este endpoint necesita alimentar en mock es "Es una
            // recuperación" (`RecuperacionSection`) para una actividad SIN
            // unidad (`useConfiguracionContextoActividadQuery`).
            campos_disponibles: {
              criterio: {
                visible: false,
                requerido: false,
                motivo: "Los criterios pertenecen a la rúbrica de una unidad; la actividad aún no tiene unidad.",
              },
              evaluacion: {
                visible: esEvaluativa,
                requerido: esEvaluativa,
                motivo: esEvaluativa
                  ? "La actividad es sumativa: hace falta un instrumento de evaluación."
                  : "La actividad no es sumativa: no hace falta instrumento.",
                // V479: sin unidad el referente sale de (grado, asignatura) y la lista es la misma.
                instrumentosPermitidos: instrumentosPermitidosMock(),
              },
              ponderacion: {
                visible: false,
                requerido: false,
                modo: null,
                motivo: "La actividad aún no pertenece a una unidad; la ponderación la define el método de cálculo de la unidad.",
              },
              recuperacion: {
                visible: esEvaluativa,
                requerido: false,
                motivo: esEvaluativa
                  ? "Opcional: la actividad puede registrarse como recuperación de otra actividad o de la nota final."
                  : "La actividad no es sumativa: no hay nota que recuperar.",
                catalogos: {
                  destino: [
                    { pk: 61001, valor: "ACTIVIDAD", nombre: "Una actividad" },
                    { pk: 61002, valor: "NOTA_FINAL", nombre: "La nota final" },
                  ],
                  tipoAplicacion: [
                    { pk: 61011, valor: "COMPUTAR", nombre: "Computar con la nota anterior" },
                    { pk: 61012, valor: "REEMPLAZAR", nombre: "Reemplazar la nota actual" },
                  ],
                  tipoCalculo: [
                    { pk: 61021, valor: "PROMEDIADO", nombre: "Promediado" },
                    { pk: 61022, valor: "PONDERADO", nombre: "Ponderado" },
                  ],
                },
                reglas: {
                  actividadRecuperarRequeridaSi: "destino = ACTIVIDAD",
                  valorPonderacionRequeridoSi: "tipoCalculo = PONDERADO",
                  valorPonderacionRango: { min: 0, max: 100 },
                },
                actividadesRecuperables,
              },
            },
          },
        },
      ],
    })
  }),

  // Detalle: id desconocido → 404 con mensaje. El cliente espera el sobre
  // `{rows: [actividad]}` para mantener paridad con `evalCol.getRows` aunque
  // solo traiga una fila.
  http.get(ACTIVIDAD_DETAIL_URL, async ({ params }) => {
    await delay(120)
    const id = Number(params.id)
    const found = planeadorDb.find((row) => row.id === id)
    if (!found) {
      return HttpResponse.json(
        { message: "Actividad no encontrada." },
        { status: 404 },
      )
    }
    // Regla 37: el detalle real trae `motivo_no_editable`; el mock devuelve
    // el modelo del front, así que va ya como `motivoNoEditable`.
    return HttpResponse.json({
      rows: [{ ...found, motivoNoEditable: motivoNoEditableMock(id), version: versionDe("actividad", id) }],
    })
  }),

  // Edición parcial de la actividad — el mock, a diferencia del real, no
  // hace merge campo por campo: reemplaza con lo que mandó el form entero
  // (que ya trae la actividad completa, editada), mismo criterio que
  // `updateUnidadInfoGeneral`.
  http.put(ACTIVIDAD_DETAIL_URL, async ({ params, request }) => {
    await delay(250)
    const id = Number(params.id)
    const index = planeadorDb.findIndex((row) => row.id === id)
    if (index === -1) {
      return HttpResponse.json({ message: "Actividad no encontrada." }, { status: 404 })
    }
    const bloqueo = rechazoNoEditable(id)
    if (bloqueo) return bloqueo
    const { BASE_VERSION, FK_TUNIDAD, DESVINCULAR_UNIDAD, ...body } = (await request.json()) as Actividad & {
      NOTA_MAXIMA?: number
      BASE_VERSION?: number
      FK_TUNIDAD?: number
      DESVINCULAR_UNIDAD?: boolean
    }
    const conflicto = conflictoDeVersion("actividad", id, BASE_VERSION, { titulo: planeadorDb[index]!.nombre })
    if (conflicto) return HttpResponse.json(conflicto, { status: 409 })
    // QA 73: la unidad viaja en este mismo PUT (`FK_TUNIDAD` / `DESVINCULAR_UNIDAD`).
    // Como `fn_actividad_actualizar` (sso V496), TODO se valida antes de
    // escribir: si algo falla, la actividad sigue como estaba (misma unidad,
    // mismas evidencias).
    const rechazo = validarUnidadEnPutActividad(planeadorDb[index]!, body, FK_TUNIDAD, DESVINCULAR_UNIDAD)
    if (rechazo) return rechazo
    if (DESVINCULAR_UNIDAD) {
      unlinkActividadFromUnidad(id)
    } else if (FK_TUNIDAD != null && FK_TUNIDAD !== planeadorDb[index]!.unidad.id) {
      unlinkActividadFromUnidad(id)
      addActividadToUnidad(FK_TUNIDAD, id, body.ponderacion ?? 0)
    }
    // Edición inline del "Puntaje" (columna de la tabla de Actividades de
    // una unidad "Suma de puntos", `useUpdatePuntajeActividadUnidad`): esa
    // mutación reusa este mismo PUT con `{NOTA_MAXIMA}` — el mock replica
    // el espejo, actualizando la copia que vive en `unidadesTematicasDb`
    // (no `planeadorDb`, que es donde cae el resto del body).
    if (body.NOTA_MAXIMA != null) setPuntajeActividadUnidad(id, body.NOTA_MAXIMA)
    planeadorDb[index] = { ...planeadorDb[index], ...body, id }
    sincronizarUnidadDeActividad(id)
    subirVersion("actividad", id)
    return HttpResponse.json({ status: "ok", actividad: planeadorDb[index] })
  }),

  // Agrega UNA evidencia a una actividad ya creada — mismo camino real que
  // documenta la colección Postman `planeador-flujo-unidad-actividad`
  // (nota del paso 7) para cuando no se marcó al crear. No hay endpoint
  // real confirmado para quitar una ya relacionada, así que el mock
  // tampoco lo modela (ver `Actividad.evidenciasIds`).
  http.post(ACTIVIDAD_EVIDENCIAS_URL, async ({ params, request }) => {
    await delay(200)
    const id = Number(params.id)
    const index = planeadorDb.findIndex((row) => row.id === id)
    if (index === -1) {
      return HttpResponse.json({ message: "Actividad no encontrada." }, { status: 404 })
    }
    const bloqueo = rechazoNoEditable(id)
    if (bloqueo) return bloqueo
    const body = (await request.json()) as { FK_REFERENTE_ENUNCIADO: number }
    const actual = planeadorDb[index]!
    if (!actual.evidenciasIds.includes(body.FK_REFERENTE_ENUNCIADO)) {
      actual.evidenciasIds = [...actual.evidenciasIds, body.FK_REFERENTE_ENUNCIADO]
    }
    return HttpResponse.json({ status: "ok" })
  }),

  // Agrega UN criterio de la rúbrica de la UNIDAD a la actividad (colección
  // Postman `planeador-guia-completa`, 4.9). Mismo criterio que el POST de
  // evidencias: no hay endpoint real confirmado para quitar una ya
  // relacionada (ver `Actividad.criteriosUnidadIds`), así que el mock
  // tampoco lo modela.
  http.post(ACTIVIDAD_CRITERIOS_URL, async ({ params, request }) => {
    await delay(200)
    const id = Number(params.id)
    const index = planeadorDb.findIndex((row) => row.id === id)
    if (index === -1) {
      return HttpResponse.json({ message: "Actividad no encontrada." }, { status: 404 })
    }
    const bloqueo = rechazoNoEditable(id)
    if (bloqueo) return bloqueo
    const body = (await request.json()) as { FK_TCRITERIO_UNIDAD: number }
    const actual = planeadorDb[index]!
    if (!actual.criteriosUnidadIds.includes(body.FK_TCRITERIO_UNIDAD)) {
      actual.criteriosUnidadIds = [...actual.criteriosUnidadIds, body.FK_TCRITERIO_UNIDAD]
    }
    return HttpResponse.json({ status: "ok" })
  }),

  // Paso 1 de un material tipo "Archivo": sube UN binario y devuelve su
  // `pk_tarchivo` (V451). El real pasa por `file-service`, que registra el
  // archivo y reemplaza el campo por el id; acá alcanza con acuñar uno y
  // recordar el nombre, que es lo único que el paso 2 pierde.
  http.post(ACTIVIDAD_MATERIAL_ARCHIVO_URL, async ({ params, request }) => {
    await delay(200)
    const bloqueo = rechazoNoEditable(Number(params.id))
    if (bloqueo) return bloqueo
    const form = await request.formData()
    const archivo = form.get("ARCHIVO")
    if (!(archivo instanceof File)) {
      return HttpResponse.json({ message: "Falta el archivo." }, { status: 400 })
    }
    return HttpResponse.json({ fk_tarchivo: registrarArchivoMaterial(archivo) })
  }),

  // Paso 1 de "Adjuntar plantilla (archivo)" en Adaptaciones curriculares
  // (V470): mismo patrón que el paso 1 de materiales de arriba — sube UN
  // binario y devuelve su `pk_tarchivo` (reusa el mismo registro en
  // memoria, no hace falta uno propio).
  http.post(ACTIVIDAD_ADAPTACION_ARCHIVO_URL, async ({ params, request }) => {
    await delay(200)
    const bloqueo = rechazoNoEditable(Number(params.id))
    if (bloqueo) return bloqueo
    const form = await request.formData()
    const archivo = form.get("ARCHIVO")
    if (!(archivo instanceof File)) {
      return HttpResponse.json({ message: "Falta el archivo." }, { status: 400 })
    }
    return HttpResponse.json({ fk_tarchivo: registrarArchivoMaterial(archivo) })
  }),

  // Biblioteca de recursos: los materiales CON ARCHIVO de las demás
  // actividades. El real (`fn_actividad_materiales_reutilizables_listar`)
  // excluye la actividad pedida, filtra por nombre de archivo y pagina del
  // lado del servidor; acá se replica eso mismo sobre la db en memoria.
  //
  // Solo entran los que tienen `archivoId`: un enlace no se "reutiliza", se
  // copia y ya — misma regla que el backend (`m.FK_TARCHIVO IS NOT NULL`).
  http.get(MATERIALES_REUTILIZABLES_URL, async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    // 0 = sin actividad todavia (alta): no hay nada que excluir.
    const id = Number(url.searchParams.get("ACTIVIDAD") ?? 0)
    const search = (url.searchParams.get("SEARCH") ?? "").trim().toLowerCase()
    const pagina = Number(url.searchParams.get("PAGINA") ?? 1)
    const size = Number(url.searchParams.get("SIZE") ?? 18)

    const todos = planeadorDb
      .filter((act) => act.id !== id)
      .flatMap((act) =>
        act.recursos
          .filter((recurso) => recurso.archivoId !== undefined)
          .map((recurso) => ({
            fk_tarchivo: recurso.archivoId!,
            nombre_archivo: nombreArchivoMaterial(recurso.archivoId!),
            peso: 0,
            pk_tactividad_origen: act.id,
            titulo_actividad_origen: act.nombre,
            fk_tlv_tipo_recurso: 0,
            tipo_recurso: "Archivo en PC",
            descripcion: recurso.descripcion,
          })),
      )
      .filter((row) => !search || row.nombre_archivo.toLowerCase().includes(search))

    const desde = Math.max(0, (pagina - 1) * size)
    const pagina_ = todos.slice(desde, desde + size)
    return HttpResponse.json(
      pagina_.map((row) => ({ ...row, total_count: todos.length })),
    )
  }),

  // Nombre y extensión de los archivos de los materiales (V427). El real los
  // saca de `TARCHIVO`; acá, de lo que se subió en esta sesión.
  http.get(ACTIVIDAD_MATERIAL_ARCHIVOS_URL, async ({ params }) => {
    await delay(150)
    const id = Number(params.id)
    const actual = planeadorDb.find((row) => row.id === id)
    if (!actual) {
      return HttpResponse.json({ message: "Actividad no encontrada." }, { status: 404 })
    }
    const filas = actual.recursos
      .filter((recurso) => recurso.archivoId !== undefined)
      .map((recurso, index) => {
        const nombre = nombreArchivoMaterial(recurso.archivoId!)
        return {
          pk_tactividad_material: index + 1,
          fk_tarchivo: recurso.archivoId!,
          nombre,
          extension: nombre.match(/\.([A-Za-z0-9]{2,5})$/)?.[1]?.toLowerCase() ?? null,
          peso: 0,
        }
      })
    return HttpResponse.json(filas)
  }),

  // Token de vista de un archivo. El real lo acuña `file-service` y devuelve
  // una URL firmada de vida corta; acá se responde con el object URL del
  // binario que se subió en esta sesión. Un id que no salga de esta pestaña
  // (los del seed) no tiene bytes: 404, y la vista previa lo dice.
  http.post("*/api/files/view-token/:archivoId", async ({ params }) => {
    await delay(100)
    const url = urlArchivoMaterial(Number(params.archivoId))
    if (!url) {
      return HttpResponse.json({ message: "Archivo no disponible en el mock." }, { status: 404 })
    }
    return HttpResponse.json({ token: "mock", url, expiresIn: 300 })
  }),

  // Reemplazo COMPLETO de los materiales de apoyo (colección Postman
  // `planeador-guia-completa`, 4.7). `MATERIALES` es un campo STRING con el
  // array serializado (regla de los campos JSONB del motor), y cada material
  // trae EXACTAMENTE uno de `url` o `fkTarchivo` — que es lo que valida
  // `fn_actividad_material_reemplazar`.
  //
  // REV — antes esto leía un `multipart/form-data` con partes `archivo_<i>`.
  // Ese contrato no existía en el backend (ver `update-materiales-actividad.ts`):
  // el mock estaba validando una forma que el servidor real rechazaba.
  //
  // El mock no reversa `tipoRecurso` (id numérico) a `Recurso.tipo` (label):
  // decide por si el material trae `fkTarchivo` o `url`, que para reconstruir
  // la lista alcanza.
  http.put(ACTIVIDAD_MATERIALES_URL, async ({ params, request }) => {
    await delay(200)
    const id = Number(params.id)
    const index = planeadorDb.findIndex((row) => row.id === id)
    if (index === -1) {
      return HttpResponse.json({ message: "Actividad no encontrada." }, { status: 404 })
    }
    const bloqueo = rechazoNoEditable(id)
    if (bloqueo) return bloqueo
    const body = (await request.json()) as { MATERIALES?: string }
    const materiales = JSON.parse(String(body.MATERIALES ?? "[]")) as {
      url?: string
      descripcion?: string
      fkTarchivo?: number
    }[]
    const actual = planeadorDb[index]!
    actual.recursos = materiales.map((material, i) => {
      if (material.fkTarchivo !== undefined) {
        const nombre = nombreArchivoMaterial(material.fkTarchivo)
        return {
          id: nextId(actual.recursos.map((r) => r.id)) + i,
          titulo: nombre,
          fuente: nombre,
          tipo: "Archivo",
          archivoId: material.fkTarchivo,
          // El binario ya no está del lado del front: para verlo hay que
          // pedirle al backend un token de vista con este id. Mientras el
          // detalle no devuelva `fkTarchivo`, la url queda vacía igual que
          // en el real.
          url: "",
          descripcion: material.descripcion ?? "",
        }
      }
      return {
        id: nextId(actual.recursos.map((r) => r.id)) + i,
        titulo: material.url ?? "",
        fuente: material.url ?? "",
        tipo: "URL",
        url: material.url ?? "",
        descripcion: material.descripcion ?? "",
      }
    })
    return HttpResponse.json({ status: "ok" })
  }),

  // Reemplazo de adaptaciones curriculares. A diferencia de `.../materiales`
  // (que sí reconstruye `recursos` desde el body — ahí el mock no tenía otra
  // fuente), acá el PUT/POST principal de la actividad YA manda
  // `adaptaciones` completo con fidelidad total (`versionModificadaRef`/
  // `estudiantesIds` incluidos, ver `env.ENABLE_API_MOCKING` en
  // `create-actividad.ts`/`update-actividad.ts`) — reconstruir de vuelta acá
  // desde el body reducido (`tipoAdaptacion`/`descripcion`/
  // `usaVersionModificada`/`aplicaA`, sin esos dos campos) los PERDERÍA.
  // Alcanza con confirmar la operación, igual que el mock de `.../instrumento`.
  http.put(ACTIVIDAD_ADAPTACIONES_URL, async ({ params }) => {
    await delay(200)
    const id = Number(params.id)
    const bloqueo = rechazoNoEditable(id)
    if (bloqueo) return bloqueo
    const found = planeadorDb.find((row) => row.id === id)
    if (!found) {
      return HttpResponse.json({ message: "Actividad no encontrada." }, { status: 404 })
    }
    return HttpResponse.json({ status: "ok" })
  }),

  // Endpoint suelto de "Estudiantes" (`FK_TMATRICULAS[]`/
  // `ASIGNAR_TODO_EL_GRUPO`, ver `set-estudiantes-actividad.ts`) — el mock
  // no modela un padrón real por matrícula, así que solo confirma la
  // operación y actualiza el sentinel `asignarTodoElGrupo`.
  http.put(ACTIVIDAD_ESTUDIANTES_SET_URL, async ({ params, request }) => {
    await delay(200)
    const id = Number(params.id)
    const index = planeadorDb.findIndex((row) => row.id === id)
    if (index === -1) {
      return HttpResponse.json({ message: "Actividad no encontrada." }, { status: 404 })
    }
    const bloqueo = rechazoNoEditable(id)
    if (bloqueo) return bloqueo
    const body = (await request.json()) as { FK_TMATRICULAS?: number[]; ASIGNAR_TODO_EL_GRUPO?: boolean }
    const actual = planeadorDb[index]!
    actual.asignarTodoElGrupo = Boolean(body.ASIGNAR_TODO_EL_GRUPO)
    actual.matriculasIds = body.FK_TMATRICULAS ?? []
    return HttpResponse.json({ status: "ok", total_asignados: actual.matriculasIds.length })
  }),

  // NOTA: `PUT/GET /actividades/:id/instrumento` NO se registra acá — ya
  // existe en `mocks/handlers/planeador/planilla.ts` (`INSTRUMENTO_URL`),
  // que deriva `definicion` de `rubrica`/`listaCotejo`/`escalaValoracion` del
  // propio mock (`instrumentoActividadDe`). Registrar OTRO handler para la
  // misma ruta acá ganaría por orden (`planeadorHandlers` se registra antes
  // que `planeadorPlanillaHandlers` en `mocks/handlers/index.ts`) y dejaría
  // sin efecto al de planilla.

  // Calificaciones de la actividad: una fila por estudiante con asistencia
  // y notas por criterio. Mismo sobre `{rows: [...]}` que el resto, para
  // que `evalCol.getRows` lo desempaquete sin casos especiales.
  http.get(ACTIVIDAD_CALIFICACIONES_URL, async ({ params }) => {
    await delay(120)
    const id = Number(params.id)
    const actividad = planeadorDb.find((row) => row.id === id)
    if (!actividad) {
      return HttpResponse.json(
        { message: "Actividad no encontrada." },
        { status: 404 },
      )
    }
    return HttpResponse.json({
      rows: getCalificacionesByActividad(id, planeadorDb),
    })
  }),

  // Asistencia de la actividad marcada desde el Planeador.
  http.put(ESTUDIANTE_ASISTENCIA_URL, async ({ params, request }) => {
    await delay(120)
    const body = (await request.json()) as { TIPO_ASISTENCIA?: number }
    const estado = body.TIPO_ASISTENCIA === 2 ? "no-asistio" : body.TIPO_ASISTENCIA === 5 ? "llego-tarde" : "asistio"
    const fila = actualizarCalificacionEstudiante(Number(params.id), (c) => ({
      ...c,
      asistencia: { ...c.asistencia, estado },
    }))
    if (!fila) return HttpResponse.json({ message: "Asignación no encontrada." }, { status: 404 })
    return HttpResponse.json({ rows: [{ estado_resultado: fila.estadoResultado }] })
  }),

  // Regla 62: No presentó / Pendiente.
  http.put(ESTUDIANTE_ESTADO_RESULTADO_URL, async ({ params, request }) => {
    await delay(120)
    const body = (await request.json()) as { ESTADO?: string }
    const fila = actualizarCalificacionEstudiante(Number(params.id), (c) => ({
      ...c,
      noPresento: body.ESTADO === "NO_PRESENTO",
    }))
    if (!fila) return HttpResponse.json({ message: "Asignación no encontrada." }, { status: 404 })
    return HttpResponse.json({ rows: [{ estado_resultado: fila.estadoResultado }] })
  }),

  http.get(ACTIVIDAD_REGISTRO_RESUMEN_URL, async ({ params }) => {
    await delay(80)
    const id = Number(params.id)
    if (!planeadorDb.some((row) => row.id === id)) return mensajeError("Actividad no encontrada.", 404)
    return HttpResponse.json({ rows: [registroResumenMock(id, planeadorDb)] })
  }),

  // Con el periodo No calificable no borra: abre solicitud y exige MOTIVO (22023).
  http.patch(ESTUDIANTE_RESULTADO_ELIMINAR_URL, async ({ params, request }) => {
    await delay(120)
    const body = ((await request.json().catch(() => ({}))) ?? {}) as { MOTIVO?: string }
    const id = Number(params.id)
    const encontrada = buscarCalificacionMock(id, planeadorDb)
    if (!encontrada) return mensajeError("Asignación no encontrada.", 404)
    const { fila, actividadId } = encontrada
    if (fila.cursando === false) return mensajeError("El estudiante no está Cursando.")
    if (!fila.registrado) return mensajeError("El estudiante no tiene resultado para eliminar.")
    if (fila.esOrigenRefuerzo) {
      return mensajeError(
        "No se puede eliminar: el resultado es el origen de un Refuerzo vigente.",
        409,
      )
    }
    if (!periodoCalificableMock(actividadId)) {
      const error = validarMotivoMock(body.MOTIVO)
      if (error) return mensajeError(error)
      return HttpResponse.json({
        rows: [{ resultado: { eliminado: false, pendiente_aprobacion: true, pk_solicitud: 9001 } }],
      })
    }
    actualizarCalificacionEstudiante(id, limpiarResultadoMock)
    return HttpResponse.json({
      rows: [{ resultado: { eliminado: true, pendiente_aprobacion: false, pk_solicitud: null } }],
    })
  }),

  http.patch(ACTIVIDAD_RESULTADOS_ELIMINAR_URL, async ({ params, request }) => {
    await delay(150)
    const body = ((await request.json().catch(() => ({}))) ?? {}) as { MOTIVO?: string }
    const id = Number(params.id)
    if (!planeadorDb.some((row) => row.id === id)) return mensajeError("Actividad no encontrada.", 404)
    const filas = getCalificacionesByActividad(id, planeadorDb)
    const excluidosNoCursando = filas.filter((f) => f.cursando === false).length
    const origen = filas.filter((f) => f.esOrigenRefuerzo && f.registrado)
    if (origen.length > 0) {
      return mensajeError(
        `No se puede eliminar: son origen de un Refuerzo vigente: ${origen.map((f) => f.nombres).join(", ")}.`,
        409,
      )
    }
    const eliminables = filas.filter((f) => f.puedeEliminar)
    if (eliminables.length === 0) return mensajeError("No hay resultados para eliminar.")
    if (!periodoCalificableMock(id)) {
      const error = validarMotivoMock(body.MOTIVO)
      if (error) return mensajeError(error)
      return HttpResponse.json({
        rows: [
          {
            resultado: {
              eliminados: 0,
              solicitudes: eliminables.length,
              excluidos_no_cursando: excluidosNoCursando,
              excluidos_pendientes: 0,
            },
          },
        ],
      })
    }
    eliminables.forEach((f) => actualizarCalificacionEstudiante(f.id, limpiarResultadoMock))
    return HttpResponse.json({
      rows: [
        {
          resultado: {
            eliminados: eliminables.length,
            solicitudes: 0,
            excluidos_no_cursando: excluidosNoCursando,
            excluidos_pendientes: 0,
          },
        },
      ],
    })
  }),

  http.post(ACTIVIDAD_COMPLETAR_URL, async ({ params }) => {
    await delay(120)
    const id = Number(params.id)
    if (!planeadorDb.some((row) => row.id === id)) return mensajeError("Actividad no encontrada.", 404)
    const { sinRegistro } = registroResumenMock(id, planeadorDb)
    if (sinRegistro > 0) return mensajeError(`${sinRegistro} estudiantes sin registro`)
    return HttpResponse.json({
      rows: [{ resultado: { completada: true, fecha_calificado: new Date().toISOString().slice(0, 10) } }],
    })
  }),

  http.post(ESTUDIANTE_DUPLICAR_OBSERVACION_URL, async ({ params, request }) => {
    await delay(120)
    const body = (await request.json()) as { ESTUDIANTES?: number[] }
    const origen = buscarCalificacionMock(Number(params.id), planeadorDb)?.fila
    if (!origen) return mensajeError("Asignación no encontrada.", 404)
    if (!origen.observacion) return mensajeError("El estudiante de origen no tiene observación.")
    const destinos = body.ESTUDIANTES ?? []
    const copiados = destinos.filter((d) =>
      actualizarCalificacionEstudiante(d, (c) => ({ ...c, observacion: origen.observacion })),
    ).length
    return HttpResponse.json({ rows: [{ resultado: { copiados } }] })
  }),

  http.post(ACTIVIDAD_ENVIAR_APROBACION_URL, async ({ params }) => {
    await delay(150)
    const id = Number(params.id)
    if (!planeadorDb.some((row) => row.id === id)) return mensajeError("Actividad no encontrada.", 404)
    const sinEnviar = getCalificacionesByActividad(id, planeadorDb).filter((f) => f.estadoAprobacion === "SIN_ENVIAR")
    if (sinEnviar.length === 0) return mensajeError("No hay notas sin enviar.")
    sinEnviar.forEach((f) => actualizarCalificacionEstudiante(f.id, (c) => ({ ...c, estadoAprobacion: "PENDIENTE" })))
    return HttpResponse.json({ rows: [{ resultado: { enviadas: sinEnviar.length } }] })
  }),

  // Unidades temáticas: mismo par listado/detalle y el mismo sobre, para que
  // el cliente las consuma con `evalCol.getRows` sin casos especiales.
  http.get(UNIDAD_LIST_URL, async ({ request }) => {
    await delay(150)
    const url = new URL(request.url)
    const dia = url.searchParams.get("dia")

    // La unidad no tiene fechas propias: se derivan del min/max de sus
    // actividades vinculadas, igual que el backend real (ver el comentario
    // de `Ventana` arriba).
    const ventanaDeUnidad = (unidad: UnidadTematica): Ventana | null => {
      const actividades = unidad.actividades
        .map((a) => planeadorDb.find((p) => p.id === a.actividadId))
        .filter((a): a is Actividad => a != null)
      if (actividades.length === 0) return null
      return {
        inicio: actividades.reduce((min, a) => (a.fechaInicio < min ? a.fechaInicio : min), actividades[0]!.fechaInicio),
        cierre: actividades.reduce((max, a) => (a.fechaCierre > max ? a.fechaCierre : max), actividades[0]!.fechaCierre),
      }
    }

    const porDia = filtrarPorDiaActivo(unidadesTematicasDb, ventanaDeUnidad, dia)
    const page = paginate(porDia.rows, url)

    // Día vacío: misma fila centinela que `/actividades/mias` (ver
    // `use-unidades-query.ts`, que la reconoce por `pk_tunidad === null`).
    if (dia && page.rows.length === 0) {
      return HttpResponse.json({
        rows: [
          {
            pk_tunidad: null,
            total_count: 0,
            dia: porDia.dia,
            dia_anterior: porDia.diaAnterior,
            dia_siguiente: porDia.diaSiguiente,
          },
        ],
      })
    }

    return HttpResponse.json({
      rows: page.rows.map((row) => ({
        ...row,
        gradoId: gradoIdMock(row.grado),
        asignaturaId: asignaturaIdMock(row.asignatura),
        dia: porDia.dia,
        dia_anterior: porDia.diaAnterior,
        dia_siguiente: porDia.diaSiguiente,
      })),
      pageCount: page.pageCount,
      totalCount: page.totalCount,
    })
  }),

  // Rótulo(s) dinámico(s) de la pestaña "Unidad temática" — una fila por
  // referente/nivel educativo presente en `unidadesTematicasDb`
  // (`enfoquePedagogico` hace de proxy del referente en el mock, que no
  // modela uno aparte): "Evaluativo" -> "Unidad temática" (Primaria/
  // Bachillerato), "Formativo" -> "Proyecto pedagógico" (Preescolar). Con
  // un solo enfoque presente entre las unidades del docente, llega una
  // sola fila — el front cae al comportamiento de una sola pestaña sin
  // filtrar (ver `planeador-tabs.tsx`).
  http.get(UNIDAD_TABS_URL, async () => {
    await delay(120)
    // `Map` en vez de `Set`, para conservar el nombre junto al id: el
    // contrato real (confirmado contra el servidor de test, V407) trae
    // `[{pk, nombre}]`, no ids sueltos — el front (`use-unidades-tabs-
    // query.ts`) los usa para poblar los `<Select>` de Grado/Asignatura al
    // crear una unidad desde "Agregar {instrumento}" sin depender del
    // catálogo del docente (que viene vacío para un rector/coordinador).
    const porEnfoque = new Map<
      string,
      { grados: Map<number, string>; asignaturas: Map<number, string> }
    >()
    for (const unidad of unidadesTematicasDb) {
      const instrumento = unidad.enfoquePedagogico === "Formativo" ? "Proyecto pedagógico" : "Unidad temática"
      const entry = porEnfoque.get(instrumento) ?? { grados: new Map(), asignaturas: new Map() }
      entry.grados.set(gradoIdMock(unidad.grado), unidad.grado)
      entry.asignaturas.set(asignaturaIdMock(unidad.asignatura), unidad.asignatura)
      porEnfoque.set(instrumento, entry)
    }
    const rows = Array.from(porEnfoque.entries()).map(([instrumento, { grados, asignaturas }]) => ({
      instrumento,
      instrumento_info_adicional: null,
      // Determinístico por instrumento, mismo criterio que `gradoIdMock`/
      // `asignaturaIdMock` — el mock no modela `TREFERENTE_CURRICULAR` real,
      // pero necesita un `pk` estable para que `instrumentoLabelFromReferente`
      // (`use-unidades-tabs-query.ts`) pueda matchear contra el `referente.id`
      // que devuelve `/planeador/referente-curricular` para ESTE mismo
      // instrumento (ver `REFERENTE_CURRICULAR_URL` más abajo).
      pk_referente_curricular: hashString(`referente-${instrumento}`) % 1000000,
      grados: Array.from(grados, ([pk, nombre]) => ({ pk, nombre })),
      asignaturas: Array.from(asignaturas, ([pk, nombre]) => ({ pk, nombre })),
    }))
    return HttpResponse.json({ rows })
  }),

  // Desvincula un enunciado ya relacionado — el mock reusa el pk del
  // enunciado como si fuera el de la relación (ver el comentario de
  // `UNIDAD_REFERENTE_URL` sobre `pkTunidadEnunciado`).
  http.patch(UNIDAD_ENUNCIADO_UNLINK_URL, async ({ params }) => {
    await delay(150)
    const pkRelacion = Number(params.id)
    for (const unidad of unidadesTematicasDb) {
      const index = unidad.enunciadosDba.findIndex((e) => e.id === pkRelacion)
      if (index !== -1) {
        unidad.enunciadosDba.splice(index, 1)
        break
      }
    }
    return HttpResponse.json({ status: "ok" })
  }),

  http.get(UNIDAD_DETAIL_URL, async ({ params }) => {
    await delay(120)
    const id = Number(params.id)
    const found = unidadesTematicasDb.find((row) => row.id === id)
    if (!found) {
      return HttpResponse.json(
        { message: "Unidad temática no encontrada." },
        { status: 404 },
      )
    }
    return HttpResponse.json({
      rows: [
        {
          ...found,
          gradoId: gradoIdMock(found.grado),
          asignaturaId: asignaturaIdMock(found.asignatura),
          version: versionDe("unidad", id),
        },
      ],
    })
  }),

  // Criterios de la rúbrica de la unidad — endpoint aparte del detalle
  // (`GET /planeador/unidades/:id` real nunca los trae, ver
  // `use-unidad-criterios-query.ts`). Responde con la forma real
  // (`pk_tcriterio_unidad`, `niveles[].indicador`...), no con
  // `CriterioUnidad` tal cual vive en `unidadesTematicasDb`.
  http.get(UNIDAD_CRITERIO_CREATE_URL, async ({ params, request }) => {
    await delay(150)
    const id = Number(params.id)
    const unidad = unidadesTematicasDb.find((row) => row.id === id)
    if (!unidad) {
      return HttpResponse.json({ message: "Unidad temática no encontrada." }, { status: 404 })
    }
    const rows = unidad.criterios.map((criterio, index) => ({
      pk_tcriterio_unidad: criterio.id,
      orden: index + 1,
      descripcion: criterio.nombre,
      niveles: criterio.niveles.map((nivel, nivelIndex) => ({
        pk: nivelIndex + 1,
        orden: nivelIndex + 1,
        fkTescalaValoracion: nivel.valoracionId ?? nivelIndex + 1,
        valoracion: nivel.nombre,
        indicador: nivel.descripcion,
      })),
      active: true,
      created_by: criterioAutorDb.get(criterio.id) ?? null,
      autor: autorCriterioMock(criterio.id),
      puede_gestionar: puedeGestionarCriterioMock(request, criterio.id),
    }))
    return HttpResponse.json({ rows })
  }),

  // Agregar criterio a la rúbrica de una unidad. El diálogo manda los
  // campos de texto (sin id); acá se le asigna uno y se empuja al array en
  // memoria de la unidad. 404 si la unidad no existe.
  http.post(UNIDAD_CRITERIO_CREATE_URL, async ({ params, request }) => {
    await delay(250)
    if (mockFlag("mock:escala-sin-niveles") || mockFlag("mock:criterio-invalid-value")) {
      return HttpResponse.json(ESCALA_SIN_NIVELES_ERROR, { status: 400 })
    }
    const id = Number(params.id)
    const body = (await request.json()) as {
      nombre: string
      niveles: NivelDesempenoCriterio[]
    }
    const created = addCriterioToUnidad(id, body, usuarioCriterioMock(request)?.email)
    if (!created) {
      return HttpResponse.json(
        { status: "error", message: "Unidad temática no encontrada." },
        { status: 404 },
      )
    }
    return HttpResponse.json({ status: "ok", criterio: created })
  }),

  // QA 71: editar un criterio de la rúbrica (PATCH parcial real). Solo el
  // autor (o un directivo): 403/42501 como el backend.
  http.put(UNIDAD_CRITERIO_URL, async ({ params, request }) => {
    await delay(200)
    const id = Number(params.id)
    const found = findCriterioUnidad(id)
    if (!found) return HttpResponse.json({ message: "No se encontró el criterio de rúbrica solicitado" }, { status: 404 })
    if (!puedeGestionarCriterioMock(request, id)) return rechazoCriterioAjeno(id, found.criterio.nombre)
    const body = (await request.json()) as { nombre?: string; niveles?: NivelDesempenoCriterio[] }
    if (body.nombre?.trim()) found.criterio.nombre = body.nombre.trim()
    body.niveles?.forEach((nivel, index) => {
      const destino =
        found.criterio.niveles.find((n) => n.valoracionId != null && n.valoracionId === nivel.valoracionId) ??
        found.criterio.niveles[index]
      if (destino && nivel.descripcion?.trim()) destino.descripcion = nivel.descripcion.trim()
    })
    return HttpResponse.json({ rows: [{ fn_unidad_criterio_actualizar: id }] })
  }),

  // QA 71: eliminar (baja lógica real) un criterio de la rúbrica.
  http.patch(UNIDAD_CRITERIO_URL, async ({ params, request }) => {
    await delay(200)
    const id = Number(params.id)
    const found = findCriterioUnidad(id)
    if (!found) return HttpResponse.json({ message: "No se encontró el criterio de rúbrica solicitado" }, { status: 404 })
    if (!puedeGestionarCriterioMock(request, id)) return rechazoCriterioAjeno(id, found.criterio.nombre)
    found.unidad.criterios = found.unidad.criterios.filter((c) => c.id !== id)
    criterioAutorDb.delete(id)
    return HttpResponse.json({ rows: [{ fn_unidad_criterio_eliminar: id }] })
  }),

  // Valoraciones activas de la escala que aplica a la unidad — paso previo
  // a "Agregar criterio" real (3.3 exige un nivel por cada una). El mock no
  // replica la derivación real (asignatura+grado → escala del periodo):
  // devuelve directo las 4 bandas por default, alcanza para poder probar
  // el modal en mock.
  http.get(UNIDAD_VALORACIONES_URL, async () => {
    await delay(150)
    if (mockFlag("mock:escala-sin-niveles")) return HttpResponse.json({ rows: [] })
    const rows = ["Bajo", "Básico", "Alto", "Superior"].map((valoracion_nombre, index) => ({
      pk_tescala_valoracion: index + 1,
      valoracion_nombre,
      limite_inferior: null,
      limite_superior: null,
      nota_minima: null,
      nota_maxima: null,
      valoracion_simbolo: null,
      valoracion_carita: null,
    }))
    return HttpResponse.json({ rows })
  }),

  // Referente curricular de la unidad — el mock deriva el enfoque directo
  // del propio `enfoquePedagogico` de la unidad (ya lo trae el seed), sin
  // replicar el recorrido real grado → nivel de enseñanza → referente.
  http.get(UNIDAD_REFERENTE_URL, async ({ params }) => {
    await delay(150)
    const id = Number(params.id)
    const unidad = unidadesTematicasDb.find((row) => row.id === id)
    if (!unidad) {
      return HttpResponse.json({ message: "Unidad temática no encontrada." }, { status: 404 })
    }
    return HttpResponse.json({
      rows: [
        {
          referente: { id: 1 },
          enfoque_valor: unidad.enfoquePedagogico === "Formativo" ? "FORMATIVO" : "EVALUATIVO",
          tipo_evaluacion_valor: "CUANTITATIVA_CUALITATIVA",
          // `pkTunidadEnunciado` (pk de la RELACIÓN) — el mock no tiene una
          // tabla de vínculo aparte, así que reusa el pk del enunciado:
          // alcanza para poder probar el desvincular en mock.
          enunciados: unidad.enunciadosDba.map((enunciado) => ({
            pk: enunciado.id,
            texto: enunciado.text,
            relacionadoConUnidad: true,
            pkTunidadEnunciado: enunciado.id,
            // Una evidencia (nivel 2) por enunciado para poder marcarla en
            // el form de la actividad (QA 73); pk derivado y estable.
            evidencias: [{ pk: evidenciaMockId(enunciado.id), texto: `Evidencia de: ${enunciado.text}` }],
          })),
        },
      ],
    })
  }),

  // Qué pintar/exigir en el form de NUEVA actividad, con la unidad ya
  // elegida pero SIN actividad todavía (colección Postman
  // `planeador-flujo-unidad-actividad`, paso 6) — mismo `campos_disponibles`
  // que ya trae el detalle real de actividad, para que `EvaluacionSection`
  // use la misma fuente de verdad al crear que al editar. `ES_SUMATIVO`
  // (no `ES_EVALUATIVA` — ver el comentario de `use-configuracion-
  // actividad-query.ts`) es lo único que no sale de la unidad: lo que el
  // usuario acaba de marcar en el `<Select>` de "¿Es evaluación sumativa?".
  http.get(UNIDAD_CONFIGURACION_ACTIVIDAD_URL, async ({ params, request }) => {
    await delay(150)
    const id = Number(params.id)
    const unidad = unidadesTematicasDb.find((row) => row.id === id)
    if (!unidad) {
      return HttpResponse.json({ message: "Unidad temática no encontrada." }, { status: 404 })
    }
    const esEvaluativa = new URL(request.url).searchParams.get("ES_SUMATIVO") === "S"
    const esFormativa = unidad.enfoquePedagogico === "Formativo"
    const evaluacionVisible = esEvaluativa && !esFormativa
    const ponderacionVisible = evaluacionVisible && unidad.metodoCalculo !== "Promedio simple"
    return HttpResponse.json({
      rows: [
        {
          configuracion: {
            campos_disponibles: {
              criterio: {
                visible: !esFormativa,
                requerido: false,
                motivo: esFormativa
                  ? "La unidad tiene enfoque formativo: no se califica con criterios."
                  : "Opcional: la actividad puede sumar criterios de la rúbrica de la unidad.",
              },
              evaluacion: {
                visible: evaluacionVisible,
                requerido: evaluacionVisible,
                motivo: esFormativa
                  ? "La unidad tiene enfoque formativo: se observa, no se califica."
                  : esEvaluativa
                    ? "La actividad es sumativa: hace falta un instrumento de evaluación."
                    : "La actividad no es sumativa: no hace falta instrumento.",
                // `{pk, valor, etiqueta, nombre, variantes, campos}`, no
                // strings sueltos — mismo shape que `fn_actividad_
                // instrumentos_permitidos` real, `campos` incluido para
                // "OTRO" (ver `normalizeInstrumentosPermitidos` en
                // `use-instrumento-evaluacion-catalog.ts`, que hace el mapeo
                // a los strings que compara el resto del form).
                instrumentosPermitidos: instrumentosPermitidosMock(),
              },
              ponderacion: {
                visible: ponderacionVisible,
                requerido: ponderacionVisible,
                motivo: !evaluacionVisible
                  ? "No aplica sin evaluación sumativa."
                  : unidad.metodoCalculo === "Promedio simple"
                    ? "La unidad promedia simple: cada actividad pesa igual, no hay nada que repartir."
                    : unidad.metodoCalculo === "Suma de puntos"
                      ? "La unidad suma puntos: se captura el puntaje máximo y el % lo calcula el sistema."
                      : "La unidad calcula por ponderación: hace falta asignar el % de esta actividad.",
                modo:
                  unidad.metodoCalculo === "Ponderado"
                    ? "PORCENTAJE"
                    : unidad.metodoCalculo === "Suma de puntos"
                      ? "PUNTAJE"
                      : null,
              },
              // La sección "Es una recuperación" — mismos dos gates que
              // `evaluacionVisible` (referente EVALUATIVO Y ES_EVALUATIVA
              // <> 'N'): una unidad formativa o una actividad no sumativa
              // no tienen nota que recuperar.
              recuperacion: {
                visible: evaluacionVisible,
                requerido: false,
                motivo: evaluacionVisible
                  ? "Opcional: la actividad puede registrarse como recuperación de otra actividad o de la nota final."
                  : "La actividad no es sumativa: no hay nota que recuperar.",
                catalogos: {
                  destino: [
                    { pk: 61001, valor: "ACTIVIDAD", nombre: "Una actividad" },
                    { pk: 61002, valor: "NOTA_FINAL", nombre: "La nota final" },
                  ],
                  tipoAplicacion: [
                    { pk: 61011, valor: "COMPUTAR", nombre: "Computar con la nota anterior" },
                    { pk: 61012, valor: "REEMPLAZAR", nombre: "Reemplazar la nota actual" },
                  ],
                  tipoCalculo: [
                    { pk: 61021, valor: "PROMEDIADO", nombre: "Promediado" },
                    { pk: 61022, valor: "PONDERADO", nombre: "Ponderado" },
                  ],
                },
                reglas: {
                  actividadRecuperarRequeridaSi: "destino = ACTIVIDAD",
                  valorPonderacionRequeridoSi: "tipoCalculo = PONDERADO",
                  valorPonderacionRango: { min: 0, max: 100 },
                },
                actividadesRecuperables: null,
              },
            },
          },
        },
      ],
    })
  }),

  // Referente curricular derivable de GRADO + ASIGNATURA directo, sin
  // unidad todavía (colección Postman 3.0) — usado por `EvaluacionSection`
  // para "¿es formativa?" en una actividad huérfana. El mock no modela un
  // catálogo de referentes aparte: reusa cualquier unidad existente que
  // matchee grado+asignatura (mismo esquema de ids sintéticos por hash que
  // `/docentes/grado-asignatura`) para heredar su enfoque y enunciados; sin
  // ninguna que matchee, cae al default histórico "Evaluativo".
  http.get(REFERENTE_CURRICULAR_URL, async ({ request }) => {
    await delay(150)
    const url = new URL(request.url)
    const gradoIdParam = url.searchParams.get("grado")
    if (!gradoIdParam) {
      return HttpResponse.json({ message: "grado es obligatorio" }, { status: 400 })
    }
    const gradoId = Number(gradoIdParam)
    const asignaturaIdParam = url.searchParams.get("asignatura")
    const asignaturaId = asignaturaIdParam ? Number(asignaturaIdParam) : null

    const unidad = unidadesTematicasDb.find((u) => {
      if (hashString(`grado-${u.grado}`) % 1000000 !== gradoId) return false
      if (asignaturaId == null) return true
      return hashString(`asignatura-${u.asignatura}`) % 1000000 === asignaturaId
    })

    const { nivel1, nivel2 } = nivelEtiquetasMock(unidad?.enfoquePedagogico ?? "Evaluativo")
    // Mismo instrumento y mismo `pk` determinístico que ya usa el handler de
    // `UNIDAD_TABS_URL` para ESTE enfoque — sin esto `referente.id` (front)
    // siempre daba `null` acá, y `instrumentoLabelFromReferente` no podía
    // matchear contra ninguna pestaña real (ver su comentario en
    // `use-unidades-tabs-query.ts`).
    const instrumentoMock = unidad?.enfoquePedagogico === "Formativo" ? "Proyecto pedagógico" : "Unidad temática"
    return HttpResponse.json({
      rows: [
        {
          especificidad: 0,
          pk_referente_curricular: hashString(`referente-${instrumentoMock}`) % 1000000,
          enfoque_valor: unidad?.enfoquePedagogico === "Formativo" ? "FORMATIVO" : "EVALUATIVO",
          tipo_evaluacion_valor: "CUANTITATIVA_CUALITATIVA",
          nivel_1_etiqueta: nivel1,
          nivel_2_etiqueta: nivel2,
          enunciados: (unidad?.enunciadosDba ?? []).map((enunciado) => ({
            pk: enunciado.id,
            texto: enunciado.text,
            evidencias: evidenciasMock(enunciado.id, enunciado.text),
          })),
        },
      ],
    })
  }),

  // Actividades ya vinculadas a la unidad — el mock reusa `unidad.actividades`
  // (la lista de vínculos que ya tenía el modelo mock) pero reshapeada al
  // shape REAL de fila (`toUnidadActividad` en `use-unidad-actividades-query.ts`
  // espera snake_case, no el `UnidadActividad` del mock directo).
  http.get(UNIDAD_ACTIVIDADES_VINCULADAS_URL, async ({ params }) => {
    await delay(150)
    const id = Number(params.id)
    const unidad = unidadesTematicasDb.find((row) => row.id === id)
    if (!unidad) {
      return HttpResponse.json({ message: "Unidad temática no encontrada." }, { status: 404 })
    }
    const rows = unidad.actividades.map((a) => ({
      pk_tactividad: a.actividadId,
      titulo: a.nombre,
      tipo_actividad: a.tipo,
      instrumento_evaluacion: a.instrumento,
      grupo: a.grupo,
      ponderacion: a.ponderacion,
      ...editableFila(a.actividadId),
    }))
    return HttpResponse.json({ rows })
  }),

  // Actividades disponibles para vincular: las de `planeadorDb` que NO
  // aparecen todavía en el `actividades[]` de NINGUNA unidad — aproxima
  // "huérfana" para el mock (que no modela `FK_TUNIDAD` como el real).
  // `porcentaje_disponible` es el mismo para todas las filas: lo que le
  // queda a ESTA unidad, igual que calcularía el real para su grupo.
  http.get(UNIDAD_ACTIVIDADES_DISPONIBLES_URL, async ({ params, request }) => {
    await delay(150)
    const id = Number(params.id)
    const unidad = unidadesTematicasDb.find((row) => row.id === id)
    if (!unidad) {
      return HttpResponse.json({ message: "Unidad temática no encontrada." }, { status: 404 })
    }
    const url = new URL(request.url)
    const search = (url.searchParams.get("search") ?? "").trim().toLowerCase()
    const vinculadasIds = new Set(
      unidadesTematicasDb.flatMap((u) => u.actividades.map((a) => a.actividadId)),
    )
    const comprometido = unidad.actividades.reduce((acc, a) => acc + a.ponderacion, 0)
    const porcentajeDisponible = Math.max(0, 100 - comprometido)
    const rows = planeadorDb
      .filter((a) => !vinculadasIds.has(a.id))
      .filter((a) => !search || a.nombre.toLowerCase().includes(search))
      .map((a) => ({
        pk_tactividad: a.id,
        titulo: a.nombre,
        es_evaluativa: a.esEvaluativa ? "S" : "N",
        instrumento_evaluacion: a.instrumento,
        grupo: a.grupo,
        porcentaje_disponible: porcentajeDisponible,
      }))
    return HttpResponse.json({ rows })
  }),

  // Vincula una actividad ya existente a la unidad, con su peso. El id de la
  // actividad viaja en el path (`PUT .../actividades/:actividadId`, no en el
  // body) — mismo criterio que `fn_unidad_actividad_vincular` real. 404 si
  // la unidad no existe, 409 si esa actividad ya estaba vinculada (evita el
  // duplicado si el usuario hace doble click en "Vincular").
  // Body real: solo `PONDERACION`/`PERMITIR_MOVER_DE_UNIDAD` — el resto de
  // los campos que muestra la tabla (nombre/tipo/instrumento/grupo) se
  // derivan de `planeadorDb` dentro de `addActividadToUnidad`, no del body.
  http.put(UNIDAD_ACTIVIDAD_LINK_URL, async ({ params, request }) => {
    await delay(250)
    const id = Number(params.id)
    const actividadId = Number(params.actividadId)
    const bloqueo = rechazoNoEditable(actividadId)
    if (bloqueo) return bloqueo
    const body = (await request.json()) as { PONDERACION: number | null }
    const created = addActividadToUnidad(id, actividadId, body.PONDERACION ?? 0)
    if (created === null) {
      return HttpResponse.json(
        { status: "error", message: "Unidad o actividad no encontrada." },
        { status: 404 },
      )
    }
    if (created === "duplicado") {
      return HttpResponse.json(
        { status: "error", message: "Esa actividad ya está vinculada a esta unidad." },
        { status: 409 },
      )
    }
    sincronizarUnidadDeActividad(actividadId)
    return HttpResponse.json({ status: "ok", actividad: created })
  }),

  // Desvincular: la actividad vuelve a ser huérfana.
  http.patch(UNIDAD_ACTIVIDAD_UNLINK_URL, async ({ params }) => {
    await delay(200)
    const actividadId = Number(params.actividadId)
    // Como el real (sso V492.3): desvincular a mano no aplica la Regla 37.
    const ok = unlinkActividadFromUnidad(actividadId)
    if (!ok) {
      return HttpResponse.json(
        { status: "error", message: "Esa actividad no está vinculada a ninguna unidad." },
        { status: 404 },
      )
    }
    sincronizarUnidadDeActividad(actividadId)
    return HttpResponse.json({ status: "ok" })
  }),

  // Edición rápida (inline) del peso de una actividad ya vinculada.
  http.put(UNIDAD_ACTIVIDAD_PONDERACION_URL, async ({ params, request }) => {
    await delay(200)
    const actividadId = Number(params.actividadId)
    const bloqueo = rechazoNoEditable(actividadId)
    if (bloqueo) return bloqueo
    const body = (await request.json()) as { PONDERACION: number }
    const ok = updatePonderacionActividad(actividadId, body.PONDERACION)
    if (!ok) {
      return HttpResponse.json(
        { status: "error", message: "Esa actividad no está vinculada a ninguna unidad." },
        { status: 404 },
      )
    }
    return HttpResponse.json({ status: "ok" })
  }),

  // Creación: el cliente manda solo "Información general" (sin
  // criterios/actividades — esas se agregan después, ya con la unidad
  // guardada, desde la página de edición). Acá se le asigna el `id` real
  // y arrancan vacías.
  http.post(UNIDAD_CREATE_URL, async ({ request }) => {
    await delay(300)
    const body = (await request.json()) as Omit<UnidadTematica, "id" | "criterios" | "actividades">
    const id = nextId(unidadesTematicasDb.map((u) => u.id))
    const created: UnidadTematica = { ...body, id, criterios: [], actividades: [] }
    addUnidad(created)
    return HttpResponse.json(created)
  }),

  // Edita los campos de "Información general" de la unidad (todo menos
  // criterios/actividades, que se editan aparte). 404 si no existe.
  http.put(UNIDAD_UPDATE_URL, async ({ params, request }) => {
    await delay(250)
    const id = Number(params.id)
    const { BASE_VERSION, ...body } = (await request.json()) as Omit<UnidadTematica, "id" | "criterios" | "actividades"> & {
      BASE_VERSION?: number
    }
    const previa = unidadesTematicasDb.find((row) => row.id === id)
    // Regla 27: cambiar FK_TFUNCIONARIO cede la unidad; el nuevo dueño debe
    // ser uno de los colegas que la usan (`fn_unidad_validar_cesion`, 22023 → 422).
    const fkFuncionario = (body as { FK_TFUNCIONARIO?: number }).FK_TFUNCIONARIO
    if (previa && fkFuncionario != null) {
      const cedida = cederUnidadMock(id, Number(fkFuncionario))
      if (!cedida) {
        return HttpResponse.json(
          { message: `No se puede ceder la unidad temática "${previa.nombre}" a ese docente: no la está usando` },
          { status: 422 },
        )
      }
      subirVersion("unidad", id)
      return HttpResponse.json({ rows: [{ fn_unidad_actualizar: id, actividades_afectadas: [] }] })
    }
    const conflicto = previa ? conflictoDeVersion("unidad", id, BASE_VERSION, { nombre: previa.nombre }) : null
    if (conflicto) return HttpResponse.json(conflicto, { status: 409 })
    const updated = updateUnidadInfoGeneral(id, body)
    if (updated) subirVersion("unidad", id)
    if (!updated) {
      return HttpResponse.json(
        { status: "error", message: "Unidad temática no encontrada." },
        { status: 404 },
      )
    }
    return HttpResponse.json({ status: "ok", unidad: updated })
  }),

  // Regla 27: `PUT /:id/propietario` (`fn_unidad_ceder`); el nuevo dueño debe ser un colega que la usa.
  http.put(UNIDAD_PROPIETARIO_URL, async ({ params, request }) => {
    await delay(250)
    const id = Number(params.id)
    const previa = unidadesTematicasDb.find((row) => row.id === id)
    const { FK_TFUNCIONARIO } = (await request.json()) as { FK_TFUNCIONARIO?: number }
    if (!previa || FK_TFUNCIONARIO == null || !cederUnidadMock(id, Number(FK_TFUNCIONARIO))) {
      return HttpResponse.json(
        { message: "No se puede ceder la unidad temática a ese docente: no la está usando" },
        { status: 422 },
      )
    }
    subirVersion("unidad", id)
    return HttpResponse.json({
      rows: [{ pk_tunidad: id, fk_tfuncionario: Number(FK_TFUNCIONARIO), propietario: "" }],
    })
  }),

  // Regla 27: colegas a quienes ceder la unidad (`fn_unidad_colegas_listar`).
  http.get(UNIDAD_COLEGAS_URL, async ({ params }) => {
    await delay(200)
    const id = Number(params.id)
    if (!unidadesTematicasDb.some((row) => row.id === id)) {
      return HttpResponse.json({ message: "La unidad no existe" }, { status: 404 })
    }
    if (colegasOverrideE2E(id) === "error") {
      return HttpResponse.json({ message: "Recurso no encontrado" }, { status: 404 })
    }
    return HttpResponse.json({
      rows: colegasDeUnidad(id).map((c) => ({
        fk_tfuncionario: c.fk_tfuncionario,
        nombre: c.nombre,
        identificacion: c.identificacion ?? null,
        actividades: c.actividades,
        criterios: c.criterios,
      })),
    })
  }),

  // Borrado (soft-delete) de la unidad. `PATCH`, no `DELETE` — el motor real
  // no admite ese verbo (`ck_query_http_method` solo permite GET/POST/PUT/
  // PATCH). 404 si no existe, igual que el de actividad.
  http.patch(UNIDAD_DELETE_URL, async ({ params, request }) => {
    await delay(250)
    const id = Number(params.id)
    const found = unidadesTematicasDb.find((row) => row.id === id)
    if (!found) {
      return HttpResponse.json<ExportResult>(
        { status: "error", message: "Unidad temática no encontrada." },
        { status: 404 },
      )
    }

    // Regla 27: con colegas cesionarios (funcionario activo) usándola no se
    // elimina, se cede (23503 → 409), mismo texto que
    // `fn_unidad_validar_eliminable`. Los autores sin funcionario activo no
    // obligan a ceder: sus actividades se desvinculan más abajo.
    const colegas = colegasDeUnidad(id)
    const cesionarios = colegas.filter((c) => c.fk_tfuncionario != null)
    const ajenas = new Set(colegas.flatMap((c) => c.actividad_ids ?? []))
    if (cesionarios.length > 0) {
      return HttpResponse.json(
        {
          message: `No se puede eliminar la unidad temática "${found.nombre}": otros docentes la están usando (${cesionarios
            .map((c) => c.nombre)
            .join(", ")}). Cédala a uno de ellos en lugar de eliminarla.`,
        },
        { status: 409 },
      )
    }
    // Reglas 38/39 (sso fn_unidad_validar_eliminable / fn_unidad_eliminar_interno):
    // con resultados vinculados se rechaza (409); con ELIMINAR_ACTIVIDADES se
    // borran las que se pueden (sin resultados ni base de un refuerzo) y el
    // resto queda sin asignar.
    const conResultados = found.actividades.filter((a) => tieneResultadosMock(a.actividadId))
    if (conResultados.length > 0) {
      return HttpResponse.json(
        {
          status: 409,
          code: "FK_NOT_FOUND",
          message: `No se puede eliminar la unidad temática "${found.nombre}": tiene actividades con resultados registrados (${conResultados
            .map((a) => `"${a.nombre}"`)
            .join(", ")}). Desvincúlelas primero.`,
        },
        { status: 409 },
      )
    }
    const body = (await request.json().catch(() => null)) as { ELIMINAR_ACTIVIDADES?: boolean } | null
    if (body?.ELIMINAR_ACTIVIDADES) {
      for (const a of found.actividades) {
        // Trabajo ajeno: nunca se borra, solo queda sin asignar.
        if (ajenas.has(a.actividadId)) continue
        if (!motivoNoEditableMock(a.actividadId)) deleteActividadById(a.actividadId)
      }
    }

    deleteUnidadById(id)
    // Como `fn_unidad_eliminar_interno` (sso V492.2): las actividades del
    // dueño se desvinculan (quedan huérfanas), no se borran.
    for (const actividad of planeadorDb) {
      if (actividad.unidad.id === id) actividad.unidad = { id: 0, nombre: "" }
    }

    return HttpResponse.json<ExportResult>({
      status: "ok",
      message: "Unidad temática eliminada correctamente.",
    })
  }),

  // ───────────────────────────────────────────────────────────────────────
  // Mutaciones (delete / export). Mismo patrón que el módulo de Cobertura:
  // el body / params viajan en la mutación, el handler devuelve el sobre
  // `{status, message}` y el cliente decide qué tostar.
  // ───────────────────────────────────────────────────────────────────────

  // Creación: el cliente manda la actividad completa (el form arranca de un
  // objeto vacío armado en el cliente); acá se le asigna el `id` real y se
  // agrega al frente del listado en memoria.
  http.post(ACTIVIDAD_CREATE_URL, async ({ request }) => {
    await delay(300)
    const body = (await request.json()) as Actividad
    const id = nextId(planeadorDb.map((a) => a.id))
    const created: Actividad = { ...body, id }
    addActividad(created)
    return HttpResponse.json(created)
  }),

  // Borrado (soft-delete): `PATCH`, no `DELETE` (ver nota de arriba). 404 si
  // la actividad no existe, igual que el GET de detalle.
  http.patch(ACTIVIDAD_DELETE_URL, async ({ params }) => {
    await delay(250)
    const id = Number(params.id)
    const found = planeadorDb.find((row) => row.id === id)
    if (!found) {
      return HttpResponse.json<ExportResult>(
        { status: "error", message: "Actividad no encontrada." },
        { status: 404 },
      )
    }

    deleteActividadById(id)

    return HttpResponse.json<ExportResult>({
      status: "ok",
      message: "Actividad eliminada correctamente.",
    })
  }),

  // Export general: el cliente manda el array ya filtrado (mismo shape que
  // `matricula/export-all`). El mensaje reporta cuántas filas se exportaron
  // para que el toast sea informativo sin abrir el archivo generado (el
  // mock no genera el archivo real).
  http.post(ACTIVIDAD_EXPORT_ALL_URL, async ({ request }) => {
    await delay(600)

    const { filters, format } = (await request.json()) as {
      filters: { id: number; nombre: string }[]
      format: ExportFormat
    }

    return HttpResponse.json<ExportResult>({
      status: "ok",
      message: `${filters.length} actividad(es) exportada(s) a ${EXPORT_FORMAT_LABELS[format]}.`,
    })
  }),

  // Exportar (formato de intercambio JSON, no PDF/Excel — ver
  // `use-exportar-actividades-json.ts`). Registrado ANTES que
  // `ACTIVIDAD_DETAIL_URL`/`ACTIVIDAD_DELETE_URL` no hace falta acá: esos
  // matchean por MÉTODO (GET/PATCH) y este es POST, así que no compiten por
  // la misma ruta como sí pasaría entre dos GET.
  http.post(ACTIVIDAD_EXPORTAR_JSON_URL, async ({ request }) => {
    await delay(400)
    const body = (await request.json()) as {
      IDS?: number[]
      PK_TUNIDAD?: number
      FK_TASIGNATURA?: number
      FK_TGRUPO?: number
    }

    if (!body.IDS?.length && body.PK_TUNIDAD == null && !body.FK_TASIGNATURA && !body.FK_TGRUPO) {
      return HttpResponse.json(
        { message: "Hay que indicar al menos un filtro para exportar" },
        { status: 400 },
      )
    }

    let rows = planeadorDb
    if (body.IDS?.length) {
      const ids = new Set(body.IDS)
      const found = rows.filter((actividad) => ids.has(actividad.id))
      const missing = body.IDS.filter((id) => !found.some((actividad) => actividad.id === id))
      if (missing.length > 0) {
        return HttpResponse.json(
          { message: `No se encontraron las actividades ${missing.join(", ")}` },
          { status: 400 },
        )
      }
      rows = found
    }
    // El mock no modela `FK_TASIGNATURA`/`FK_TGRUPO` como ids reales sobre
    // `planeadorDb` (ahí esos campos son texto plano) — solo `PK_TUNIDAD` sí
    // tiene un id (`unidad.id`) y por eso es el único filtro sin `IDS` que
    // acota en mock.
    if (body.PK_TUNIDAD != null) {
      rows = rows.filter((actividad) => actividad.unidad.id === body.PK_TUNIDAD)
    }

    return HttpResponse.json(rows.map(toActividadExportada))
  }),

  // Importar (dos pasos: `SOLO_VALIDAR` decide si escribe). El mock no
  // resuelve destino contra catálogos reales —solo comprueba que haya de
  // dónde sacarlo (`_identificadores` o algún `FK_*` del cuerpo) y que
  // venga un `tipo`—, alcanza para probar el flujo de validar → aplicar.
  http.post(ACTIVIDAD_IMPORTAR_JSON_URL, async ({ request }) => {
    await delay(500)
    const body = (await request.json()) as {
      ACTIVIDADES: Record<string, unknown>[]
      SOLO_VALIDAR?: boolean
      FK_TASIGNATURA?: number
      FK_TGRUPO?: number
      FK_TGRADO?: number
    }
    const soloValidar = body.SOLO_VALIDAR !== false

    const filas: FilaInformeImportacion[] = body.ACTIVIDADES.map((raw, indice) => {
      const nombre = String(raw.nombre ?? `Actividad ${indice + 1}`)
      const identificadores = raw._identificadores as
        | { pkTunidad?: number; fkTasignatura?: number; fkTgrupo?: number; fkTgrado?: number }
        | undefined
      const tieneDestino =
        identificadores?.fkTasignatura != null ||
        identificadores?.fkTgrupo != null ||
        body.FK_TASIGNATURA != null ||
        body.FK_TGRUPO != null

      if (!tieneDestino) {
        return {
          estado: "error",
          indice,
          nombre,
          errores: [
            "destino: no se pudo resolver la asignatura ni el grupo (ni _identificadores en la actividad ni FK_* en el cuerpo)",
          ],
        }
      }
      if (!raw.tipo) {
        return { estado: "error", indice, nombre, errores: ['tipo: no viene en la actividad'] }
      }

      return {
        estado: "ok",
        indice,
        nombre,
        resuelto: {
          fkTasignatura: identificadores?.fkTasignatura ?? body.FK_TASIGNATURA,
          fkTgrupo: identificadores?.fkTgrupo ?? body.FK_TGRUPO,
          fkTgrado: identificadores?.fkTgrado ?? body.FK_TGRADO,
          pkTunidad: identificadores?.pkTunidad,
        },
      }
    })

    const validas = filas.filter((fila) => fila.estado === "ok").length
    const conError = filas.length - validas

    if (soloValidar) {
      return HttpResponse.json({
        modo: "validacion",
        total: filas.length,
        validas,
        conError,
        aplicadas: 0,
        mensaje:
          conError === 0
            ? "Todas las actividades son importables"
            : `${conError} de ${filas.length} actividades tienen problemas`,
        filas,
      })
    }

    // Aplicar es fila por fila, igual que el backend real desde V340: las
    // que la validación rechazó se omiten conservando sus errores, y el
    // resto entra. Antes esto devolvía `aplicadas: 0` en cuanto había una
    // sola fila mala ("la importación es todo o nada"), que ya no es cierto.
    const filasAplicadas: FilaInformeImportacion[] = filas.map((fila, indice) => {
      if (fila.estado === "error") {
        return { ...fila, estado: "omitida" }
      }
      const id = nextId(planeadorDb.map((actividad) => actividad.id))
      const creada = actividadFromImportRow(body.ACTIVIDADES[indice], id)
      addActividad(creada)
      return { estado: "importada", indice, nombre: creada.nombre, pkTactividad: id }
    })

    const aplicadas = filasAplicadas.filter((fila) => fila.estado === "importada").length
    const omitidas = filasAplicadas.length - aplicadas

    return HttpResponse.json({
      modo: "aplicacion",
      total: filasAplicadas.length,
      validas,
      conError,
      aplicadas,
      omitidas,
      // El mock no simula fallos al crear: todo lo que pasa la validación
      // entra. En el real esta rama existe (una actividad que ya existe, por
      // ejemplo) y llega como `fallida`.
      fallidas: 0,
      mensaje:
        aplicadas === 0
          ? `No se importó ninguna actividad: ${omitidas} de ${filasAplicadas.length} con problemas`
          : omitidas === 0
            ? `${aplicadas} actividades importadas`
            : `${aplicadas} de ${filasAplicadas.length} actividades importadas; ${omitidas} con problemas (ver filas)`,
      filas: filasAplicadas,
    })
  }),

  // Rótulo de la actividad para un grado (`fn_planeador_rotulo_actividad`,
  // V511): sin handler la petición salía al proxy, volvía 502 y el planeador
  // quedaba con el banner de "servidor caído" (y las lecturas en pausa).
  http.get(ROTULO_ACTIVIDAD_URL, async ({ request }) => {
    await delay(80)
    const grado = Number(new URL(request.url).searchParams.get("grado"))
    return HttpResponse.json({
      rows: [{ fk_tgrado: grado, pk_referente_curricular: null, rotulo_ejecucion: "Actividad" }],
    })
  }),

  // Mismo DTO crudo (TSEDE) que `/eval-col/establecimientos/sedes/opciones`
  // (ver `mocks/handlers/campuses.ts`), pero bajo Planeador: Asistencia migró
  // acá porque el rol docente no siempre tiene acceso al endpoint de
  // Establecimiento — ver `use-sedes-opciones-query.ts`.
  http.get(SEDES_OPCIONES_URL, async () => {
    await delay(150)

    return HttpResponse.json<SedesOptionsResponse>({
      rows: campusesDb.map((campus, index) => ({
        pk_sede: campus.id,
        codigo: campus.dane,
        nombre: campus.name,
        fk_tlv_zona: campus.zone?.id ?? 0,
        zona_nombre: campus.zone?.name ?? "",
        barrio: campus.neighborhood,
        comuna: campus.commune,
        direccion: campus.address,
        telefono: campus.phone,
        fk_establecimiento:
          establishmentsRowsDb[index % establishmentsRowsDb.length]?.id ?? 0,
      })),
    })
  }),
]


/**
 * `evaluacion.instrumentosPermitidos` de la configuración (mismo shape que
 * `fn_actividad_instrumentos_campos_disponibles` real, V458): `campos` solo en "OTRO" y
 * `variantes` de la escala con su `precarga` (Regla 40).
 */
function instrumentosPermitidosMock() {
  return [
    {
      pk: 51998,
      valor: "RUBRICA",
      etiqueta: "Rúbrica",
      nombre: "Rúbrica",
      variantes: [],
      campos: null,
    },
    {
      pk: 52008,
      valor: "LISTA_COTEJO",
      etiqueta: "Lista de cotejo",
      nombre: "Lista de cotejo",
      variantes: [],
      campos: null,
    },
    {
      pk: 51983,
      valor: "ESCALA_VALORACION",
      etiqueta: "Escala de valoración",
      nombre: "Escala de valoración",
      variantes: variantesEscalaMock(),
      campos: null,
    },
    {
      pk: 52007,
      valor: "OTRO",
      etiqueta: "Otro (personalizado)",
      nombre: "Otro (personalizado)",
      variantes: [],
      campos: {
        tipoEvidencia: {
          motivo: "Tipo de evidencia esperada del instrumento personalizado",
          requerido: true,
          catalogo: [
            { pk: 52020, valor: "ARCHIVO", nombre: "Archivo" },
            { pk: 52019, valor: "ENLACE", nombre: "Enlace" },
            { pk: 52017, valor: "OBSERVACION_DIRECTA", nombre: "Observación directa" },
            { pk: 52018, valor: "REGISTRO_CAMPO", nombre: "Registro en campo" },
          ],
        },
        metodoValoracion: {
          motivo:
            "Instrumento con el que se califica el personalizado; se ofrecen los que admite el tipo de evaluacion del referente",
          requerido: true,
          catalogo: [
            {
              pk: 51983,
              valor: "ESCALA_VALORACION",
              nombre: "Escala de valoración",
              variantes: variantesEscalaMock(),
            },
          ],
        },
        definicion: {
          motivo:
            "Misma forma que el metodoValoracion elegido; se envia en PUT /planeador/actividades/:ID/instrumento como {tipoEvidencia, metodoValoracion, definicion}",
          requerido: true,
          formaPorMetodo: {
            RUBRICA: "[{nombre, descripcion?, niveles:[{etiqueta?, descripcion, ponderacion}]}]",
            LISTA_COTEJO: "[{descripcion, ponderacion?}]",
            ESCALA_VALORACION:
              "{tipoEscala, criteriosGenerales?, interpretacionRangos?, valorMin?, valorMax?, niveles?}",
          },
        },
        requiereTexto: {
          campo: "REQUIERE_TEXTO",
          motivo: "Si el estudiante debe escribir una respuesta en texto",
          default: "N",
          valores: ["S", "N"],
          requerido: false,
        },
        requiereArchivo: {
          campo: "REQUIERE_ARCHIVO",
          motivo: "Si el estudiante debe adjuntar un archivo",
          default: "N",
          valores: ["S", "N"],
          requerido: false,
        },
        descripcionInstrumento: {
          campo: "DESCRIPCION_INSTRUMENTO",
          motivo: "Descripcion libre del instrumento; va en el POST/PATCH de la actividad",
          maxLength: 4000,
          requerido: false,
        },
      },
    },
  ]
}
