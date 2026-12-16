import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { informesKeys } from "@/features/academic-management/reports/api/query-keys"
import type { AdscripcionNota } from "@/features/academic-management/reports/api/types/externa"

interface AdscripcionRow {
  fk_tmatricula: number
  fk_tmatricula_complementaria: number | null
  fk_testablecimiento: number | null
  establecimiento: string | null
  titulo: string | null
  fk_tasignatura: number | null
  asignatura: string | null
  fk_tperiodo_evaluacion: number | null
  periodo_nombre: string | null
  fk_tperiodo_complementaria: number | null
  estado_nota: string | null
  nota_porcentaje: number | null
  nota_homologada: number | null
  valoracion_nombre: string | null
  resultado_final: string | null
}

async function fetchAdscripcionGrupo(grupoId: number): Promise<AdscripcionNota[]> {
  const rows = await evalCol.postRows<AdscripcionRow>("/informes/adscripcion", { FK_TGRUPO: grupoId })
  return rows.map((row) => ({
    matriculaId: row.fk_tmatricula,
    matriculaComplementariaId: row.fk_tmatricula_complementaria,
    establecimientoId: row.fk_testablecimiento,
    establecimiento: row.establecimiento,
    titulo: row.titulo,
    asignaturaId: row.fk_tasignatura,
    asignatura: row.asignatura,
    periodoId: row.fk_tperiodo_evaluacion,
    periodoNombre: row.periodo_nombre,
    periodoComplementariaId: row.fk_tperiodo_complementaria,
    estadoNota: row.estado_nota,
    notaPorcentaje: row.nota_porcentaje,
    notaHomologada: row.nota_homologada,
    valoracionNombre: row.valoracion_nombre,
    resultadoFinal: row.resultado_final,
  }))
}

/** `POST /informes/adscripcion` con `FK_TGRUPO`: las notas de adscripción de todo el grupo en una llamada. */
export function useAdscripcionGrupoQuery(grupoId: number, enabled: boolean) {
  return useQuery({
    queryKey: informesKeys.adscripcionGrupo({ grupoId }),
    queryFn: () => fetchAdscripcionGrupo(grupoId),
    staleTime: 1000 * 30,
    enabled,
  })
}
