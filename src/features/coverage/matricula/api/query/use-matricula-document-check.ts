import { env } from "@/config/env"
import { api } from "@/lib/api-client"
import { evalCol } from "@/lib/eval-col-client"
import { anioDePeriodo } from "@/features/coverage/matricula/utils/retiro-otro-establecimiento"
import type {
  Matricula,
  MatriculaDocumentCheckResult,
  MatriculaStatus,
} from "@/features/coverage/matricula/api/types/matricula"

/** Fila de `fn_matricula_existente` (SSO V178): matrículas vigentes del documento, la más reciente primero. */
interface MatriculaExistenteRow {
  id: number
  documento: string
  institucion: string
  sede: string
  grado_codigo: number | null
  grado: string
  grupo: string
  estado: string
  periodo_id: number
  periodo: string
  otro_establecimiento: boolean
}

/**
 * Consulta puntual (no un `useQuery`): se dispara desde un `useEffect` con
 * debounce apenas el usuario termina de escribir el documento del
 * estudiante, no en cada tecla — ver `add-matricula-page.tsx`. Es solo el
 * aviso previo (C.1.AGR.6): el back rechaza igual el duplicado al guardar.
 */
export async function checkMatriculaByDocument(documentNumber: string): Promise<MatriculaDocumentCheckResult> {
  if (env.ENABLE_API_MOCKING) {
    return api.get("/coverage/matricula/check", { params: { documentNumber } })
  }
  const rows = await evalCol.getRows<MatriculaExistenteRow>(
    `/cobertura-academica/matricula/existente?DOCUMENTO=${encodeURIComponent(documentNumber)}`,
  )
  const [r] = rows
  if (!r) return { exists: false, matricula: null, periodo: null, cursandoOtros: [] }
  // Solo lo que usan los avisos de duplicado y de solicitud de retiro; el resto no aplica aquí.
  const matricula = {
    id: String(r.id),
    documentNumber: r.documento,
    institution: r.institucion,
    campus: r.sede,
    grade: r.grado_codigo ?? 0,
    group: r.grupo,
    status: r.estado as MatriculaStatus,
  } as Matricula
  return {
    exists: true,
    matricula,
    periodo: { id: r.periodo_id, label: r.periodo },
    cursandoOtros: rows
      .filter((m) => m.otro_establecimiento && m.estado === "Cursando")
      .map((m) => ({ institucion: m.institucion, anio: anioDePeriodo(m.periodo) })),
  }
}
