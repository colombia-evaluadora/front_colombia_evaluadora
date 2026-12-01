import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { FloppyDiskIcon, XIcon } from "@/components/ui/icons"

import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"
import { FormularioAbrirCaso } from "@/features/gestion-estudiantil/reintegracion/components/formulario-abrir-caso"
import { useAbrirCasoForm } from "@/features/gestion-estudiantil/reintegracion/hooks/use-abrir-caso-form"

function AbrirCasoContent() {
  const f = useAbrirCasoForm()
  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Reintegración"
          action={
            <div className="flex shrink-0 items-center gap-2">
              {/* Sin cambios: «Cerrar» (vuelve a la bandeja) y Guardar deshabilitado; con cambios, «Cancelar» deshace. */}
              <Button
                size="sm"
                type="button"
                variant="outline"
                color="neutral"
                disabled={f.pending}
                onClick={f.hayCambios ? f.deshacer : f.volver}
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
            </div>
          }
        >
          Abrir caso
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody>
        <FormularioAbrirCaso f={f} />
      </TableScreenBody>
    </>
  )
}

/** Abrir caso de reintegración (§10.1): apertura manual sobre una matrícula Cursando sin caso abierto. */
export function AbrirCasoPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <AbrirCasoContent />
      </TableScreen>
    </NoticeProvider>
  )
}
