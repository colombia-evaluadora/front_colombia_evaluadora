import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { XIcon } from "@/components/ui/icons"

import type { CampusSpecialty } from "@/features/establishment/campuses/api/types/campus"
import { CampusStatusBadge } from "@/features/establishment/campuses/components/campus-badges"

/**
 * Ver detalle de una especialidad del catálogo de la sede (sección 3.2), con su ficha. En las especialidades por
 * convenio (E.2.ESP.4; Regla 115) es la única acción: su nombre y su estado los mantiene el sistema y la ficha que
 * se muestra es la del establecimiento que recibe.
 */
export function SpecialtyDetailDialog({
  item,
  onClose,
}: {
  item: CampusSpecialty | null
  onClose: () => void
}) {
  const datos: DatoFicha[] = item
    ? [
        { etiqueta: "Carácter", valor: item.characterName || "—" },
        { etiqueta: "Especialidad", valor: item.specialtyName || "—" },
        { etiqueta: "Nombre propio", valor: item.ownName ?? "—" },
        { etiqueta: "Estado", valor: <CampusStatusBadge status={item.status} /> },
        ...(item.agreement ? [{ etiqueta: "Convenio", valor: item.agreement, ancho: true }] : []),
        { etiqueta: "Descripción", valor: item.description || "—", ancho: true },
        { etiqueta: "Actividades para conocerla", valor: item.activities || "—", ancho: true },
      ]
    : []

  return (
    <Dialog open={item != null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{item ? (item.ownName ?? item.specialtyName) : ""}</DialogTitle>
          <DialogDescription>
            {item?.agreement
              ? `Especialidad del convenio con ${item.agreement}: su nombre y su estado los mantiene el sistema, y la ficha es la del establecimiento que recibe.`
              : "Especialidad del catálogo de la sede."}
          </DialogDescription>
        </DialogHeader>
        <FichaDatos datos={datos} />
        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" size="sm" onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
