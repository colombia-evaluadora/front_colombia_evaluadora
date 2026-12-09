import { useState } from "react"

import { LoadingLabel } from "@/components/offline/loading-label"
import { MarcoOpciones } from "@/components/marco-opciones"
import { useNotify } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CopyIcon, InfoIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"

import { useReplicarActividad } from "@/features/planeador/api/mutations/replicar-actividad"
import { useGruposReplicablesQuery } from "@/features/planeador/api/query/use-grupos-replicables-query"
import {
  ROTULO_ACTIVIDAD_FALLBACK,
  rotuloEnMinuscula,
} from "@/features/planeador/api/query/use-rotulo-actividad-query"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import {
  articuloIndefinidoRotulo,
  demostrativoRotulo,
  terminacionRotulo,
} from "@/features/academic-management/commons/utils/rotulos"
import { primeraMayuscula } from "@/features/planeador/lib/calendario-niveles"

interface DialogReplicarActividadProps {
  actividad: Pick<Actividad, "id" | "nombre" | "asignatura" | "grado" | "grupo" | "gradoGrupo" | "rotuloEjecucion">
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Replicar a otros grupos (A.2.ACT.8): una actividad nueva por grupo elegido, sin resultados. */
export function DialogReplicarActividad({ actividad, open, onOpenChange }: DialogReplicarActividadProps) {
  const { notify } = useNotify()
  const grupos = useGruposReplicablesQuery(open ? actividad.id : undefined)
  const [seleccion, setSeleccion] = useState<number[]>([])
  const gradoGrupo = actividad.gradoGrupo ?? [actividad.grado, actividad.grupo].filter(Boolean).join(" ")

  const rotuloEjecucion = actividad.rotuloEjecucion ?? ROTULO_ACTIVIDAD_FALLBACK
  const rotulo = rotuloEnMinuscula(rotuloEjecucion)
  const un = articuloIndefinidoRotulo(rotuloEjecucion)
  const esta = demostrativoRotulo(rotuloEjecucion)
  const terminacion = terminacionRotulo(rotuloEjecucion)

  const replicar = useReplicarActividad({
    mutationConfig: {
      onSuccess: (creadas) => {
        notify(
          `${primeraMayuscula(rotulo)} replicad${terminacion} a ${creadas.length} ${creadas.length === 1 ? "grupo" : "grupos"}.`,
        )
        onOpenChange(false)
      },
      onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
    },
  })

  const opciones = grupos.data ?? []
  const alternar = (id: number, marcado: boolean) =>
    setSeleccion((prev) => (marcado ? [...prev, id] : prev.filter((x) => x !== id)))
  const sinOpciones = !grupos.isPending && !grupos.isError && opciones.length === 0

  return (
    <Dialog open={open} onOpenChange={(next) => !replicar.isPending && onOpenChange(next)}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>
            Replicar a otros grupos — {actividad.nombre} · {gradoGrupo}
          </DialogTitle>
        </DialogHeader>

        {grupos.isPending && (
          <p className="text-muted-foreground text-sm">
            <LoadingLabel>Cargando…</LoadingLabel>
          </p>
        )}
        {grupos.isError && <p className="text-red text-sm">{getErrorMessage(grupos.error)}</p>}
        {sinOpciones && (
          <p className="text-muted-foreground text-sm">No hay otros grupos a los que replicar {esta} {rotulo}.</p>
        )}
        {opciones.length > 0 && (
          <>
            <MarcoOpciones
              id="replicar-grupos"
              label="Grupos"
              required
              contentClassName="flex-col items-start"
              descripcion={`Grupos de ${actividad.grado} con ${actividad.asignatura} en su carga que aún no tienen ${esta} ${rotulo}.`}
            >
              {opciones.map((grupo) => (
                <label key={grupo.id} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={seleccion.includes(grupo.id)}
                    onCheckedChange={(marcado) => alternar(grupo.id, marcado)}
                  />
                  {grupo.grupo} · {grupo.estudiantes} {grupo.estudiantes === 1 ? "estudiante" : "estudiantes"}
                </label>
              ))}
            </MarcoOpciones>
            <Alert variant="info">
              <InfoIcon />
              <AlertDescription>Se crea {un} {rotulo} por grupo, sin resultados.</AlertDescription>
            </Alert>
          </>
        )}

        <DialogFooter>
          <p className="text-muted-foreground mr-auto text-xs">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" disabled={replicar.isPending} onClick={() => onOpenChange(false)}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            color="primary"
            disabled={seleccion.length === 0 || replicar.isPending}
            aria-busy={replicar.isPending}
            onClick={() => replicar.mutate({ actividadId: actividad.id, gruposIds: seleccion })}
          >
            {replicar.isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <CopyIcon data-icon="inline-start" />
            )}
            Replicar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
