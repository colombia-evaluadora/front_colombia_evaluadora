import { delay, http, HttpResponse } from "msw"

import {
  editarAsistencia,
  generarAsistenciaPorGrupo,
  periodosEvaluacionGrupo,
  justificarAsistencia,
  generarEstudiantesSesion,
  generarResumenHoras,
  generarSesionesMes,
  listarSolicitudes,
  registrarArchivoSubido,
  registrarAsistenciaManual,
  resolverSolicitud,
  soloMisClases,
} from "@/mocks/db/asistencia/asistencia"
import {
  detalleSolicitudPlaneador,
  esSolicitudPlaneador,
  pendientesPlaneador,
  resolverSolicitudPlaneador,
} from "@/mocks/db/asistencia/aprobaciones-planeador"
import { correccionesNotaPendientes, resolverCorreccionesNota } from "@/mocks/db/comunicaciones"
import {
  bloquesDelDia,
  calendarioDiario,
  cambiarModoAsistencia,
  esGrupoDiario,
  gruposDiarios,
  justificarDiaria,
  modoAsistenciaGrupo,
  planillaDiaria,
  porGrupoDiario,
  registrarDiaria,
  subirSoporteDiario,
} from "@/mocks/db/asistencia/asistencia-diaria"
import { usuarioDe } from "@/mocks/handlers/comunicaciones-elecciones"
import type { DiariaRegistrarRequest } from "@/features/academic-management/asistencia/api/types/asistencia-diaria"

// Regla 115 (SSO fn_asistencia_diaria_puede_registrar): la registran el Responsable de grupo, el Supervisor
// de sede y el Administrador del establecimiento; el Gestor, el docente y el Superadministrador solo consultan.
function registraDiaria(request: Request): boolean {
  const roles = usuarioDe(request)?.roles ?? []
  return ["CEVAL-DIRECTOR_GRUPO", "CEVAL-COORDINADOR", "CEVAL-RECTOR"].some((rol) => roles.includes(rol))
}

const error22023 =(message: string, status = 400) => HttpResponse.json({ status: "error", message }, { status })

// Planilla diaria (sso V748). Van antes que /asistencias/:id y /grupos/:id.
const asistenciaDiariaHandlers = [
  http.post("*/api/files/eval-col/asistencias/soporte", async ({ request }) => {
    await delay(200)
    const archivo = (await request.formData()).get("SOPORTE")
    return HttpResponse.json({ rows: [{ pk_tarchivo: subirSoporteDiario(archivo instanceof File ? archivo.name : "soporte.pdf") }] })
  }),

  http.get("*/api/eval-col/asistencias/diaria/grupos", async ({ request }) => {
    await delay(120)
    return HttpResponse.json({ rows: gruposDiarios(registraDiaria(request)) })
  }),

  http.get("*/api/eval-col/asistencias/diaria/calendario", async ({ request }) => {
    await delay(150)
    // Como el back: solo los grupos donde el usuario registra la planilla.
    if (!registraDiaria(request)) return HttpResponse.json({ rows: [] })
    const url = new URL(request.url)
    const hoy = url.searchParams.get("HOY") ?? new Date().toISOString().slice(0, 10)
    return HttpResponse.json(calendarioDiario(Number(url.searchParams.get("ANIO")), Number(url.searchParams.get("MES")), hoy))
  }),

  http.get("*/api/eval-col/asistencias/diaria/planilla", async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const filas = planillaDiaria(Number(url.searchParams.get("GRUPO")), url.searchParams.get("FECHA") ?? "")
    return typeof filas === "string" ? error22023(filas) : HttpResponse.json({ rows: filas })
  }),

  http.get("*/api/eval-col/asistencias/diaria/bloques", async ({ request }) => {
    await delay(100)
    const url = new URL(request.url)
    return HttpResponse.json(bloquesDelDia(Number(url.searchParams.get("GRUPO")), url.searchParams.get("FECHA") ?? ""))
  }),

  http.post("*/api/eval-col/asistencias/diaria/registrar", async ({ request }) => {
    await delay(300)
    const r = registrarDiaria((await request.json()) as DiariaRegistrarRequest)
    // Como el back real: SELECT ... AS resultado, envuelto en rows.
    return "status" in r ? error22023(r.message, r.status) : HttpResponse.json({ rows: [{ resultado: r }] })
  }),

  http.patch("*/api/eval-col/asistencias/diaria/:id/justificar", async ({ request, params }) => {
    await delay(200)
    const fallo = justificarDiaria(Number(params.id), (await request.json()) as { JUSTIFICACION?: string | null; FUENTE?: number | null })
    if (fallo) return error22023(fallo.message, fallo.status)
    return HttpResponse.json({ rows: [{ pk_tasistencia_diaria: Number(params.id) }] })
  }),

  http.get("*/api/eval-col/asistencias/diaria/por-grupo", async ({ request }) => {
    await delay(250)
    const url = new URL(request.url)
    const filas = porGrupoDiario(Number(url.searchParams.get("GRUPO")), Number(url.searchParams.get("PERIODO")))
    return typeof filas === "string" ? error22023(filas) : HttpResponse.json({ rows: filas })
  }),

  // Faltaba en el mock: sin él la pestaña Asistencia por grupo caía en el proxy (401 y cierre de sesión).
  http.get("*/api/eval-col/asistencias/por-grupo/rotulo", async () => {
    await delay(100)
    return HttpResponse.json({ rows: [{ nombre_asignatura: "Asignatura" }] })
  }),

  http.get("*/api/eval-col/grupos/:id/modo-asistencia", async ({ params }) => {
    await delay(150)
    return HttpResponse.json({ rows: [modoAsistenciaGrupo(Number(params.id))] })
  }),

  http.patch("*/api/eval-col/grupos/:id/modo-asistencia", async ({ request, params }) => {
    await delay(200)
    const { MODO } = (await request.json()) as { MODO: string }
    const r = cambiarModoAsistencia(Number(params.id), MODO)
    return "status" in r ? error22023(r.message, r.status) : HttpResponse.json({ rows: [r] })
  }),
]

import type {
  AsistenciaEditarRequest,
  AsistenciaRegistrarRequest,
  ResumenHoras,
  SesionCalendario,
} from "@/features/academic-management/asistencia/api/types/asistencia"

// Regla 122 (SSO V793): umbral de ausentismo crónico por establecimiento; aquí, por sede. Lo edita el Administrador.
const umbralPorSede = new Map<number, number>()
const editaParametros = (request: Request) => Boolean(usuarioDe(request)?.roles.includes("CEVAL-RECTOR"))
const parametrosDe = (sede: number, puedeEditar: boolean) => ({
  rows: [{ datos: { establecimiento: 1, umbralAusentismoCronico: umbralPorSede.get(sede) ?? 10, predeterminado: 10, puedeEditar } }],
})

const asistenciaParametrosHandlers = [
  http.get("*/api/eval-col/asistencias/parametros", async ({ request }) => {
    await delay(150)
    const sede = Number(new URL(request.url).searchParams.get("SEDE"))
    if (!sede) return error22023("La sede es obligatoria")
    return HttpResponse.json(parametrosDe(sede, editaParametros(request)))
  }),

  http.put("*/api/eval-col/asistencias/parametros", async ({ request }) => {
    await delay(200)
    const body = (await request.json()) as { SEDE: number; UMBRAL_AUSENTISMO_CRONICO: number }
    const umbral = Number(body.UMBRAL_AUSENTISMO_CRONICO)
    if (!Number.isInteger(umbral) || umbral < 1 || umbral > 100) {
      return error22023("El umbral de ausentismo crónico va de 1 a 100 %")
    }
    if (!editaParametros(request)) {
      return error22023("Solo el Administrador del establecimiento modifica estos parámetros.", 403)
    }
    umbralPorSede.set(Number(body.SEDE), umbral)
    return HttpResponse.json(parametrosDe(Number(body.SEDE), true))
  }),
]

export const asistenciaHandlers = [
  ...asistenciaDiariaHandlers,
  ...asistenciaParametrosHandlers,

  http.post("*/api/files/eval-col/tmp-icono-simbolo", async ({ request }) => {
    await delay(200)

    const form = await request.formData()
    const archivo = form.get("ICONO")
    const nombre = archivo instanceof File ? archivo.name : "soporte.pdf"

    return HttpResponse.json({ pk_tarchivo: registrarArchivoSubido(nombre) })
  }),

  http.get("*/api/eval-col/asistencias/calendario", async ({ request }) => {
    await delay(200)

    const url = new URL(request.url)
    const sede = Number(url.searchParams.get("SEDE") ?? 0)
    const anio = Number(url.searchParams.get("ANIO") ?? new Date().getFullYear())
    const mes = Number(url.searchParams.get("MES") ?? new Date().getMonth() + 1)

    const mias = url.searchParams.get("MIAS") === "true"
    // Como el back (p_fk_tgrupo, p_fk_tasignatura): la planilla pide solo su grupo y su [Área].
    const grupo = url.searchParams.get("GRUPO")
    const asignatura = url.searchParams.get("ASIGNATURA")
    // fn_asistencia_calendario deja fuera los grupos en modo Diaria (Regla 115).
    const todas = generarSesionesMes(sede, anio, mes).filter(
      (s) =>
        !esGrupoDiario(s.fk_grupo) &&
        (grupo == null || s.fk_grupo === Number(grupo)) &&
        (asignatura == null || s.fk_asignatura === Number(asignatura)),
    )
    const sesiones: SesionCalendario[] = mias ? soloMisClases(todas) : todas
    // El backend manda el NOMBRE en `grado`/`jornada` y el código en
    // `grado_valor`/`jornada_valor`; el front los reacomoda al normalizar.
    const rows = sesiones.map(({ grado, grado_nombre, jornada, jornada_nombre, ...sesion }) => ({
      ...sesion,
      grado: grado_nombre,
      grado_valor: grado,
      jornada: jornada_nombre,
      jornada_valor: jornada,
    }))
    return HttpResponse.json(rows)
  }),

  // Días inhábiles del mes (sso V542.1): un festivo el día 6 y una suspensión
  // el 20; las sesiones del mock no los excluyen.
  http.get("*/api/eval-col/asistencias/dias-inhabiles", async ({ request }) => {
    await delay(100)
    const url = new URL(request.url)
    const anio = Number(url.searchParams.get("ANIO") ?? new Date().getFullYear())
    const mes = String(Number(url.searchParams.get("MES") ?? new Date().getMonth() + 1)).padStart(2, "0")
    return HttpResponse.json([
      { fecha: `${anio}-${mes}-06`, fk_tperiodo_academico: 1, fk_tlv_jornada: 1, jornada: "Mañana", tipo: "FESTIVO", motivo: "Festivo nacional" },
      { fecha: `${anio}-${mes}-20`, fk_tperiodo_academico: 1, fk_tlv_jornada: 1, jornada: "Mañana", tipo: "SUSPENSION", motivo: "Jornada pedagógica" },
    ])
  }),

  // Antes que cualquier /asistencias/:id.
  // Sección 7: grupos del alcance para el filtro, sin depender de las clases de un mes.
  http.get("*/api/eval-col/asistencias/por-grupo/grupos", async ({ request }) => {
    await delay(120)
    const sede = Number(new URL(request.url).searchParams.get("SEDE"))
    const hoy = new Date()
    const grupos = new Map<number, { fk_tgrupo: number; grado_grupo: string; modo_asistencia: string; asignaturas: Map<number, string> }>()
    for (let i = 0; i < 6; i++) {
      const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1)
      for (const c of generarSesionesMes(sede, d.getFullYear(), d.getMonth() + 1)) {
        const g = grupos.get(c.fk_grupo) ?? { fk_tgrupo: c.fk_grupo, grado_grupo: `${c.grado}${c.grupo}`, modo_asistencia: "POR_CLASE", asignaturas: new Map() }
        if (!c.es_formativa) g.asignaturas.set(c.fk_asignatura, c.asignatura)
        grupos.set(c.fk_grupo, g)
      }
    }
    return HttpResponse.json({
      rows: [...grupos.values()].map((g) => ({
        ...g,
        asignaturas: [...g.asignaturas].map(([fk_tasignatura, asignatura]) => ({ fk_tasignatura, asignatura })),
      })),
    })
  }),

  http.get("*/api/eval-col/asistencias/por-grupo/periodos", async () => {
    await delay(150)
    return HttpResponse.json({ rows: periodosEvaluacionGrupo() })
  }),

  http.get("*/api/eval-col/asistencias/por-grupo", async ({ request }) => {
    await delay(300)
    const url = new URL(request.url)
    const asignatura = url.searchParams.get("ASIGNATURA")
    return HttpResponse.json({
      rows: generarAsistenciaPorGrupo(
        Number(url.searchParams.get("GRUPO")),
        Number(url.searchParams.get("PERIODO")),
        asignatura ? Number(asignatura) : null,
      ),
    })
  }),

  http.get("*/api/eval-col/asistencias/resumen-horas", async ({ request }) => {
    await delay(200)

    const url = new URL(request.url)
    const sede = Number(url.searchParams.get("SEDE") ?? 0)
    const fechaParam = url.searchParams.get("FECHA")
    const fecha = fechaParam ? new Date(fechaParam) : new Date()

    const resumen: ResumenHoras = generarResumenHoras(sede, fecha, url.searchParams.get("MIAS") === "true")
    return HttpResponse.json(resumen)
  }),

  http.post("*/api/eval-col/asistencias/registrar", async ({ request }) => {
    await delay(300)

    const body = (await request.json()) as AsistenciaRegistrarRequest
    const afectados = registrarAsistenciaManual(body)

    return HttpResponse.json(afectados)
  }),

 
  http.get("*/api/eval-col/asistencias/sesion/estudiantes", async ({ request }) => {
    await delay(200)

    const url = new URL(request.url)
    const grupo = Number(url.searchParams.get("GRUPO") ?? 0)
    const asignatura = Number(url.searchParams.get("ASIGNATURA") ?? 0)
    const fecha = url.searchParams.get("FECHA") ?? ""
    const bloqueParam = url.searchParams.get("BLOQUE")

    return HttpResponse.json(
      generarEstudiantesSesion({
        GRUPO: grupo,
        ASIGNATURA: asignatura,
        FECHA: fecha,
        ...(bloqueParam != null && { BLOQUE: Number(bloqueParam) }),
      }),
    )
  }),

  // Como el real (V438): delega en el PATCH por registro, pero solo devuelve
  // el conteo, sin `solicitudes_pendientes`. El front ya no lo usa.
  http.post("*/api/eval-col/asistencias/editar-masivo", async ({ request }) => {
    await delay(250)

    const { IDS = [], ...body } = (await request.json()) as AsistenciaEditarRequest & { IDS?: number[] }
    for (const pk of IDS) editarAsistencia(pk, body)
    return HttpResponse.json(IDS.length)
  }),

  // Antes que el PATCH /:id genérico: MSW usa el primer match.
  http.patch("*/api/eval-col/asistencias/:id/justificar", async ({ request, params }) => {
    await delay(200)

    const error = justificarAsistencia(
      Number(params.id),
      (await request.json()) as { JUSTIFICACION: string | null; FUENTE: number | null },
    )
    if (error) return HttpResponse.json({ status: "error", message: error.message }, { status: error.status })
    return HttpResponse.json({ rows: [{ fn_asistencia_justificar: Number(params.id) }] })
  }),

  // Regla 75: en período no calificable abre la solicitud en vez de editar.
  http.patch("*/api/eval-col/asistencias/:id", async ({ request, params }) => {
    await delay(250)

    const respuesta = editarAsistencia(Number(params.id), (await request.json()) as AsistenciaEditarRequest)
    if (!respuesta) {
      return HttpResponse.json(
        { status: "error", message: "El registro de asistencia no existe o no está activo." },
        { status: 404 },
      )
    }
    return HttpResponse.json(respuesta)
  }),

  http.get("*/api/eval-col/aprobaciones/pendientes", async ({ request }) => {
    await delay(200)
    const tipo = new URL(request.url).searchParams.get("tipo")
    if (tipo === "CORRECCION_RESULTADO") return HttpResponse.json([...correccionesNotaPendientes])
    if (tipo) return HttpResponse.json(listarSolicitudes(tipo))
    return HttpResponse.json([
      ...listarSolicitudes(null).map((s) => ({ ...s, puede_resolver: true })),
      ...pendientesPlaneador(),
    ])
  }),

  http.get("*/api/eval-col/aprobaciones/:id", async ({ params }) => {
    await delay(200)
    const solicitud = detalleSolicitudPlaneador(Number(params.id))
    if (!solicitud) {
      return HttpResponse.json({ status: "error", message: "La solicitud no existe." }, { status: 404 })
    }
    return HttpResponse.json({ rows: [{ solicitud }] })
  }),

  http.post("*/api/eval-col/aprobaciones/:accion", async ({ request, params }) => {
    await delay(300)
    const { IDS = [], MOTIVO } = ((await request.json().catch(() => ({}))) ?? {}) as { IDS?: number[]; MOTIVO?: string }
    const aprobar = params.accion === "aprobar-masivo"
    if (!aprobar && !MOTIVO?.trim()) {
      return HttpResponse.json({ status: "error", message: "Indique el motivo del rechazo" }, { status: 400 })
    }
    const resueltas: number[] = []
    const fallidas: { id: number; codigo: string; error: string }[] = []
    for (const id of IDS) {
      if (esSolicitudPlaneador(id)) {
        if (resolverSolicitudPlaneador(id, aprobar, MOTIVO)) resueltas.push(id)
        else fallidas.push({ id, codigo: "22023", error: "La solicitud ya fue resuelta." })
      } else if (correccionesNotaPendientes.some((c) => c.pk_tsolicitud_aprobacion === id)) {
        resolverCorreccionesNota((c) => c.pk_tsolicitud_aprobacion === id)
        resueltas.push(id)
      } else if (resolverSolicitud(id, aprobar)) resueltas.push(id)
      else fallidas.push({ id, codigo: "22023", error: "La solicitud no existe o ya fue resuelta." })
    }
    return HttpResponse.json({ rows: [{ resultado: { resueltas, fallidas } }] })
  }),

  http.post("*/api/eval-col/aprobaciones/:id/:decision", async ({ request, params }) => {
    await delay(250)

    const { MOTIVO } = ((await request.json().catch(() => ({}))) ?? {}) as { MOTIVO?: string }
    const aprobar = params.decision === "aprobar"
    if (!aprobar && !MOTIVO?.trim()) {
      return HttpResponse.json(
        { status: "error", message: "Debe indicar el motivo del rechazo." },
        { status: 400 },
      )
    }
    const resultado = resolverSolicitud(Number(params.id), aprobar)
    if (!resultado) {
      return HttpResponse.json(
        { status: "error", message: "La solicitud no existe o ya fue resuelta." },
        { status: 404 },
      )
    }
    return HttpResponse.json(resultado)
  }),
]

