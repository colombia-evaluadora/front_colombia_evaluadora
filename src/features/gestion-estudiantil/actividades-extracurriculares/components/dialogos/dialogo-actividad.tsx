import { useState } from "react"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FloppyDiskIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"

import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"
import { useActividadQuery } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/query/use-actividades-query"
import type { ActividadDetalle } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { FormularioActividad } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/form/formulario-actividad"
import { useActividadForm } from "@/features/gestion-estudiantil/actividades-extracurriculares/hooks/use-actividad-form"

const ANCHO = "sm:max-w-3xl"

/**
 * Nueva actividad (sin `actividadId`) o Modificar actividad (G.5.ACT.NUE), en un modal sobre el listado o el detalle.
 * Al crear se va al detalle de la actividad nueva; al modificar, el modal se cierra y la pantalla avisa.
 */
export function DialogoActividad({ actividadId, onClose }: { actividadId?: number; onClose: () => void }) {
  const q = useActividadQuery(actividadId)

  if (actividadId == null) return <ContenidoActividad onClose={onClose} />

  if (q.isPending || q.isError || !q.data || !q.data.puede_editar)
    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent showCloseButton={false} className={ANCHO}>
          <DialogHeader>
            <DialogTitle>Modificar actividad</DialogTitle>
          </DialogHeader>
          {q.isPending ? (
            <Skeleton className="h-72" />
          ) : (
            <ErrorNoticeBanner
              error={q.error ?? true}
              fallback={q.data ? "No tiene permiso para modificar esta actividad." : "No se encontró la actividad solicitada."}
            />
          )}
          <DialogFooter>
            <Button size="sm" type="button" variant="outline" color="neutral" onClick={onClose}>
              <XIcon data-icon="inline-start" />
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )

  return <ContenidoActividad key={q.data.id} actividad={q.data} onClose={onClose} />
}

function ContenidoActividad({ actividad, onClose }: { actividad?: ActividadDetalle; onClose: () => void }) {
  const f = useActividadForm(actividad, { alCerrar: onClose })
  // Cerrar con Esc o por fuera con cambios sin guardar: se pregunta antes de descartarlos.
  const [descartar, setDescartar] = useState(false)

  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (open || f.pending) return
          if (f.hayCambios) setDescartar(true)
          else onClose()
        }}
      >
        <DialogContent showCloseButton={false} className={ANCHO}>
          <DialogHeader>
            <DialogTitle>{actividad ? `Modificar — ${actividad.nombre}` : "Nueva actividad"}</DialogTitle>
          </DialogHeader>
          <div className="-mx-1 max-h-[65vh] overflow-y-auto px-1 pt-2">
            <FormularioActividad f={f} />
          </div>
          {/* «Guardar sin cambios = deshabilitado» (CLAUDE.md §13): sin cambios, «Cerrar»; con cambios, «Cancelar» deshace. */}
          <DialogFooter className="sm:items-center">
            <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
            <Button
              size="sm"
              type="button"
              variant="outline"
              color="neutral"
              disabled={f.pending}
              onClick={f.hayCambios ? f.deshacer : onClose}
            >
              <XIcon data-icon="inline-start" />
              {f.hayCambios ? "Cancelar" : "Cerrar"}
            </Button>
            <Button size="sm" type="button" disabled={f.pending || !f.hayCambios} onClick={f.guardar}>
              <IconoCarga cargando={f.pending}>
                <FloppyDiskIcon data-icon="inline-start" />
              </IconoCarga>
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDiscardDialog open={descartar} onOpenChange={setDescartar} onConfirm={onClose} />
    </>
  )
}
