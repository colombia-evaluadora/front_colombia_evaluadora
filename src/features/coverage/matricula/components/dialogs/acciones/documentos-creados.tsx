import { OnlineOnlyAction } from "@/components/offline/online-only-action"
import { FilePdfIcon } from "@/components/ui/icons"

import { useDocumentosCreadosQuery } from "@/features/configuracion-reportes/api/query/use-documentos-creados-query"
import { DialogGenerarDocumento } from "@/features/configuracion-reportes/components/dialog-generar-documento"
import { useGenerarDocumento } from "@/features/configuracion-reportes/hooks/use-generar-documento"
import { generablesEn } from "@/features/configuracion-reportes/lib/generar"
import type { Matricula } from "@/features/coverage/matricula/api/types/matricula"
import { BotonAccion } from "@/features/coverage/matricula/components/dialogs/acciones/boton-accion"
import { nombreDe } from "@/features/coverage/matricula/components/dialogs/acciones/compartido"
import { useMatriculaGradeLabel } from "@/features/coverage/matricula/hooks/use-matricula-grade-label"

/**
 * «Generar [Nombre]» de los documentos creados en Plantillas base (R.2.CRE.5), si el estado de la matrícula está entre los
 * elegidos. La lista es una sola consulta para todas las filas.
 */
export function AccionesDocumentosCreados({ matricula }: { matricula: Matricula }) {
  const { data } = useDocumentosCreadosQuery("MATRICULA")
  const { generar, generando, enModal, cerrarModal } = useGenerarDocumento()
  const gradeLabel = useMatriculaGradeLabel()
  const nombre = nombreDe(matricula)

  return (
    <>
      {generablesEn(data, matricula.status).map((documento) => (
        <OnlineOnlyAction key={documento.id}>
          <BotonAccion
            modo="icon"
            label={documento.accion}
            ariaLabel={`${documento.accion} de ${nombre}`}
            Icon={FilePdfIcon}
            disabled={generando}
            onClick={() =>
              generar({
                documento,
                registro: { fuente: "MATRICULA", id: Number(matricula.id) },
                nombre,
                detalle: [nombre, gradeLabel(matricula.grade), matricula.group, matricula.anio].filter(Boolean).join(" · "),
              })
            }
          />
        </OnlineOnlyAction>
      ))}
      {enModal && <DialogGenerarDocumento {...enModal} onClose={cerrarModal} />}
    </>
  )
}
