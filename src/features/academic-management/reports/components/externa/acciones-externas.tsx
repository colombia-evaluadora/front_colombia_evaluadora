import * as React from "react"

import { AccionBarra } from "@/components/layout/acciones-secundarias"
import { FileUploadOutlinedIcon } from "@/components/ui/icons"

import {
  DialogCorregirExterna,
  type NotaExternaACorregir,
} from "@/features/academic-management/reports/components/externa/dialog-corregir-externa"
import {
  DialogRegistrarExternas,
  type PeriodoExterna,
} from "@/features/academic-management/reports/components/externa/dialog-registrar-externas"

interface AccionesExternasProps {
  grupoId: number
  grupoEtiqueta: string
  /** Períodos reales marcados, con nombre: el modal de registro elige entre ellos. */
  periodos: PeriodoExterna[]
  /** Muestra el botón «Notas externas» (permiso de edición y áreas externas en el grupo). */
  mostrarBoton: boolean
  corregir: NotaExternaACorregir | null
  onCerrarCorreccion: () => void
}

/** Botón «Notas externas» de la barra y los diálogos de registrar y corregir. */
export function AccionesExternas({
  grupoId,
  grupoEtiqueta,
  periodos,
  mostrarBoton,
  corregir,
  onCerrarCorreccion,
}: AccionesExternasProps) {
  const [registrarAbierto, setRegistrarAbierto] = React.useState(false)
  return (
    <>
      {mostrarBoton && (
        <AccionBarra
          icono={<FileUploadOutlinedIcon />}
          texto="Notas externas"
          soloEnLinea
          onClick={() => setRegistrarAbierto(true)}
        />
      )}
      <DialogRegistrarExternas
        open={registrarAbierto}
        onOpenChange={setRegistrarAbierto}
        grupoId={grupoId}
        grupoEtiqueta={grupoEtiqueta}
        periodos={periodos}
      />
      <DialogCorregirExterna objetivo={corregir} onOpenChange={(open) => !open && onCerrarCorreccion()} />
    </>
  )
}
