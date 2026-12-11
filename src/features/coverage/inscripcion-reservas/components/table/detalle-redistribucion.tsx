import type { ReactNode } from "react"
import { format, parseISO } from "date-fns"
import { toast } from "sonner"
import { z } from "zod"

import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { PaperPlaneTiltIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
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
import { siNo } from "@/features/coverage/inscripcion-reservas/components/table/territorial-comunes"

const fechaHora = (iso: string) => format(parseISO(iso), "dd/MM/yyyy HH:mm")

const TONO_ESTADO: Record<string, "success" | "warning" | "neutral" | "info" | "destructive"> = {
  ADMITIDA: "success",
  PENDIENTE: "info",
  EN_LISTA_ESPERA: "warning",
  NO_ADMITIDA: "destructive",
  DESCARTADA: "neutral",
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="grid gap-2">
      <h3 className="text-sm font-semibold">{titulo}</h3>
      {children}
    </section>
  )
}

/**
 * Cuerpo del Ver detalle de Redistribución (C.3.ET.RED.8, 8a y 8b): los datos de la fila con por qué entró a la
 * lista, la reserva vigente si ya está ubicado, las opciones de la inscripción y el historial. Sin domicilio.
 */
export function DetalleRedistribucion({ inscripcionId, datos }: { inscripcionId: number; datos: DatoFicha[] }) {
  const { data, isPending, isError, error } = useRedistribucionDetalleQuery(inscripcionId)
  const motivo = data?.motivoEntrada
  return (
    <div className="grid gap-4">
      <FichaDatos
        datos={motivo ? [...datos, { etiqueta: "Por qué entró a la lista", valor: motivo, ancho: true }] : datos}
      />
      {isPending ? (
        <Skeleton className="h-48 w-full" />
      ) : isError ? (
        <p className="text-sm text-red">{getErrorMessage(error)}</p>
      ) : (
        <>
          {data.reserva ? (
            <Bloque titulo="Reserva actual">
              <FichaDatos
                datos={[
                  { etiqueta: "Establecimiento", valor: data.reserva.establecimiento },
                  { etiqueta: "Sede", valor: data.reserva.sede },
                  { etiqueta: "Jornada", valor: data.reserva.jornada },
                  { etiqueta: "Tipo de cupo", valor: data.reserva.tipoCupo === "CONTRATADO" ? "Contratado" : "Oficial" },
                  { etiqueta: "Quién ubicó", valor: data.reserva.quienUbico },
                  {
                    etiqueta: "Confirmada por el acudiente",
                    valor: data.reserva.requiereConfirmacion ? siNo(data.reserva.confirmadaAt != null) : "No aplica",
                  },
                  { etiqueta: "Días para el límite", valor: Math.max(data.reserva.diasParaLimite ?? 0, 0) },
                  { etiqueta: "Grupo", valor: "Sin asignar" },
                ]}
              />
            </Bloque>
          ) : null}

          <Bloque titulo="Opciones de la inscripción">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-center">Opción</TableHead>
                  <TableHead>Origen</TableHead>
                  <TableHead>Establecimiento</TableHead>
                  <TableHead>Sede · jornada</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Motivo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.opciones.map((o, i) => (
                  <TableRow key={i}>
                    <TableCell className="text-center tabular-nums">{o.preferencia ?? "—"}</TableCell>
                    <TableCell>{o.origen}</TableCell>
                    <TableCell className="whitespace-normal">{o.establecimiento}</TableCell>
                    <TableCell className="whitespace-normal">{[o.sede, o.jornada].filter(Boolean).join(" · ")}</TableCell>
                    <TableCell>
                      <Badge variant="soft" color={TONO_ESTADO[o.estado] ?? "neutral"}>
                        {o.estadoNombre}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-normal">{o.motivo ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Bloque>

          <Bloque titulo="Historial">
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
          </Bloque>
        </>
      )}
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
      <DialogContent className="sm:max-w-2xl">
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
