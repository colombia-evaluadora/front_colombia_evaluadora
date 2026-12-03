import { useState } from "react"
import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { LinkIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { useOnlineOnly } from "@/lib/offline/use-online-only"

import { useUnidadActividadesDisponiblesQuery } from "@/features/planeador/api/query/use-unidad-actividades-disponibles-query"
import { useLinkActividadUnidad } from "@/features/planeador/api/mutations/link-actividad-unidad"
import { useUpdatePuntajeActividadUnidad } from "@/features/planeador/api/mutations/update-puntaje-actividad-unidad"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import { formatDate } from "@/features/academic-management/commons/utils/fechas"
import { formatoDecimal } from "@/features/academic-management/commons/utils/numeros"
import { articuloDefinidoRotulo, pluralizarRotulo, terminacionRotulo } from "@/features/academic-management/commons/utils/rotulos"

interface DialogAgregarActividadProps {
  unidad: UnidadTematica
  /** Rótulo de la ejecución del backend («Actividad», «Experiencia»). */
  rotulo: string
  /** `ponderar` pide Peso (%), `sumatoria` pide Puntaje; `ninguno` (Promediar, Preescolar) no pide valor. */
  modo: "ponderar" | "sumatoria" | "ninguno"
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** ACV.5 / ACV.5a: modal «Vincular» con las actividades sin asignar y el peso o puntaje cuando la unidad lo pide. */
export function DialogAgregarActividad({ unidad, rotulo, modo, open, onOpenChange }: DialogAgregarActividadProps) {
  const { notify } = useNotify()
  const soloEnLinea = useOnlineOnly()
  const rotuloLower = rotulo.toLowerCase()
  const plural = pluralizarRotulo(rotuloLower)
  const genero = terminacionRotulo(rotulo)
  const { data: disponibles = [], isPending } = useUnidadActividadesDisponiblesQuery(open ? unidad.id : undefined, "")
  const [seleccionId, setSeleccionId] = useState<number | null>(null)
  const [valor, setValor] = useState("")
  const [notice, setNotice] = useState<Notice | null>(null)
  const link = useLinkActividadUnidad()
  const puntaje = useUpdatePuntajeActividadUnidad()

  // Sin elección explícita, la primera que se pueda vincular.
  const seleccionada =
    disponibles.find((a) => a.id === seleccionId) ?? disponibles.find((a) => a.puedeVincular) ?? disponibles[0]
  const pideValor = modo !== "ninguno"
  const disponible = seleccionada?.porcentajeDisponible ?? 100
  const numero = Number(valor.replace(",", "."))
  const vacio = valor.trim() === "" || Number.isNaN(numero)
  const excede = modo === "ponderar" && !vacio && numero > disponible
  const errorValor = excede ? "No puede pasar del peso disponible." : undefined
  const pendiente = link.isPending || puntaje.isPending
  const puedeEnviar =
    seleccionada != null && seleccionada.puedeVincular && (!pideValor || (!vacio && numero >= 0 && !excede)) && !pendiente

  function cerrar(siguiente: boolean) {
    if (!siguiente) {
      if (pendiente) return
      setSeleccionId(null)
      setValor("")
      setNotice(null)
    }
    onOpenChange(siguiente)
  }

  function vincular() {
    if (!seleccionada) return
    setNotice(null)
    link.mutate(
      {
        unidadId: unidad.id,
        actividadId: seleccionada.id,
        ponderacion: modo === "ponderar" ? numero : 0,
        omitirPonderacion: modo !== "ponderar",
      },
      {
        onSuccess: (data) => {
          if (data?.status === "error") {
            setNotice({ id: Date.now(), message: data.message || "No se pudo vincular." })
            return
          }
          const terminar = () => {
            notify(`${rotulo} vinculad${genero}.`)
            cerrar(false)
          }
          // Suma de puntos: el puntaje va en un segundo request (la función de vincular no lo acepta).
          if (modo === "sumatoria") {
            puntaje.mutate(
              { actividadId: seleccionada.id, puntaje: numero },
              { onSuccess: terminar, onError: (e) => setNotice({ id: Date.now(), message: getErrorMessage(e) }) },
            )
            return
          }
          terminar()
        },
        // El modal sigue abierto con lo escrito y el motivo del backend, tal cual.
        onError: (e) => setNotice({ id: Date.now(), message: getErrorMessage(e) }),
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={cerrar}>
      <DialogContent className="sm:max-w-2xl" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{`Vincular ${rotuloLower} — ${unidad.nombre}`}</DialogTitle>
          <DialogDescription>
            {`${pluralizarRotulo(rotulo)} sin asignar de ${unidad.grado} · ${unidad.asignatura}.`}
            {modo === "ponderar" && (
              <>
                {" Peso disponible: "}
                <strong className="text-foreground">{`${formatoDecimal(disponible)} %`}</strong>
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />
          <RadioGroup
            value={seleccionada ? String(seleccionada.id) : ""}
            onValueChange={(v) => {
              setSeleccionId(Number(v))
              setValor("")
            }}
            className="block"
            aria-label={`${pluralizarRotulo(rotulo)} sin asignar`}
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10" />
                  <TableHead>{rotulo}</TableHead>
                  <TableHead>Grupo</TableHead>
                  <TableHead>Fecha de inicio</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {disponibles.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={4} className="text-muted-foreground h-20 text-center">
                      {isPending ? "Cargando…" : `No hay ${plural} sin asignar.`}
                    </TableCell>
                  </TableRow>
                ) : (
                  disponibles.map((a) => (
                    <TableRow key={a.id} title={!a.puedeVincular ? (a.motivoNoVincular ?? undefined) : undefined}>
                      <TableCell>
                        <RadioGroupItem value={String(a.id)} disabled={!a.puedeVincular} aria-label={a.nombre} />
                      </TableCell>
                      <TableCell className="font-semibold whitespace-normal">{a.nombre}</TableCell>
                      <TableCell>{a.grupo}</TableCell>
                      <TableCell>{formatDate(a.fechaInicio)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </RadioGroup>
          {seleccionada && !seleccionada.puedeVincular && seleccionada.motivoNoVincular && (
            <p role="alert" className="text-red text-sm">
              {seleccionada.motivoNoVincular}
            </p>
          )}

          {pideValor && (
            <Field variant="outlined" className="sm:max-w-64" data-invalid={Boolean(errorValor) || undefined}>
              <FieldLabel htmlFor="vincular-valor">
                {modo === "ponderar" ? `Peso ${articuloDefinidoRotulo(rotulo) === "la" ? "de la" : "del"} ${rotuloLower}` : "Puntaje"}
                <span className="text-red"> *</span>
              </FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="vincular-valor"
                  inputMode="decimal"
                  value={valor}
                  aria-invalid={Boolean(errorValor) || undefined}
                  onChange={(e) => setValor(e.target.value.replace(/[^0-9.,]/g, ""))}
                />
                {modo === "ponderar" && (
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>%</InputGroupText>
                  </InputGroupAddon>
                )}
              </InputGroup>
              {errorValor ? (
                <FieldError>{errorValor}</FieldError>
              ) : (
                modo === "ponderar" && <p className="text-muted-foreground text-xs">No puede pasar del peso disponible.</p>
              )}
            </Field>
          )}
          <Link
            to={paths.app.planeadorActividadCrear.getHref()}
            search={{ unidadId: String(unidad.id) }}
            className="text-sm"
          >
            {`¿No está ${articuloDefinidoRotulo(rotulo)} ${rotuloLower}? `}
            <span className="text-primary">{`+ Agregar ${rotuloLower}`}</span>
          </Link>
        </div>

        <DialogFooter className="items-center sm:justify-end">
          {pideValor && <p className="text-muted-foreground mr-auto text-xs">Los campos marcados con * son obligatorios</p>}
          <DialogClose render={<Button variant="outline" color="neutral" type="button" />}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </DialogClose>
          <Button
            type="button"
            color="primary"
            disabled={!puedeEnviar || soloEnLinea.disabled}
            title={soloEnLinea.tooltip ?? undefined}
            aria-busy={pendiente}
            onClick={vincular}
          >
            {pendiente ? <Spinner data-icon="inline-start" /> : <LinkIcon data-icon="inline-start" />}
            Vincular
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
