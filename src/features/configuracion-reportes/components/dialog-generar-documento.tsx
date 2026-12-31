import { useState } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FilePdfIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { formatDateValue } from "@/lib/date-value"

import { useGenerarDocumentoCreado } from "@/features/configuracion-reportes/api/mutations/generar-documento-creado"
import type { DocumentoCreado, GenerarDocumentoVars } from "@/features/configuracion-reportes/api/types-plantillas"
import { CampoTextoContador } from "@/features/configuracion-reportes/components/campos-documento"
import { fechaDocumento } from "@/features/configuracion-reportes/lib/formato"
import { DIRIGIDA_MAX, DIRIGIDA_MIN, DIRIGIDA_POR_DEFECTO, dirigidaValida, mensajeGenerado } from "@/features/configuracion-reportes/lib/generar"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"

/** «Generar [Nombre]» con Dirigida a (R.2.CRE.5 y 6): a quién va dirigido y la fecha, que pone el sistema; descarga el PDF. */
export function DialogGenerarDocumento({
  documento,
  registro,
  nombre,
  detalle,
  establecimiento,
  onClose,
}: {
  documento: DocumentoCreado
  registro: GenerarDocumentoVars["registro"]
  /** El estudiante o el funcionario. */
  nombre: string
  /** Lo que lo identifica: «Ana Pérez · 6°A», «Luis Castro · CC 91456782 · Activo». */
  detalle: string
  establecimiento?: number | null
  onClose: () => void
}) {
  const { notify } = useNotify()
  const generar = useGenerarDocumentoCreado()
  const [dirigidaA, setDirigidaA] = useState(DIRIGIDA_POR_DEFECTO)
  const valida = dirigidaValida(dirigidaA)

  const confirmar = () =>
    generar.mutate(
      { documentoId: documento.id, registro, dirigidaA, establecimiento },
      {
        onSuccess: () => {
          notify(mensajeGenerado(documento.nombre, nombre), { variant: "success" })
          onClose()
        },
      },
    )

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && !generar.isPending && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{documento.accion}</DialogTitle>
          <DialogDescription className="font-semibold text-foreground">{detalle}</DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={generar.error} />
        <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
          <CampoTextoContador
            id="generar-dirigida"
            label="Dirigida a"
            required
            max={DIRIGIDA_MAX}
            value={dirigidaA}
            onChange={setDirigidaA}
            description="Se puede cambiar; p. ej. el nombre de la entidad que la pide."
            error={valida ? undefined : `Dirigida a debe tener entre ${DIRIGIDA_MIN} y ${DIRIGIDA_MAX} caracteres.`}
            disabled={generar.isPending}
          />
          <CampoSoloLectura id="generar-fecha" label="Fecha de expedición" valor={fechaDocumento(formatDateValue(new Date()))} />
        </div>
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" color="neutral" disabled={generar.isPending} onClick={onClose}>
              <XIcon data-icon="inline-start" />
              Cancelar
            </Button>
            <Button type="button" disabled={!valida || generar.isPending} onClick={confirmar}>
              {generar.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <FilePdfIcon data-icon="inline-start" />}
              Generar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
