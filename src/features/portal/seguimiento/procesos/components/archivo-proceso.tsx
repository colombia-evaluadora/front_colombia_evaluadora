import { RecursoEnlace } from "@/features/portal/academico/agenda/components/recurso-enlace"
import type { ArchivoProceso } from "@/features/portal/seguimiento/procesos/api/types"

/** Archivo de una prueba o de un acto: se abre con el token de vista del file-service. */
export function ArchivoDelProceso({ archivo }: { archivo: ArchivoProceso }) {
  return <RecursoEnlace nombre={archivo.nombre} archivoId={archivo.archivoId} />
}
