import { useSyncExternalStore } from "react"

import { Button } from "@/components/ui/button"
import { InfoIcon } from "@/components/ui/icons"
import { updateRequiredStore } from "@/lib/app-version"
import { actualizarVersion, versionNuevaStore } from "@/lib/offline/sw-update"

/** Hay una versión nueva en espera: se aplica solo cuando la persona lo pide. */
export function NewVersionBanner() {
  const estado = useSyncExternalStore(versionNuevaStore.subscribe, versionNuevaStore.get)
  const obligatoria = useSyncExternalStore(updateRequiredStore.subscribe, updateRequiredStore.get)
  if (estado === "ninguna" || obligatoria) return null
  return (
    <div
      role="status"
      className="mr-4 mb-3 max-md:ml-4 rounded-md border border-primary-stroke flex items-center gap-2 bg-primary-22 px-4 py-2 text-sm text-foreground [&>svg]:text-primary"
    >
      <InfoIcon className="size-4 shrink-0" aria-hidden />
      <p className="grow">
        Hay una nueva versión de Colombia Evaluadora.
        {estado === "esperando" && " Se aplicará al terminar de sincronizar."}
      </p>
      {estado === "lista" && (
        <Button variant="outline" onClick={actualizarVersion}>
          Actualizar
        </Button>
      )}
    </div>
  )
}
