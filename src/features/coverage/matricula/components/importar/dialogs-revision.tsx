import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon, CheckIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"

import type { Diferencia, Validacion } from "@/features/coverage/matricula/api/importaciones"
import { enumerar, plural } from "@/features/coverage/matricula/lib/importar-ui"

// «Dirección» → «la dirección»; el artículo sigue al género del dato.
const ARTICULO: Record<string, string> = { "condición especial": "la", correo: "el", teléfono: "el" }
const conArticulo = (dato: string) => {
  const d = dato.toLowerCase()
  return `${ARTICULO[d] ?? (d.endsWith("a") || d.endsWith("ón") ? "la" : "el")} ${d}`
}

/** C.1.IMP.4b. */
export function DialogAplicarTodas({
  open,
  onOpenChange,
  diferencias,
  onAplicar,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  diferencias: Diferencia[]
  onAplicar: () => void
}) {
  const total = diferencias.length
  const datos = [...new Set(diferencias.map((d) => d.dato))].map(conArticulo)
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <WarningIcon className="size-5 text-orange" />
            Aplicar todas del archivo
          </AlertDialogTitle>
          <AlertDialogDescription className="text-foreground">
            Se aplicará el dato del archivo en{" "}
            {total === 1 ? "la fila con diferencias" : `las ${total} filas con diferencias`} y se{" "}
            {datos.length === 1 ? "sustituirá" : "sustituirán"} {enumerar(datos)} que hoy tiene la plataforma.
          </AlertDialogDescription>
          <AlertDialogDescription>
            Puede cambiar cualquier fila después, con su control Plataforma | Archivo.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" color="neutral" onClick={() => onOpenChange(false)}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button onClick={onAplicar}>
            <CheckIcon data-icon="inline-start" />
            {total === 1 ? "Aplicar a la fila" : `Aplicar a las ${total}`}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** C.1.IMP.5. */
export function DialogConfirmarImportacion({
  open,
  onOpenChange,
  validacion: v,
  pendiente,
  onConfirmar,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  validacion: Validacion
  pendiente: boolean
  onConfirmar: () => void
}) {
  const nuevas = v.resumen.NUEVO ?? 0
  const actualizadas = v.resumen.CON_DIFERENCIAS ?? 0
  const resumen =
    v.tipo === "BARRERAS"
      ? `Se registrará la barrera de ${plural(nuevas, "estudiante", "estudiantes")} y se ${actualizadas === 1 ? "actualizará" : "actualizarán"} ${actualizadas}.`
      : `Se ${nuevas === 1 ? "creará" : "crearán"} ${plural(nuevas, "estudiante", "estudiantes")} y se ${actualizadas === 1 ? "actualizará" : "actualizarán"} ${actualizadas}.`
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirmar importación</AlertDialogTitle>
          <AlertDialogDescription className="text-foreground">{resumen} No se deshace.</AlertDialogDescription>
          {v.tipo === "MATRICULAS" && (
            <AlertDialogDescription>
              Las matrículas creadas quedan sin la autorización de tratamiento de datos del acudiente.
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" color="neutral" disabled={pendiente} onClick={() => onOpenChange(false)}>
            <ArrowLeftIcon data-icon="inline-start" />
            Volver
          </Button>
          <Button disabled={pendiente} onClick={onConfirmar}>
            {pendiente ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
            Confirmar
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
