import { useState } from "react"

import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FloppyDiskIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"

import { useAsignarRoles } from "@/features/administration/tarjetas-inicio/api/queries"
import type { RolOpcion, Tarjeta } from "@/features/administration/tarjetas-inicio/api/types"

const formatoPersonas = new Intl.NumberFormat("es-CO")

/**
 * S.14.ASI.1: modal de operación Asignar a roles. Vale para toda la instalación y funciona igual con una tarjeta
 * base que con una propia; cada rol muestra cuántas personas lo tienen (Regla 52).
 */
export function DialogAsignarRoles({
  tarjeta,
  roles,
  onClose,
  onGuardado,
}: {
  tarjeta: Tarjeta
  roles: RolOpcion[]
  onClose: () => void
  onGuardado: () => void
}) {
  const [marcados, setMarcados] = useState<number[]>(tarjeta.roles)
  const [notice, setNotice] = useState<Notice | null>(null)
  const asignar = useAsignarRoles()
  const cambio = JSON.stringify([...marcados].sort()) !== JSON.stringify([...tarjeta.roles].sort())

  const alternar = (pk: number, marcado: boolean) =>
    setMarcados((prev) => (marcado ? [...prev, pk] : prev.filter((x) => x !== pk)))

  async function guardar() {
    try {
      await asignar.mutateAsync({ id: tarjeta.pkTarjeta, roles: marcados })
      onGuardado()
    } catch (err) {
      setNotice({ id: Date.now(), message: getErrorMessage(err) })
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !asignar.isPending && onClose()}>
      <DialogContent className="sm:max-w-lg" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Asignar «{tarjeta.titulo}» a roles</DialogTitle>
          <DialogDescription>
            Marque los roles que recibirán la tarjeta. La verá solo quien tenga Acceso a {tarjeta.vistaOrigen || "su vista de origen"}.
          </DialogDescription>
        </DialogHeader>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />
        <ul className="grid max-h-[50vh] gap-1 overflow-y-auto">
          {roles.map((r) => (
            <li key={r.pkRol}>
              <label className="flex cursor-pointer items-center gap-3 rounded-sm px-2 py-1.5 text-sm hover:bg-muted/50">
                <Checkbox
                  checked={marcados.includes(r.pkRol)}
                  onCheckedChange={(c) => alternar(r.pkRol, c === true)}
                />
                <span>
                  {r.nombre}
                  <span className="text-muted-foreground"> · {formatoPersonas.format(r.personas)} personas</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button variant="outline" color="neutral" onClick={onClose} disabled={asignar.isPending}>
            <XIcon data-icon="inline-start" />
            {cambio ? "Cancelar" : "Cerrar"}
          </Button>
          <Button color="primary" onClick={guardar} disabled={!cambio || asignar.isPending}>
            {asignar.isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <FloppyDiskIcon data-icon="inline-start" />
            )}
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
