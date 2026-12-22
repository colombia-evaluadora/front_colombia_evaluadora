import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  CaretDownIcon,
  CaretRightIcon,
  ControlPointIcon,
  DotsThreeVerticalIcon,
  MagnifyingGlassIcon,
  WarningIcon,
  XIcon,
} from "@/components/ui/icons"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useParticipantesQuery } from "@/features/comunicaciones/espacios/api/query/use-espacios-query"
import {
  useEquiposQuery,
  useGuardarEquipo,
  useMoverAEquipo,
  type Equipo,
} from "@/features/comunicaciones/espacios/api/query/use-foro-equipos-query"
import type { EspacioDetalle } from "@/features/comunicaciones/espacios/api/types"
import { ChatEspacio } from "@/features/comunicaciones/espacios/components/chat-espacio"
import { ForoEspacio } from "@/features/comunicaciones/espacios/components/foro-espacio"
import { MiEquipo } from "@/features/comunicaciones/espacios/components/mi-equipo"

const MAX_NOMBRE = 60

/**
 * Nuevo equipo / Editar equipo (Sección 5.5): Nombre del equipo (60, con contador) y Estudiantes de la
 * [Ejecución] con búsqueda. Quien ya está en otro equipo aparece sin casilla y con el nombre de su equipo
 * debajo (un equipo como máximo; se cambia con Mover). Contador «N seleccionados de los M estudiantes».
 */
function DialogoEquipo({
  espacioId,
  equipo,
  equipos,
  onCerrar,
}: {
  espacioId: number
  equipo: Equipo | null
  equipos: Equipo[]
  onCerrar: () => void
}) {
  const { notify } = useNotify()
  const { data: participantes = [] } = useParticipantesQuery(espacioId, null)
  const guardar = useGuardarEquipo(espacioId)
  const [nombre, setNombre] = useState(equipo?.nombre ?? "")
  const [miembros, setMiembros] = useState<number[]>(equipo?.miembros.map((m) => m.usuarioId) ?? [])
  const [buscar, setBuscar] = useState("")
  const [intento, setIntento] = useState(false)
  const estudiantes = participantes.filter((p) => p.rol === "ESTUDIANTE")
  const filtro = buscar.trim().toLowerCase()
  const visibles = filtro ? estudiantes.filter((s) => s.nombre.toLowerCase().includes(filtro)) : estudiantes
  const equipoDe = (usuario: number) =>
    equipos.find((q) => q.id !== equipo?.id && q.miembros.some((m) => m.usuarioId === usuario))
  const originales = equipo?.miembros.map((m) => m.usuarioId) ?? []
  const salen = originales.some((u) => !miembros.includes(u))
  const nombreInvalido = intento && !nombre.trim()
  const miembrosInvalido = intento && miembros.length === 0

  const confirmar = () => {
    setIntento(true)
    if (!nombre.trim() || miembros.length === 0) return
    guardar.mutate(
      { equipo: equipo?.id ?? null, nombre: nombre.trim(), miembros },
      { onSuccess: onCerrar, onError: (error) => notify(getErrorMessage(error), { variant: "error" }) },
    )
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !guardar.isPending && onCerrar()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{equipo ? `Editar ${equipo.nombre}` : "Nuevo equipo"}</DialogTitle>
          <DialogDescription className="sr-only">
            Cada estudiante pertenece a un equipo como máximo; los que no se seleccionan quedan sin equipo.
          </DialogDescription>
        </DialogHeader>
        <Field variant="outlined" data-invalid={nombreInvalido || undefined}>
          <FieldLabel htmlFor="nombre-equipo">Nombre del equipo *</FieldLabel>
          <Input
            id="nombre-equipo"
            placeholder="Escriba el nombre"
            maxLength={MAX_NOMBRE}
            value={nombre}
            aria-invalid={nombreInvalido || undefined}
            onChange={(e) => setNombre(e.target.value)}
          />
          <span className="flex justify-between gap-2">
            {nombreInvalido ? <span className="text-xs text-red">El nombre del equipo es obligatorio.</span> : <span />}
            <CharacterCounter value={nombre} max={MAX_NOMBRE} />
          </span>
        </Field>
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm">
            Estudiantes<span className="text-red">*</span>
          </legend>
          <div className="rounded-md border">
          <div className="relative border-b">
            <MagnifyingGlassIcon
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              className="rounded-b-none border-0 pl-8 shadow-none focus-visible:ring-0"
              aria-label="Buscar estudiante"
              placeholder="Buscar estudiante"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
            />
          </div>
          <ul className="grid max-h-64 gap-x-4 gap-y-2 overflow-y-auto p-3 sm:grid-cols-3">
            {visibles.length === 0 && <li className="text-sm text-muted-foreground">Sin estudiantes.</li>}
            {visibles.map((s) => {
              const otro = equipoDe(s.usuarioId)
              if (otro) {
                // Ya tiene equipo: casilla deshabilitada (M.3.HER.8) y el nombre de su equipo debajo.
                return (
                  <li key={s.usuarioId} className="text-sm text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <Checkbox disabled checked={false} aria-label={`${s.nombre} (ya está en ${otro.nombre})`} />
                      {s.nombre}
                    </span>
                    <span className="block pl-6 text-xs">{otro.nombre}</span>
                  </li>
                )
              }
              return (
                <li key={s.usuarioId}>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={miembros.includes(s.usuarioId)}
                      onCheckedChange={(marcado) =>
                        setMiembros(marcado ? [...miembros, s.usuarioId] : miembros.filter((u) => u !== s.usuarioId))
                      }
                    />
                    {s.nombre}
                  </label>
                </li>
              )
            })}
          </ul>
          </div>
          <p className={miembrosInvalido ? "text-xs text-red" : "text-xs text-muted-foreground"}>
            {miembrosInvalido
              ? "Seleccione al menos un estudiante."
              : `${miembros.length} seleccionados de los ${estudiantes.length} estudiantes de la actividad`}
          </p>
        </fieldset>
        {salen && (
          <p role="alert" className="flex items-start gap-2 rounded-md border border-yellow-stroke bg-yellow-22 p-2 text-sm">
            <WarningIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-yellow" />
            Quien sale del equipo pierde el acceso a su contenido exclusivo, aunque sus aportaciones se conservan.
          </p>
        )}
        <DialogFooter className="items-center">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" disabled={guardar.isPending} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button disabled={guardar.isPending} aria-busy={guardar.isPending} onClick={confirmar}>
            {equipo ? "Guardar" : "Crear equipo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Mover a un estudiante entre equipos (M.3.HER.3). Un solo POST a `equipos/mover`: comms-service lo
 * saca del equipo de origen y lo suma al destino en la misma transacción, sin reenviar las listas.
 * La advertencia de la Regla 54 va antes de confirmar.
 */
function DialogoMover({
  espacioId,
  estudiante,
  origen,
  equipos,
  onCerrar,
}: {
  espacioId: number
  estudiante: Integrante
  origen: Equipo | null
  equipos: Equipo[]
  onCerrar: () => void
}) {
  const { notify } = useNotify()
  const guardar = useMoverAEquipo(espacioId)
  const destinos = equipos.filter((q) => q.id !== origen?.id)
  const [destinoId, setDestinoId] = useState<number | null>(destinos.length === 1 ? destinos[0].id : null)
  const destino = destinos.find((q) => q.id === destinoId) ?? null

  const confirmar = () => {
    if (!destino) return
    guardar.mutate(
      { estudiante: estudiante.usuarioId, equipo: destino.id },
      { onSuccess: onCerrar, onError: (error) => notify(getErrorMessage(error), { variant: "error" }) },
    )
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !guardar.isPending && onCerrar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WarningIcon aria-hidden className="size-5 shrink-0 text-yellow" />
            {destino ? `Mover a ${estudiante.nombre} al ${destino.nombre}` : `Mover a ${estudiante.nombre}`}
          </DialogTitle>
          {destino && (
            <DialogDescription>
              Verá el historial del {destino.nombre}
              {origen ? ` y perderá el acceso al contenido exclusivo del ${origen.nombre}` : ""}. Sus aportaciones
              anteriores se conservan.
            </DialogDescription>
          )}
        </DialogHeader>
        {destinos.length > 1 && (
          <fieldset className="space-y-1">
            <legend className="mb-1 text-sm font-medium">Equipo de destino</legend>
            {destinos.map((q) => (
              <label key={q.id} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="destino-equipo"
                  checked={destinoId === q.id}
                  onChange={() => setDestinoId(q.id)}
                />
                {q.nombre}
              </label>
            ))}
          </fieldset>
        )}
        <DialogFooter>
          <Button variant="outline" color="neutral" disabled={guardar.isPending} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button disabled={!destino || guardar.isPending} onClick={confirmar}>
            Confirmar cambio
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface Integrante {
  usuarioId: number
  nombre: string
}

/**
 * Equipos de trabajo (M.3.HER.3, Sección 5.5): filas plegables «Equipo X (N) integrantes» con su menú ⁞
 * (solo el docente) y «Sin equipo (N)» aparte. Cada integrante ve solo el suyo.
 */
export function EquiposEspacio({ detalle }: { detalle: EspacioDetalle }) {
  const id = detalle.espacio.id
  const { data: equipos = [], isPending, isError } = useEquiposQuery(id)
  const { espacio, herramientas, puedeAdministrar, puedeEscribir } = detalle
  const gestiona = puedeAdministrar && herramientas.includes("EQUIPOS")
  // Participantes solo para el docente: "Sin equipo" es información de gestión.
  const { data: participantes = [] } = useParticipantesQuery(id, null, gestiona)
  const [editando, setEditando] = useState<Equipo | "nuevo" | null>(null)
  const [abierto, setAbierto] = useState<number | null>(null)
  const [moviendo, setMoviendo] = useState<{ estudiante: Integrante; origen: Equipo | null } | null>(null)
  const conEquipo = new Set(equipos.flatMap((q) => q.miembros.map((m) => m.usuarioId)))
  const sinEquipo = participantes.filter((p) => p.rol === "ESTUDIANTE" && !conEquipo.has(p.usuarioId))

  if (isPending) return <Skeleton className="h-40 w-full" />
  if (isError) return <p className="text-sm text-red">No se pudieron cargar los equipos.</p>

  if (espacio.rol === "ESTUDIANTE" && equipos.length === 1) return <MiEquipo detalle={detalle} equipo={equipos[0]} />

  const nombres = (lista: Integrante[]) => lista.map((m) => m.nombre).join(" · ")

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">
          {["Equipos de trabajo", espacio.grupo, espacio.asignatura].filter(Boolean).join(" · ")}
        </h2>
        {gestiona && (
          <Button onClick={() => setEditando("nuevo")}>
            <ControlPointIcon data-icon="inline-start" />
            Nuevo equipo
          </Button>
        )}
      </div>
      {equipos.length === 0 && (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {espacio.rol === "ESTUDIANTE" ? "Todavía no tiene un equipo asignado" : "Todavía no hay equipos."}
        </p>
      )}
      {equipos.length > 0 && (
        <ul className="divide-y rounded-md border">
          {equipos.map((q) => {
            const desplegado = abierto === q.id
            const Caret = desplegado ? CaretDownIcon : CaretRightIcon
            return (
              <li key={q.id}>
                <div className="flex items-center gap-2 px-3 py-2.5">
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm"
                    aria-expanded={desplegado}
                    onClick={() => setAbierto(desplegado ? null : q.id)}
                  >
                    <Caret aria-hidden className="size-5 shrink-0" />
                    <span className="shrink-0 font-medium">
                      {q.nombre} ({q.miembros.length})
                    </span>
                    <span className="min-w-0 truncate text-muted-foreground">
                      {q.miembros.length === 0 ? "Sin integrantes" : nombres(q.miembros)}
                    </span>
                  </button>
                  {gestiona && (
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button variant="ghost" color="neutral" size="icon-sm" aria-label={`Acciones del ${q.nombre}`}>
                            <DotsThreeVerticalIcon />
                          </Button>
                        }
                      />
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditando(q)}>Editar equipo</DropdownMenuItem>
                        {equipos.length > 1 &&
                          q.miembros.map((m) => (
                            <DropdownMenuItem key={m.usuarioId} onClick={() => setMoviendo({ estudiante: m, origen: q })}>
                              Mover a {m.nombre}
                            </DropdownMenuItem>
                          ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
                {desplegado && (
                  <div className="space-y-4 border-t px-3 py-3">
                    <section>
                      <h4 className="mb-2 text-sm font-medium">Conversación del equipo</h4>
                      <ChatEspacio detalle={detalle} equipo={q.id} puedeEscribir={puedeEscribir && herramientas.includes("CHAT")} />
                    </section>
                    <section>
                      <h4 className="mb-2 text-sm font-medium">Temas del equipo</h4>
                      <ForoEspacio detalle={detalle} equipo={q.id} puedeEscribir={puedeEscribir && herramientas.includes("FORO")} />
                    </section>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {gestiona && sinEquipo.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-1 text-sm">
          <span>Sin equipo ({sinEquipo.length}):</span>
          {sinEquipo.map((m, i) => (
            <span key={m.usuarioId} className="inline-flex items-center text-muted-foreground">
              {i > 0 && "· "}
              {m.nombre}
              {equipos.length > 0 && (
                <Button
                  variant="link"
                  size="sm"
                  aria-label={`Mover a ${m.nombre} a un equipo`}
                  onClick={() => setMoviendo({ estudiante: m, origen: null })}
                >
                  Mover
                </Button>
              )}
            </span>
          ))}
        </p>
      )}
      {editando && (
        <DialogoEquipo
          espacioId={id}
          equipo={editando === "nuevo" ? null : editando}
          equipos={equipos}
          onCerrar={() => setEditando(null)}
        />
      )}
      {moviendo && (
        <DialogoMover
          espacioId={id}
          estudiante={moviendo.estudiante}
          origen={moviendo.origen}
          equipos={equipos}
          onCerrar={() => setMoviendo(null)}
        />
      )}
    </div>
  )
}
