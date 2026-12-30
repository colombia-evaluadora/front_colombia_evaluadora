import { useMemo, useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { SpinnerIcon, TrashIcon, UserSwitchIcon, XIcon } from "@/components/ui/icons"
import { SelectOpciones } from "@/components/select-opciones"
import { getErrorMessage } from "@/lib/api-client"
import { pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"

import { useCederUnidad } from "@/features/planeador/api/mutations/ceder-unidad"
import { useDeleteUnidad } from "@/features/planeador/api/mutations/delete-unidad"
import { useUnidadColegasQuery } from "@/features/planeador/api/query/use-unidad-colegas-query"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import { articuloDefinido } from "@/features/planeador/lib/unidad-instrumento-label"

interface DialogEliminarUnidadProps {
  unidad: Pick<UnidadTematica, "id" | "nombre" | "puedeEliminar" | "puedeCeder" | "rotuloEjecucion">
  /** Rótulo de la pestaña ("Unidad temática"/"Proyecto pedagógico"). */
  rotuloUnidad: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Eliminar una unidad desde el ⋮ del listado (controlado: no lleva trigger). Lo decide el backend por
 * banderas: `puede_eliminar` → confirmación; si no y `puede_ceder` (otros Responsables de enseñanza la
 * usan) → «Ceder la propiedad» (LIS.3), con los colegas de `GET /:ID/colegas`.
 */
export function DialogEliminarUnidad({ unidad, rotuloUnidad, open, onOpenChange }: DialogEliminarUnidadProps) {
  const ceder = unidad.puedeEliminar !== true && unidad.puedeCeder === true
  return ceder ? (
    <DialogCederUnidad unidad={unidad} rotuloUnidad={rotuloUnidad} open={open} onOpenChange={onOpenChange} />
  ) : (
    <ConfirmarEliminar unidad={unidad} rotuloUnidad={rotuloUnidad} open={open} onOpenChange={onOpenChange} />
  )
}

function ConfirmarEliminar({ unidad, rotuloUnidad, open, onOpenChange }: DialogEliminarUnidadProps) {
  const { notify } = useNotify()
  const rotulo = rotuloUnidad.toLowerCase()
  const articulo = articuloDefinido(rotuloUnidad)
  const laUnidad = `${articulo} ${rotulo}`
  const ejecuciones = pluralizarRotulo(unidad.rotuloEjecucion ?? "Actividad").toLowerCase()

  const eliminar = useDeleteUnidad({
    mutationConfig: {
      onSuccess: (result) => {
        if (result.status === "error") {
          notify(result.message, { variant: "error" })
          return
        }
        notify(`${rotuloUnidad} eliminad${articulo === "el" ? "o" : "a"} correctamente.`)
        onOpenChange(false)
      },
      onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
    },
  })

  return (
    <AlertDialog open={open} onOpenChange={(next) => !eliminar.isPending && onOpenChange(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Eliminar {rotulo}</AlertDialogTitle>
          <AlertDialogDescription>
            Se eliminará permanentemente {laUnidad} &ldquo;{unidad.nombre}&rdquo; junto con sus criterios. Sus
            {ejecuciones} vinculadas quedarán como {ejecuciones} sin asignar, igual que al desvincularlas. Esta acción no
            se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={eliminar.isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            color="destructive"
            disabled={eliminar.isPending}
            aria-busy={eliminar.isPending}
            onClick={() => eliminar.mutate({ id: unidad.id })}
          >
            {eliminar.isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <TrashIcon data-icon="inline-start" />
            )}
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function DialogCederUnidad({ unidad, rotuloUnidad, open, onOpenChange }: DialogEliminarUnidadProps) {
  const { notify } = useNotify()
  const [elegido, setElegido] = useState("")
  const rotulo = rotuloUnidad.toLowerCase()
  const articulo = articuloDefinido(rotuloUnidad)
  const laUnidad = `${articulo} ${rotulo}`

  // La foto de quién usa la unidad se pide al abrir (sin caché).
  const colegas = useUnidadColegasQuery(unidad.id, { enabled: open })
  const opciones = useMemo(
    () =>
      (colegas.data ?? [])
        .filter((c) => c.funcionarioId != null)
        .map((c) => ({ value: String(c.funcionarioId), label: c.nombre })),
    [colegas.data],
  )

  // Regla 27: con un solo colega queda elegido.
  const unico = opciones.length === 1 ? opciones[0].value : ""
  const nuevoPropietario = elegido || unico

  function cerrar(next: boolean) {
    if (!next) setElegido("")
    onOpenChange(next)
  }

  const cederMutation = useCederUnidad({
    mutationConfig: {
      onSuccess: () => {
        notify(`${rotuloUnidad} cedid${articulo === "el" ? "o" : "a"} correctamente.`)
        cerrar(false)
      },
      onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
    },
  })

  return (
    <Dialog open={open} onOpenChange={(next) => !cederMutation.isPending && cerrar(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ceder la propiedad</DialogTitle>
          <DialogDescription>
            Otros Responsables de enseñanza usan {laUnidad} <strong>{unidad.nombre}</strong>, por eso no se puede
            eliminar. Al ceder la propiedad, {laUnidad} no se elimina: solo cambia de propietario.
          </DialogDescription>
        </DialogHeader>

        {colegas.isError ? (
          <p className="text-red text-sm" role="alert">
            No se pudo consultar quién usa {laUnidad}: {getErrorMessage(colegas.error)}
          </p>
        ) : (
          <Field variant="outlined">
            <FieldLabel htmlFor="ceder-unidad-propietario">
              Nuevo propietario<span className="text-red">*</span>
            </FieldLabel>
            <SelectOpciones
              id="ceder-unidad-propietario"
              value={nuevoPropietario}
              onValueChange={setElegido}
              opciones={opciones}
              disabled={colegas.isPending || cederMutation.isPending}
              placeholder="Seleccione un Responsable de enseñanza"
              aria-required
            />
          </Field>
        )}

        <DialogFooter>
          {colegas.isError && (
            <Button type="button" variant="outline" color="neutral" onClick={() => void colegas.refetch()}>
              Reintentar
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            color="neutral"
            disabled={cederMutation.isPending}
            onClick={() => cerrar(false)}
          >
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={nuevoPropietario === "" || cederMutation.isPending}
            aria-busy={cederMutation.isPending}
            onClick={() => cederMutation.mutate({ unidadId: unidad.id, nuevoFuncionarioId: Number(nuevoPropietario) })}
          >
            {cederMutation.isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <UserSwitchIcon data-icon="inline-start" />
            )}
            Ceder propiedad
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
