import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { conParametros } from "@/features/portal/academico/api/query/consulta"
import { portalAcademicoKeys } from "@/features/portal/academico/api/query-keys"
import type { FilaHorario } from "@/features/portal/academico/api/types"

const DIAS = ["lun", "mar", "mie", "jue", "vie", "sab"] as const

type HorarioRow = {
  orden: number
  tipo: "BLOQUE" | "RECESO"
  franja: string | null
  leyenda: string | null
  jornada: string | null
  responsable: string | null
} & Partial<Record<`${(typeof DIAS)[number]}_${"asignatura" | "docente"}`, string | null>>

const toFila = (r: HorarioRow): FilaHorario => ({
  orden: r.orden,
  tipo: r.tipo,
  franja: r.franja ?? "",
  leyenda: r.leyenda ?? "",
  dias: DIAS.map((d) => ({ asignatura: r[`${d}_asignatura`] ?? "", docente: r[`${d}_docente`] ?? "" })),
  jornada: r.jornada ?? "",
  responsable: r.responsable ?? "",
})

export function useHorarioPortalQuery(matriculaId: number) {
  return useQuery({
    queryKey: portalAcademicoKeys.horario(matriculaId),
    queryFn: async () =>
      (await evalCol.getRows<HorarioRow>(conParametros("/portal/horario", { MATRICULA: matriculaId }))).map(
        toFila,
      ),
  })
}
