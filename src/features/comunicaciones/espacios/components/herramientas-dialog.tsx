import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { XIcon } from "@/components/ui/icons"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { MarcoOpciones } from "@/components/marco-opciones"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useGuardarHerramientas } from "@/features/comunicaciones/espacios/api/mutations/use-acciones-espacio"
import { useConfiguracionEspacioQuery } from "@/features/comunicaciones/espacios/api/query/use-espacios-query"
import type { ConfiguracionEspacio, HerramientaEspacio } from "@/features/comunicaciones/espacios/api/types"
import { herramientasParaGuardar } from "@/features/comunicaciones/espacios/lib/herramientas-espacio"

/**
 * [⚙ Herramientas] del espacio (M.3.HER.1): solo el Responsable de enseñanza propietario. Añade
 * herramientas disponibles; deshabilitar una con contenido detiene nuevas aportaciones y conserva su
 * consulta (Sección 5.1). Usa el mismo guardado que el Bloque 4 del Planeador.
 */
export function HerramientasDialog({ actividadId, onClose }: { actividadId: number; onClose: () => void }) {
  const { data: config, isPending, isError } = useConfiguracionEspacioQuery(actividadId)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Herramientas del espacio</DialogTitle>
          <DialogDescription>
            Deshabilitar una herramienta con contenido detiene nuevas aportaciones y conserva lo escrito.
          </DialogDescription>
        </DialogHeader>
        {isPending ? null : isError || !config ? (
          <>
            <p className="text-sm text-red">No se pudo cargar la configuración del espacio.</p>
            <DialogFooter>
              <Button variant="outline" color="neutral" onClick={onClose}>
                <XIcon data-icon="inline-start" />
                Cerrar
              </Button>
            </DialogFooter>
          </>
        ) : (
          <Formulario actividadId={actividadId} config={config} onClose={onClose} />
        )}
      </DialogContent>
    </Dialog>
  )
}

function Formulario({
  actividadId,
  config,
  onClose,
}: {
  actividadId: number
  config: ConfiguracionEspacio
  onClose: () => void
}) {
  const { notify } = useNotify()
  const guardar = useGuardarHerramientas(actividadId)
  const [elegidas, setElegidas] = useState<HerramientaEspacio[]>(config.herramientas)
  const bloqueado = !config.puedeEditar || guardar.isPending
  const aGuardar = herramientasParaGuardar(elegidas, config.disponibles)

  return (
    <>
      <ErrorNoticeBanner
        error={guardar.isError ? guardar.error : null}
        fallback={guardar.isError ? getErrorMessage(guardar.error) : undefined}
      />
      <MarcoOpciones id="herramientas-espacio" label="Herramientas" contentClassName="flex-col items-start">
        {(config.disponibles ?? []).map((h) => (
          <label key={h.codigo} className="flex items-center gap-2 text-sm">
            <Checkbox
              disabled={bloqueado}
              checked={elegidas.includes(h.codigo)}
              onCheckedChange={(marcada) =>
                setElegidas(marcada ? [...elegidas, h.codigo] : elegidas.filter((x) => x !== h.codigo))
              }
            />
            {h.nombre}
          </label>
        ))}
      </MarcoOpciones>
      <DialogFooter>
        <Button variant="outline" color="neutral" onClick={onClose} disabled={guardar.isPending}>
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
        <Button
          disabled={bloqueado || aGuardar.length === 0}
          aria-busy={guardar.isPending}
          onClick={() =>
            guardar.mutate(aGuardar, {
              onSuccess: () => {
                notify("Herramientas del espacio actualizadas.")
                onClose()
              },
            })
          }
        >
          Guardar
        </Button>
      </DialogFooter>
    </>
  )
}
