"use no memo"

import { useState } from "react"
import { toast } from "sonner"

import { MarcoOpciones } from "@/components/marco-opciones"
import { Badge } from "@/components/ui/badge"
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
import { CheckIcon, MapPinIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"

import { MatriculaSelectField } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import { useUbicar } from "@/features/coverage/inscripcion-reservas/api/mutations/territorial"
import { useOpcionesUbicacionQuery } from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"
import type {
  EnRedistribucion,
  OpcionUbicacion,
  TipoCupo,
} from "@/features/coverage/inscripcion-reservas/api/types/territorial"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { km, num } from "@/features/coverage/inscripcion-reservas/components/table/territorial-comunes"

/** Sin la autorización de datos del acudiente solo se ubica con su confirmación (3.5): el interruptor queda en Sí. */
function ConfirmacionAcudiente({
  valor,
  onChange,
  bloqueada,
}: {
  valor: boolean
  onChange: (v: boolean) => void
  bloqueada: string | null
}) {
  return (
    <MarcoOpciones
      id="ubicar-confirmacion"
      label="Requiere confirmación del acudiente"
      required
      descripcion={bloqueada ?? undefined}
      className="w-fit"
    >
      <label className="flex cursor-pointer items-center gap-2">
        <Switch
          checked={valor}
          onCheckedChange={onChange}
          disabled={Boolean(bloqueada)}
          aria-labelledby="ubicar-confirmacion-label"
        />
        <span>{valor ? "Sí" : "No"}</span>
      </label>
    </MarcoOpciones>
  )
}

const nombreTipo = (t: TipoCupo) => (t === "OFICIAL" ? "oficial" : "contratado")
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

/**
 * Ubicar (3.10): elige sede y jornada con cupo, el tipo de cupo y si el acudiente
 * confirma. Con varios, todos son del mismo grado y modalidad y van a la misma
 * opción; el back solo lista las que tienen cupo del tipo elegido para todos.
 */
export function UbicarDialog({
  inscripciones,
  onOpenChange,
  onUbicado,
}: {
  inscripciones: EnRedistribucion[]
  onOpenChange: (open: boolean) => void
  onUbicado: () => void
}) {
  const primera = inscripciones[0]
  const n = inscripciones.length
  const ubicar = useUbicar()
  const [soloJornada, setSoloJornada] = useState(false)
  const [establecimiento, setEstablecimiento] = useState("")
  const [elegida, setElegida] = useState<number | null>(null)
  const [tipo, setTipo] = useState<TipoCupo>("OFICIAL")
  const [confirmacionElegida, setConfirmacion] = useState(true)
  // Carrera por el último cupo (3.5): la ventana queda abierta hasta Entendido, con la opción que se eligió.
  const [espera, setEspera] = useState<{ opcion: OpcionUbicacion; aspirantes: string[] } | null>(null)
  const { data: opciones = [], isPending } = useOpcionesUbicacionQuery(primera?.id, tipo, Math.max(n, 1))

  // Al cambiar el Tipo de cupo la tabla se recarga y se descarta la fila elegida (3.5).
  const cambiarTipo = (t: TipoCupo) => {
    setTipo(t)
    setElegida(null)
  }

  // Cada apertura empieza limpia.
  const clave = inscripciones.map((r) => r.id).join(",")
  const [abiertaPara, setAbiertaPara] = useState("")
  if (n && abiertaPara !== clave) {
    setAbiertaPara(clave)
    setSoloJornada(false)
    setEstablecimiento("")
    setTipo("OFICIAL")
    setElegida(null)
    setConfirmacion(true)
  }

  const sinAutorizacion = inscripciones.filter((r) => r.autorizaDatos === false).length
  const bloqueada = !sinAutorizacion
    ? null
    : n === 1
      ? "La inscripción no tiene la autorización de datos del acudiente: la ubicación requiere su confirmación."
      : `${plural(sinAutorizacion, "estudiante marcado no tiene", "estudiantes marcados no tienen")} la autorización de datos del acudiente: la ubicación requiere la confirmación de cada uno.`
  const confirmacion = sinAutorizacion > 0 || confirmacionElegida

  const visibles = opciones.filter(
    (o) =>
      (!soloJornada || o.jornadaPedida) &&
      (!establecimiento || o.establecimiento === establecimiento),
  )
  const opcion = visibles.find((o) => o.id === elegida)
  const horas = opcion?.horasConfirmacion ?? 24
  // Con varios: quiénes pidieron una jornada distinta de la elegida.
  const otraJornada =
    opcion && n > 1 ? inscripciones.filter((r) => r.jornada !== opcion.jornada) : []
  const cerrar = (o: boolean) => {
    if (ubicar.isPending) return
    if (!o) {
      setAbiertaPara("")
      setEspera(null)
    }
    onOpenChange(o)
  }

  if (espera)
    return (
      <ListaEsperaDialog
        {...espera}
        onEntendido={() => {
          cerrar(false)
          onUbicado()
        }}
      />
    )

  const vacio = opciones.length
    ? "Ninguna sede con cupo cumple el filtro."
    : `No hay Sedes con cupo ${nombreTipo(tipo)} en ${primera?.grado} · ${primera?.modalidad}${n > 1 ? ` para los ${n} estudiantes: marque menos estudiantes` : ""}.`

  return (
    <Dialog open={n > 0} onOpenChange={cerrar}>
      <DialogContent showCloseButton={false} className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {n === 1
              ? `Ubicar estudiante — ${primera.aspirante}`
              : `Ubicar estudiantes — ${n} estudiantes de ${primera?.grado} · ${primera?.modalidad}`}
          </DialogTitle>
          <DialogDescription>
            {n === 1
              ? `Inscripción ${primera.numero} · ${primera.grado} · ${primera.modalidad} · Jornada pedida: ${primera.jornada}`
              : `Van todos a la misma sede y jornada; solo se listan las que tienen cupo para los ${n}.`}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-start gap-x-8 gap-y-3">
          <MarcoOpciones id="ubicar-tipo-cupo" label="Tipo de cupo" required className="w-fit">
            <RadioGroup
              value={tipo}
              onValueChange={(v) => cambiarTipo(v as TipoCupo)}
              className="flex gap-4"
              aria-labelledby="ubicar-tipo-cupo-label"
            >
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <RadioGroupItem value="OFICIAL" />
                Oficial
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <RadioGroupItem value="CONTRATADO" />
                Contratado
              </label>
            </RadioGroup>
          </MarcoOpciones>
          <ConfirmacionAcudiente valor={confirmacion} onChange={setConfirmacion} bloqueada={bloqueada} />
        </div>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <div className="w-64">
            <MatriculaSelectField
              id="ubicar-establecimiento"
              label="Establecimiento"
              placeholder="Todos"
              value={establecimiento}
              options={[...new Set(opciones.map((o) => o.establecimiento))]}
              onChange={setEstablecimiento}
            />
          </div>
          <label className="flex h-10 w-fit cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={soloJornada} onCheckedChange={(v) => setSoloJornada(!!v)} />
            Solo la jornada pedida
          </label>
        </div>
        {isPending ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <RadioGroup
            value={elegida == null ? "" : String(elegida)}
            onValueChange={(v) => setElegida(Number(v))}
            aria-label="Sede y jornada"
          >
            {/* Filas compactas: py-2 en vez del py-3 de la tabla de página. */}
            <Table className="[&_td]:py-2">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10" />
                  <TableHead>Establecimiento</TableHead>
                  <TableHead>Sede</TableHead>
                  <TableHead>Jornada</TableHead>
                  <TableHead className="whitespace-normal">Dentro del área de influencia</TableHead>
                  <TableHead className="text-center">Distancia (km)</TableHead>
                  <TableHead className="text-center">Cupo libre</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="whitespace-normal py-8 text-center text-muted-foreground">
                      {vacio}
                    </TableCell>
                  </TableRow>
                ) : (
                  visibles.map((o) => {
                    const activa = o.id === elegida
                    return (
                      <TableRow
                        key={o.id}
                        aria-selected={activa}
                        // Selección en el tono primario, más liviana que el gris de `selected`.
                        className={cn("cursor-pointer", activa && "bg-primary/10 hover:bg-primary/10")}
                        onClick={() => setElegida(o.id)}
                      >
                        <TableCell>
                          <RadioGroupItem
                            value={String(o.id)}
                            aria-label={`${o.establecimiento}, ${o.sede}, ${o.jornada}`}
                          />
                        </TableCell>
                        <TableCell>{o.establecimiento}</TableCell>
                        <TableCell>{o.sede}</TableCell>
                        <TableCell>{o.jornada}</TableCell>
                        <TableCell>
                          <Badge
                            variant="soft"
                            color={o.dentroAreaInfluencia ? "success" : "neutral"}
                            className="text-xs font-medium tracking-normal"
                          >
                            {o.dentroAreaInfluencia && (
                              <span aria-hidden className="size-1.5 rounded-full bg-current" />
                            )}
                            {o.dentroAreaInfluencia ? "Sí" : "No"}
                          </Badge>
                        </TableCell>
                        <TableCell className={cn(num, "text-center")}>{km(o.distanciaKm)}</TableCell>
                        <TableCell className={cn(num, "text-center")}>{o.cupoLibre}</TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </RadioGroup>
        )}
        {otraJornada.length > 0 && (
          <Aviso tono="warning">
            {otraJornada.length} de {n} estudiantes pidieron otra jornada.
          </Aviso>
        )}
        {n === 1 && opcion && !opcion.jornadaPedida && (
          <Aviso tono="warning">
            La jornada {opcion.jornada} es distinta de la pedida ({primera.jornada}).
          </Aviso>
        )}
        {confirmacion && opcion && (
          <Aviso tono="info">
            {n > 1 ? "Cada acudiente tiene" : "El acudiente tiene"} {plural(horas, "hora", "horas")} para confirmar.
          </Aviso>
        )}
        <DialogFooter className="items-center">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral"
            disabled={ubicar.isPending}
            onClick={() => cerrar(false)}
          >
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            disabled={ubicar.isPending || !opcion}
            onClick={() =>
              ubicar.mutate(
                {
                  inscripciones: inscripciones.map((r) => r.id),
                  opcionId: opcion?.id ?? 0,
                  tipoCupo: tipo,
                  requiereConfirmacion: confirmacion,
                },
                {
                  onSuccess: ({ ubicados, omitidos, enListaEspera = [] }) => {
                    // Mensajes de Ubicar por lote (Cobertura Educativa 3.10).
                    if (ubicados > 0 || !enListaEspera.length)
                      toast.success(
                      confirmacion
                        ? `Ubicación propuesta a ${plural(ubicados, "estudiante", "estudiantes")}. ${ubicados === 1 ? "El acudiente tiene" : "Cada acudiente tiene"} ${plural(horas, "hora", "horas")} para confirmar.`
                        : `${plural(ubicados, "estudiante ubicado", "estudiantes ubicados")}.`,
                    )
                    if (omitidos.length)
                      toast.warning(
                        `No se incluyó ${omitidos.length === 1 ? "la inscripción" : "las inscripciones"} ${omitidos.join(", ")}: ya no ${omitidos.length === 1 ? "estaba" : "estaban"} en redistribución.`,
                      )
                    // Con lista de espera, la ventana de aviso reemplaza al modal hasta Entendido (y onUbicado
                    // espera a ese clic: desde el detalle, vuelve a la lista y desmontaría la ventana). El back
                    // devuelve los números de inscripción: se muestran los nombres de los marcados.
                    if (enListaEspera.length && opcion) {
                      setEspera({
                        opcion,
                        aspirantes: enListaEspera.map(
                          (num) => inscripciones.find((r) => r.numero === num)?.aspirante ?? `la inscripción ${num}`,
                        ),
                      })
                    } else {
                      cerrar(false)
                      onUbicado()
                    }
                  },
                },
              )
            }
          >
            {ubicar.isPending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <MapPinIcon data-icon="inline-start" />
            )}
            Ubicar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** «a», «a y b», «a, b y c». */
const enumerar = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`)

/**
 * La ubicación quedó en lista de espera (C.3.ET.RED.3b): al ubicar sin confirmación, otro proceso ocupó el
 * último cupo de la Sede y Jornada elegidas. La opción de redistribución queda En lista de espera del
 * establecimiento y el estudiante sigue En redistribución; si luego se admite, queda Ubicado (3.5).
 */
function ListaEsperaDialog({
  opcion,
  aspirantes,
  onEntendido,
}: {
  opcion: OpcionUbicacion
  aspirantes: string[]
  onEntendido: () => void
}) {
  const uno = aspirantes.length === 1
  return (
    <Dialog open onOpenChange={(o) => !o && onEntendido()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WarningIcon className="size-5 shrink-0 text-orange" aria-hidden />
            La ubicación quedó en lista de espera
          </DialogTitle>
          <DialogDescription render={<div className="flex flex-col gap-3 text-sm text-foreground" />}>
            <p>
              Otro proceso ocupó el último cupo de{" "}
              <strong>
                {opcion.establecimiento} · {opcion.sede} · {opcion.jornada}
              </strong>{" "}
              antes de guardar la ubicación de <strong>{enumerar(aspirantes)}</strong>.
            </p>
            <p>
              {uno ? "La opción de redistribución quedó" : "Las opciones de redistribución quedaron"}{" "}
              <strong>En lista de espera</strong> de {opcion.establecimiento} y{" "}
              {uno ? "el estudiante sigue" : "los estudiantes siguen"} <strong>En redistribución</strong>.
            </p>
          </DialogDescription>
        </DialogHeader>
        <Aviso tono="info">
          {uno
            ? "Si se libera un cupo y se admite la opción, el estudiante sale de la lista y queda Ubicado."
            : "Si se libera un cupo y se admite la opción de un estudiante, sale de la lista y queda Ubicado."}
        </Aviso>
        <DialogFooter>
          <Button type="button" onClick={onEntendido}>
            <CheckIcon data-icon="inline-start" />
            Entendido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
