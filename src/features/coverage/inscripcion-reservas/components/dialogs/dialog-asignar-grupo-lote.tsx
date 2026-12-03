import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { PersonAddIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { getErrorMessage } from "@/lib/api-client"

import { useAsignarGrupoLote } from "@/features/coverage/inscripcion-reservas/api/mutations/asignar-grupo-lote"
import { useGruposLoteQuery } from "@/features/coverage/inscripcion-reservas/api/query/use-grupos-lote-query"
import type { ReservaCupo } from "@/features/coverage/inscripcion-reservas/api/types/reserva-cupo"
import { Aviso, CampoSelect } from "@/features/coverage/matricula/components/dialogs/acciones/compartido"

/**
 * Asignar grupo por lote (3.6): reservas Reservadas del mismo grado, sede y jornada (la tabla ya
 * bloquea las demás). Solo ofrece los grupos con cupo para todas, como Cambiar de grupo por lote;
 * si ninguno alcanza, se marcan menos reservas.
 */
export function AsignarGrupoLoteDialog({
  reservas,
  onOpenChange,
  onDone,
}: {
  reservas: ReservaCupo[]
  onOpenChange: (open: boolean) => void
  onDone: (mensaje: string) => void
}) {
  const base = reservas[0]
  const n = reservas.length
  const { data: grupos = [], isFetching } = useGruposLoteQuery(reservas.map((r) => r.id))
  const asignar = useAsignarGrupoLote()
  const [grupo, setGrupo] = useState("")
  const [intentado, setIntentado] = useState(false)
  const [error, setError] = useState<{ id: number; message: string } | null>(null)

  const opciones = grupos.filter((g) => g.alcanza)
  const destino = opciones.find((g) => String(g.id) === grupo)
  const sinGrupos = !isFetching && opciones.length === 0
  const motivoSinGrupos = `Ningún grupo de ${base.grado} en ${base.sede} · ${base.jornada} tiene cupo para ${n === 1 ? "la reserva" : `las ${n} reservas`}. Marque menos reservas.`

  function confirmar() {
    setIntentado(true)
    if (!destino) return
    asignar.mutate(
      { reservaIds: reservas.map((r) => r.id), grupoId: destino.id },
      {
        onSuccess: (k) => {
          onDone(k === 1 ? "Grupo asignado. El estudiante quedó matriculado." : `Grupo asignado. ${k} estudiantes quedaron matriculados.`)
          onOpenChange(false)
        },
        onError: (err) => setError({ id: Date.now(), message: getErrorMessage(err) }),
      },
    )
  }

  return (
    <Dialog open onOpenChange={(o) => !asignar.isPending && onOpenChange(o)}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            Asignar grupo — {n} {n === 1 ? "estudiante" : "estudiantes"} de {base.grado} · {base.sede} · {base.jornada}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">{reservas.map((r) => r.estudiante).join(", ")}</p>
        </DialogHeader>
        <NoticeBanner notice={error} onClose={() => setError(null)} variant="error" />

        <CampoSelect
          id="asignar-grupo-lote-grupo"
          label="Grupo"
          required
          value={grupo}
          onChange={setGrupo}
          opciones={opciones.map((g) => ({ value: String(g.id), label: `${g.nombre} · ${g.cupoLibre} cupos libres` }))}
          invalido={intentado && !grupo}
          placeholder={isFetching ? "Cargando…" : sinGrupos ? "Sin grupos disponibles" : "Seleccione"}
          vacio={motivoSinGrupos}
          descripcion={
            sinGrupos
              ? motivoSinGrupos
              : intentado && !grupo
                ? "Elija el grupo."
                : `Grupos de ${base.grado} con cupo para ${n === 1 ? "la reserva" : `las ${n} reservas`}.`
          }
        />
        {destino ? (
          <Aviso tono="info">
            Se crea una matrícula Cursando por reserva en {destino.nombre}, con los datos de su matrícula anterior o de su
            inscripción. Lo que falte se completa después en Editar matrícula.
          </Aviso>
        ) : null}

        <DialogFooter>
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" type="button" size="sm" onClick={() => onOpenChange(false)}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button type="button" variant="fill" color="primary" size="sm" disabled={asignar.isPending || sinGrupos} onClick={confirmar}>
            {asignar.isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <PersonAddIcon data-icon="inline-start" />
            )}
            Asignar grupo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
