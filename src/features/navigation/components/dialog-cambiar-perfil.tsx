import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import { paths } from "@/config/paths"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { XIcon } from "@/components/ui/icons"
import { cambiarPerfil } from "@/features/navigation/api/mutations/cambiar-perfil"
import { SelectorPerfiles } from "@/features/navigation/components/selector-perfiles"
import type { Perfil } from "@/features/navigation/lib/perfil"

/** Cambio de perfil desde el menú del usuario: sobre la pantalla actual, sin navegar. */
export function DialogCambiarPerfil({
  open,
  onOpenChange,
  email,
  perfiles,
  perfilActual,
  perfilesCuenta,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  email: string
  perfiles: Perfil[]
  perfilActual: Perfil | null
  perfilesCuenta?: readonly string[] | null
}) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Con qué perfil desea entrar?</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <SelectorPerfiles
            perfiles={perfiles}
            marcado={perfilActual}
            etiquetaMarcado="Perfil actual"
            perfilesCuenta={perfilesCuenta}
            onElegir={async (perfil) => {
              if (perfil !== perfilActual) {
                // Primero el token con el perfil: lo que pida la pantalla nueva ya sale con sus permisos.
                await cambiarPerfil(queryClient, email, perfil)
                // Menú y datos cambian por completo: la pantalla actual puede no existir en el perfil nuevo.
                navigate({ to: paths.app.root.getHref() })
              }
              onOpenChange(false)
            }}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" color="neutral" onClick={() => onOpenChange(false)}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
