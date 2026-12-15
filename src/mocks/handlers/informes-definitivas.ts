import { http, HttpResponse, delay } from "msw"

import {
  CIERRE_DEFINITIVAS_PENDIENTES,
  CIERRE_HABILITACIONES_PENDIENTES,
  ORIGEN_HOMOLOGADA,
  PENDIENTES_ESTUDIANTES,
  PENDIENTES_RESPONSABLES,
  PENDIENTES_RESUMEN,
  SIN_CALIFICAR_DEF2,
  SOLICITUD_PENDIENTE_6A,
  cerrarSinCalificarMock,
  estadoPeriodoDe,
  nombreGrupoMock,
  nombrePeriodoMock,
  sinNotaFinalVigentes,
} from "@/mocks/db/informes-definitivas"
import { ASIGNATURAS_INFORME, ESTUDIANTES_INFORME } from "@/mocks/db/informes"

/**
 * Mocks de las rutas nuevas de Informes: pendientes, vista previa de definitivas,
 * origen de homologadas y cierre académico. Mismo sobre `{rows: [...]}` que el resto.
 */
const URL = (path: string) => `/api/eval-col/informes/${path}`

interface AlcanceBody {
  GRUPOS?: number[] | null
  PERIODOS?: number[] | null
  FK_TSEDE?: number | null
  ANIO?: number | null
  FK_TLV_JORNADA?: number | null
  LIMITE?: number | null
  OFFSET?: number | null
}

const error = (status: number, message: string) => HttpResponse.json({ status: "error", message }, { status })

const enGrupos = (grupos: number[] | null | undefined, grupoId: number) => !grupos?.length || grupos.includes(grupoId)
const enPeriodos = (periodos: number[] | null | undefined, periodoId: number) =>
  !periodos?.length || periodos.includes(periodoId)

function pagina<T>(filas: T[], body: AlcanceBody) {
  const offset = body.OFFSET ?? 0
  return filas.slice(offset, body.LIMITE == null ? undefined : offset + Math.max(body.LIMITE, 1))
}

/** Sin grupos hace falta sede, año y jornada (22023 en el backend, 400 por la pasarela). */
function sinAlcance(body: AlcanceBody) {
  return !body.GRUPOS?.length && (body.FK_TSEDE == null || body.ANIO == null || body.FK_TLV_JORNADA == null)
}

export const informesDefinitivasHandlers = [
  http.post(URL("pendientes/resumen"), async ({ request }) => {
    await delay(150)
    const body = (await request.json()) as AlcanceBody
    if (!body.GRUPOS?.length) return error(400, "Indique los grupos")
    const rows = PENDIENTES_RESUMEN.filter((r) => enPeriodos(body.PERIODOS, r.fk_tperiodo_evaluacion))
    return HttpResponse.json({ rows })
  }),

  http.post(URL("pendientes/responsables"), async ({ request }) => {
    await delay(150)
    const body = (await request.json()) as AlcanceBody
    const filas = PENDIENTES_RESPONSABLES.filter(
      (r) => enGrupos(body.GRUPOS, r.fk_tgrupo) && enPeriodos(body.PERIODOS, r.fk_tperiodo_evaluacion),
    )
    return HttpResponse.json({ rows: pagina(filas, body) })
  }),

  http.post(URL("pendientes/estudiantes"), async ({ request }) => {
    await delay(150)
    const body = (await request.json()) as AlcanceBody
    const filas = PENDIENTES_ESTUDIANTES.filter(
      (e) => enGrupos(body.GRUPOS, e.fk_tgrupo) && enPeriodos(body.PERIODOS, e.fk_tperiodo_evaluacion),
    )
    return HttpResponse.json({ rows: pagina(filas, body) })
  }),

  // DEF.1 con solicitud pendiente (6°A · PE2) y DEF.2 con notas Sin calificar (6°B · PE2).
  http.post(URL("definitivas/previsualizar"), async ({ request }) => {
    await delay(200)
    const body = (await request.json()) as { FK_TGRUPO: number; FK_TPERIODO_EVALUACION: number }
    if (!ESTUDIANTES_INFORME.some((e) => e.grupoId === body.FK_TGRUPO)) {
      return error(404, "No se encontró el grupo solicitado")
    }
    const estado = estadoPeriodoDe(body.FK_TGRUPO, body.FK_TPERIODO_EVALUACION)
    const conSolicitud = body.FK_TGRUPO === 502
    const asignaturas = ASIGNATURAS_INFORME.filter((a) => a.grupoId === body.FK_TGRUPO).length
    return HttpResponse.json({
      rows: [
        {
          grupo: nombreGrupoMock(body.FK_TGRUPO),
          periodo: nombrePeriodoMock(body.FK_TPERIODO_EVALUACION),
          estado_periodo: estado,
          estudiantes: ESTUDIANTES_INFORME.filter((e) => e.grupoId === body.FK_TGRUPO).length,
          asignaturas,
          asignaturas_con_nota_completa: conSolicitud ? asignaturas : asignaturas - 1,
          solicitudes_pendientes: estado === "SIN_DEFINITIVAS" && conSolicitud ? [SOLICITUD_PENDIENTE_6A] : [],
          sin_calificar: estado === "SIN_DEFINITIVAS" && !conSolicitud ? SIN_CALIFICAR_DEF2 : [],
          puede_guardar: estado === "SIN_DEFINITIVAS",
          motivo_no_puede:
            estado === "NO_CALIFICADO"
              ? "El período aún no está No calificable."
              : estado === "CON_DEFINITIVAS"
                ? "Las definitivas ya están guardadas."
                : null,
        },
      ],
    })
  }),

  http.post(URL("homologada/origen"), async ({ request }) => {
    await delay(150)
    const body = (await request.json()) as { FK_TMATRICULA: number; FK_TMATRICULA_NOTA_HOMOLOGADA: number }
    if (!ESTUDIANTES_INFORME.some((e) => e.matriculaId === body.FK_TMATRICULA)) {
      return error(404, "No se encontró la matrícula solicitada")
    }
    return HttpResponse.json({ rows: [{ origen: ORIGEN_HOMOLOGADA }] })
  }),

  http.post(URL("cierre/definitivas-pendientes"), async ({ request }) => {
    await delay(150)
    const body = (await request.json()) as AlcanceBody
    if (sinAlcance(body)) return error(400, "Indique los grupos o la sede, el año y la jornada")
    return HttpResponse.json({ rows: CIERRE_DEFINITIVAS_PENDIENTES.filter((r) => enGrupos(body.GRUPOS, r.fk_tgrupo)) })
  }),

  http.post(URL("cierre/habilitaciones-pendientes"), async ({ request }) => {
    await delay(150)
    const body = (await request.json()) as AlcanceBody
    if (sinAlcance(body)) return error(400, "Indique los grupos o la sede, el año y la jornada")
    const filas = CIERRE_HABILITACIONES_PENDIENTES.filter((r) => enGrupos(body.GRUPOS, r.fk_tgrupo))
    return HttpResponse.json({ rows: pagina(filas, body).map((r) => ({ ...r, total: filas.length })) })
  }),

  http.post(URL("cierre/sin-nota-final"), async ({ request }) => {
    await delay(150)
    const body = (await request.json()) as AlcanceBody
    if (sinAlcance(body)) return error(400, "Indique los grupos o la sede, el año y la jornada")
    const filas = sinNotaFinalVigentes().filter((r) => enGrupos(body.GRUPOS, r.fk_tgrupo))
    return HttpResponse.json({ rows: pagina(filas, body) })
  }),

  http.post(URL("cierre/sin-calificar"), async ({ request }) => {
    await delay(250)
    const body = (await request.json()) as { FK_TMATRICULA: number; FK_TASIGNATURA: number; MOTIVO: string }
    const motivo = body.MOTIVO?.trim() ?? ""
    if (motivo.length < 10 || motivo.length > 500) return error(400, "El motivo debe tener entre 10 y 500 caracteres")
    if (cerrarSinCalificarMock(body.FK_TMATRICULA, body.FK_TASIGNATURA) === "yaCerrada") {
      return error(409, "La asignatura ya está cerrada como Sin calificar")
    }
    return HttpResponse.json({
      rows: [
        {
          pk_tasignatura_cierre_sin_calificar: 1,
          fk_tmatricula: body.FK_TMATRICULA,
          fk_tasignatura: body.FK_TASIGNATURA,
          asignatura: "Inglés",
          motivo,
        },
      ],
    })
  }),
]
