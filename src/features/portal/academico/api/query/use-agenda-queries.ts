import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { conParametros, dia } from "@/features/portal/academico/api/query/consulta"
import { portalAcademicoKeys } from "@/features/portal/academico/api/query-keys"
import type {
  ActividadAgenda,
  ActividadProxima,
  DetalleActividad,
  RecursoActividad,
  ResultadoActividad,
  ResultadoAgenda,
} from "@/features/portal/academico/api/types"

interface AgendaRow {
  id: number
  titulo: string
  asignatura: string | null
  fecha_inicio: string
  fecha_cierre: string
  con_resultado: boolean | null
}

interface RecursoRow {
  tipo: "ARCHIVO" | "URL"
  nombre: string | null
  archivo_id: number | null
  url: string | null
}

interface ProximaRow {
  id: number
  titulo: string
  descripcion: string | null
  asignatura: string | null
  fecha_inicio: string
  fecha_cierre: string
  recursos: RecursoRow[] | null
}

interface ResultadoRow {
  id: number
  titulo: string
  asignatura: string | null
  fecha_cierre: string
  resultado: number | null
  resultado_original: number | null
  valoracion: string | null
  momento: string | null
  registrado_at: string | null
}

interface DetalleRow extends ProximaRow {
  formativo: boolean | null
  resultado: {
    nota: number | null
    nota_original: number | null
    valoracion: string | null
    momento: string | null
    registrado_at: string | null
    enlace: string | null
    evidencias: Array<{ archivo_id: number; nombre: string }> | null
  } | null
}

const toRecurso = (r: RecursoRow): RecursoActividad => ({
  tipo: r.tipo,
  nombre: r.nombre ?? "",
  archivoId: r.archivo_id,
  url: r.url,
})

const toProxima = (r: ProximaRow): ActividadProxima => ({
  id: r.id,
  titulo: r.titulo,
  descripcion: r.descripcion ?? "",
  asignatura: r.asignatura ?? "",
  fechaInicio: dia(r.fecha_inicio),
  fechaCierre: dia(r.fecha_cierre),
  recursos: (r.recursos ?? []).map(toRecurso),
})

const toResultadoActividad = (r: NonNullable<DetalleRow["resultado"]>): ResultadoActividad => ({
  nota: r.nota,
  notaOriginal: r.nota_original,
  valoracion: r.valoracion,
  momento: r.momento,
  registradoAt: r.registrado_at,
  enlace: r.enlace,
  evidencias: (r.evidencias ?? []).map((e) => ({ archivoId: e.archivo_id, nombre: e.nombre })),
})

/** Actividades asignadas a la matrícula cuya ventana toca el rango visible del calendario. */
export function useAgendaRangoQuery(matriculaId: number, desde: string, hasta: string) {
  return useQuery({
    queryKey: portalAcademicoKeys.agenda.rango(matriculaId, desde, hasta),
    queryFn: async (): Promise<ActividadAgenda[]> =>
      (
        await evalCol.getRows<AgendaRow>(
          conParametros("/portal/agenda", { MATRICULA: matriculaId, DESDE: desde, HASTA: hasta }),
        )
      ).map((r) => ({
        id: r.id,
        titulo: r.titulo,
        asignatura: r.asignatura ?? "",
        fechaInicio: dia(r.fecha_inicio),
        fechaCierre: dia(r.fecha_cierre),
        conResultado: r.con_resultado === true,
      })),
    placeholderData: (previa) => previa,
  })
}

export function useAgendaProximasQuery(matriculaId: number) {
  return useQuery({
    queryKey: portalAcademicoKeys.agenda.proximas(matriculaId),
    queryFn: async () =>
      (
        await evalCol.getRows<ProximaRow>(
          conParametros("/portal/agenda/proximas", { MATRICULA: matriculaId }),
        )
      ).map(toProxima),
  })
}

export function useAgendaResultadosQuery(matriculaId: number) {
  return useQuery({
    queryKey: portalAcademicoKeys.agenda.resultados(matriculaId),
    queryFn: async (): Promise<ResultadoAgenda[]> =>
      (
        await evalCol.getRows<ResultadoRow>(
          conParametros("/portal/agenda/resultados", { MATRICULA: matriculaId }),
        )
      ).map((r) => ({
        id: r.id,
        titulo: r.titulo,
        asignatura: r.asignatura ?? "",
        fechaCierre: dia(r.fecha_cierre),
        resultado: r.resultado,
        resultadoOriginal: r.resultado_original,
        valoracion: r.valoracion,
        momento: r.momento,
        registradoAt: r.registrado_at,
      })),
  })
}

export function useAgendaActividadQuery(matriculaId: number, id: number | undefined) {
  return useQuery({
    queryKey: portalAcademicoKeys.agenda.actividad(matriculaId, id ?? "none"),
    queryFn: async (): Promise<DetalleActividad | null> => {
      const [fila] = await evalCol.getRows<DetalleRow>(
        conParametros(`/portal/agenda/actividades/${id}`, { MATRICULA: matriculaId }),
      )
      if (!fila) return null
      return {
        ...toProxima(fila),
        formativo: fila.formativo === true,
        resultado: fila.resultado ? toResultadoActividad(fila.resultado) : null,
      }
    },
    enabled: id != null,
  })
}
