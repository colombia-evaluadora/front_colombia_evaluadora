import { format, parseISO } from "date-fns"
import { toast } from "sonner"
import { z } from "zod"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { PaperPlaneTiltIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"
import { maxLength, minLength, required } from "@/lib/forms/messages"

import { useOrientar } from "@/features/coverage/inscripcion-reservas/api/mutations/territorial"
import {
  temaPorValor,
  useRedistribucionDetalleQuery,
  useTemasOrientacionQuery,
} from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"
import type { UbicadoSinGrupo } from "@/features/coverage/inscripcion-reservas/api/types/territorial"
import { Ficha, siNo } from "@/features/coverage/inscripcion-reservas/components/table/territorial-comunes"

const fechaHora = (iso: string) => format(parseISO(iso), "dd/MM/yyyy HH:mm")

const TONO_ESTADO: Record<string, "success" | "warning" | "neutral" | "info" | "destructive"> = {
  ADMITIDA: "success",
  PENDIENTE: "info",
  EN_LISTA_ESPERA: "warning",
  NO_ADMITIDA: "destructive",
  DESCARTADA: "neutral",
}

/**
 * Parte común del Ver detalle de Redistribución (C.3.ET.RED.8, 8a y 8b): por qué entró a la lista, las opciones
 * de la inscripción con su estado y origen, la reserva vigente si ya está ubicado y el historial continuo.
 * Sin datos del domicilio.
 */
export function DetalleRedistribucion({ inscripcionId }: { inscripcionId: number }) {
  const { data, isPending, isError, error } = useRedistribucionDetalleQuery(inscripcionId)
  if (isPending) return <Spinner />
  if (isError) return <p className="text-sm text-red">{getErrorMessage(error)}</p>
  return (
    <div className="grid gap-4">
      {data.motivoEntrada ? (
        <p className="text-sm">
          <span className="text-muted-foreground">Por qué entró a la lista: </span>
          {data.motivoEntrada}
        </p>
      ) : null}

      {data.reserva ? (
        <section className="grid gap-2">
          <h3 className="text-sm font-medium">Reserva actual</h3>
          <Ficha
            datos={[
              ["Establecimiento", data.reserva.establecimiento],
              ["Sede", data.reserva.sede],
              ["Jornada", data.reserva.jornada],
              ["Tipo de cupo", data.reserva.tipoCupo === "CONTRATADO" ? "Contratado" : "Oficial"],
              ["Quién ubicó", data.reserva.quienUbico],
              [
                "Confirmada por el acudiente",
                data.reserva.requiereConfirmacion ? siNo(data.reserva.confirmadaAt != null) : "No aplica",
              ],
              ["Días para el límite", Math.max(data.reserva.diasParaLimite ?? 0, 0)],
              ["Grupo", "Sin asignar"],
            ]}
          />
        </section>
      ) : null}

      <section className="grid gap-2">
        <h3 className="text-sm font-medium">Opciones de la inscripción</h3>
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-normal">Opción</th>
                <th className="px-3 py-2 font-normal">Origen</th>
                <th className="px-3 py-2 font-normal">Establecimiento</th>
                <th className="px-3 py-2 font-normal">Sede · Jornada</th>
                <th className="px-3 py-2 font-normal">Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.opciones.map((o, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="px-3 py-2 tabular-nums">{o.preferencia ?? "—"}</td>
                  <td className="px-3 py-2">{o.origen}</td>
                  <td className="px-3 py-2">{o.establecimiento}</td>
                  <td className="px-3 py-2">{[o.sede, o.jornada].filter(Boolean).join(" · ")}</td>
                  <td className="px-3 py-2">
                    <Badge variant="soft" color={TONO_ESTADO[o.estado] ?? "neutral"}>
                      {o.estadoNombre}
                    </Badge>
                    {o.motivo ? <span className="ml-2 text-muted-foreground">{o.motivo}</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-2">
        <h3 className="text-sm font-medium">Historial</h3>
        {data.historial.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin eventos.</p>
        ) : (
          <ol className="grid gap-2 border-l border-border pl-4">
            {data.historial.map((h, i) => (
              <li key={i} className="text-sm">
                <span className="tabular-nums text-muted-foreground">{fechaHora(h.fecha)}</span>
                {" · "}
                <span className="font-medium">{h.evento}</span>
                {h.detalle ? <span className="text-muted-foreground"> — {h.detalle}</span> : null}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

const explicacionSchema = z.object({
  temaId: z.number().min(1, required("El tema")),
  orientacion: z
    .string()
    .trim()
    .min(1, required("La orientación", { femenino: true }))
    .min(10, minLength(10, "La orientación"))
    .max(1000, maxLength(1000, "La orientación")),
})

/**
 * Pedir explicación al establecimiento (C.3.ET.RED.7): el formulario de orientaciones con el establecimiento y
 * el tema Cobertura ya puestos y un texto sugerido con el número de inscripción (no el nombre), la fecha de la
 * ubicación y los días hábiles al límite. La respuesta del establecimiento entra al historial de la inscripción.
 */
export function PedirExplicacionDialog({
  ubicado,
  onOpenChange,
}: {
  ubicado: UbicadoSinGrupo | null
  onOpenChange: (open: boolean) => void
}) {
  if (!ubicado) return null
  return <PedirExplicacion key={ubicado.id} ubicado={ubicado} onOpenChange={onOpenChange} />
}

function PedirExplicacion({
  ubicado,
  onOpenChange,
}: {
  ubicado: UbicadoSinGrupo
  onOpenChange: (open: boolean) => void
}) {
  const { data: temas = [] } = useTemasOrientacionQuery()
  const orientar = useOrientar()
  const sugerido =
    `La inscripción ${ubicado.numero} fue ubicada en el establecimiento el ` +
    `${format(parseISO(ubicado.fechaReserva), "dd/MM/yyyy")} y aún no tiene grupo asignado. ` +
    `Faltan ${ubicado.diasParaLimite} días hábiles para la Fecha límite de matrícula. ` +
    "Por favor, explique por qué no se ha asignado el grupo."
  const form = useAppForm({
    defaultValues: { temaId: temaPorValor(temas, "COBERTURA"), orientacion: sugerido },
    validators: { onSubmit: explicacionSchema },
    onSubmit: ({ value }) =>
      orientar.mutateAsync(
        {
          establecimientoId: ubicado.fkTestablecimiento,
          motivo: null,
          temaId: value.temaId,
          orientacion: value.orientacion.trim(),
          inscripcionId: ubicado.inscripcion,
        },
        {
          onSuccess: () => {
            toast.success(`Se pidió la explicación a ${ubicado.establecimiento}.`)
            onOpenChange(false)
          },
        },
      ),
  })

  return (
    <Dialog open onOpenChange={(o) => !o && !orientar.isPending && onOpenChange(false)}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Pedir explicación — {ubicado.establecimiento}</DialogTitle>
        </DialogHeader>
        <form
          id="pedir-explicacion-form"
          noValidate
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
        >
          <form.AppField name="temaId">
            {(f) => (
              <f.SelectField
                label="Tema"
                required
                emptyValue={0}
                options={temas.map((t) => ({ value: t.value, label: t.label }))}
              />
            )}
          </form.AppField>
          <form.AppField name="orientacion">
            {(f) => (
              <f.TextareaField
                kind="texto-largo"
                label="Orientación"
                required
                maxLength={1000}
                description="Sin datos sensibles de estudiantes. Entre 10 y 1000 caracteres."
              />
            )}
          </form.AppField>
          {orientar.isError ? <p className="text-sm text-red">{getErrorMessage(orientar.error)}</p> : null}
        </form>
        <DialogFooter>
          <span className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</span>
          <Button type="button" variant="outline" color="neutral" disabled={orientar.isPending} onClick={() => onOpenChange(false)}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button type="submit" form="pedir-explicacion-form" disabled={orientar.isPending}>
            {orientar.isPending ? <Spinner data-icon="inline-start" /> : <PaperPlaneTiltIcon data-icon="inline-start" />}
            Enviar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
