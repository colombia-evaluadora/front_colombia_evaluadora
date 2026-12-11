"use no memo"

import { MarcoOpciones } from "@/components/marco-opciones"
import { useState } from "react"
import { toast } from "sonner"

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

function ConfirmacionAcudiente({
  valor,
  onChange,
}: {
  valor: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <MarcoOpciones id="ubicar-confirmacion-acudiente" label="Requiere confirmación del acudiente">
      <label className="flex w-fit cursor-pointer items-center gap-2">
        <Switch
          round
          size="sm"
          checked={valor}
          onCheckedChange={onChange}
          aria-labelledby="ubicar-confirmacion-acudiente-label"
        />
        <span className={valor ? undefined : "text-muted-foreground"}>{valor ? "Sí" : "No"}</span>
      </label>
    </MarcoOpciones>
  )
}

/** Cupo libre de la opción para el tipo dado. */
const cupoLibre = (o: OpcionUbicacion, t: TipoCupo) =>
  t === "OFICIAL" ? o.cupoOficialLibre : (o.cupoContratadoLibre ?? 0)

/**
 * Ubicar (3.10): elige sede y jornada con cupo, el tipo de cupo y si el acudiente
 * confirma. Con varios, todos son del mismo grado y modalidad y van a la misma
 * opción; solo se pueden elegir las que tienen cupo para todos.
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
  const { data: opciones = [], isPending } = useOpcionesUbicacionQuery(primera?.id)
  const ubicar = useUbicar()
  const [soloJornada, setSoloJornada] = useState(false)
  const [establecimiento, setEstablecimiento] = useState("")
  const [elegida, setElegida] = useState<number | null>(null)
  const [tipo, setTipo] = useState<TipoCupo>("OFICIAL")
  const [confirmacion, setConfirmacion] = useState(true)
  // Carrera por el último cupo (3.5): la ventana queda abierta hasta Entendido, con la opción que se eligió.
  const [espera, setEspera] = useState<{ opcion: OpcionUbicacion; aspirantes: string[] } | null>(null)

  const alcanza = (o: OpcionUbicacion, t: TipoCupo) => cupoLibre(o, t) >= n
  // Solo las filas con cupo del tipo elegido para todos los marcados.
  const conCupo = (t: TipoCupo) => opciones.filter((o) => alcanza(o, t))
  const cambiarTipo = (t: TipoCupo) => {
    setTipo(t)
    if (!conCupo(t).some((o) => o.id === elegida)) setElegida(conCupo(t)[0]?.id ?? null)
  }

  // Cada apertura empieza limpia; la primera opción con cupo (la más cercana) llega marcada.
  const clave = inscripciones.map((r) => r.id).join(",")
  const [abiertaPara, setAbiertaPara] = useState("")
  if (n && abiertaPara !== clave && opciones.length) {
    setAbiertaPara(clave)
    setSoloJornada(false)
    setEstablecimiento("")
    setTipo("OFICIAL")
    setElegida(conCupo("OFICIAL")[0]?.id ?? null)
    setConfirmacion(true)
  }

  const visibles = conCupo(tipo).filter(
    (o) =>
      (!soloJornada || o.jornadaPedida) &&
      (!establecimiento || o.establecimiento === establecimiento),
  )
  const opcion = visibles.find((o) => o.id === elegida)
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

  return (
    <Dialog open={n > 0} onOpenChange={cerrar}>
      <DialogContent className="sm:max-w-3xl">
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
        {/* La nota queda a 16px de la casilla y de Tipo de cupo (-mb-2 resta al gap-6 del diálogo). */}
        <div className="-mt-2 -mb-2 grid gap-4">
          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={soloJornada} onCheckedChange={(v) => setSoloJornada(!!v)} />
            Solo la jornada pedida
          </label>
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium whitespace-nowrap">
              <span className="text-red">*</span> Tipo de cupo
            </span>
            <RadioGroup
              value={tipo}
              onValueChange={(v) => cambiarTipo(v as TipoCupo)}
              className="flex gap-4"
              aria-label="Tipo de cupo"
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
          </div>
          <ConfirmacionAcudiente valor={confirmacion} onChange={setConfirmacion} />
        </div>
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
                  <TableHead>Área infl.</TableHead>
                  <TableHead className="text-center">km</TableHead>
                  <TableHead className="text-center">Cupo libre</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="whitespace-normal py-8 text-center text-muted-foreground">
                      {conCupo(tipo).length
                        ? "Ninguna sede con cupo cumple el filtro."
                        : n > 1
                          ? `Ninguna sede tiene cupo ${tipo === "OFICIAL" ? "oficial" : "contratado"} libre para los ${n} estudiantes: marque menos estudiantes.`
                          : `Ninguna sede tiene cupo ${tipo === "OFICIAL" ? "oficial" : "contratado"} libre.`}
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
                            {o.dentroAreaInfluencia ? "Sí" : "No"}
                          </Badge>
                        </TableCell>
                        <TableCell className={cn(num, "text-center")}>{km(o.distanciaKm)}</TableCell>
                        <TableCell className={cn(num, "text-center")}>{cupoLibre(o, tipo)}</TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </RadioGroup>
        )}
        {otraJornada.length > 0 ? (
          // Con confirmación, el aviso de jornada ya dice el plazo: no se repite en azul.
          <Aviso tono="warning">
            {otraJornada.length} de {n} estudiantes pidieron otra jornada.
            {confirmacion && " Cada acudiente confirma por separado y tiene 24 horas."}
          </Aviso>
        ) : (
          confirmacion && (
            <Aviso tono="info">
              {n > 1 ? "Cada acudiente tiene" : "El acudiente tiene"} 24 horas para confirmar.
            </Aviso>
          )
        )}
        <DialogFooter>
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
                        ? `Ubicación propuesta a ${ubicados} ${ubicados === 1 ? "estudiante" : "estudiantes"}. ${ubicados === 1 ? "El acudiente tiene" : "Cada acudiente tiene"} 24 horas para confirmar.`
                        : `${ubicados} ${ubicados === 1 ? "estudiante ubicado" : "estudiantes ubicados"}.`,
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
