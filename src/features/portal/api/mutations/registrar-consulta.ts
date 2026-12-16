import { evalCol } from "@/lib/eval-col-client"

/**
 * `POST /portal/consultas`: el acudiente abrió una sección de la información de su estudiante. Alimenta la Regularidad
 * de consulta del Responsable de grupo. En segundo plano: un fallo no avisa ni interrumpe la consulta.
 */
export const registrarConsulta = (matriculaId: number, seccion: string) =>
  evalCol.postRow<{ ok: boolean }>("/portal/consultas", { FK_TMATRICULA: matriculaId, SECCION: seccion }, { background: true })
