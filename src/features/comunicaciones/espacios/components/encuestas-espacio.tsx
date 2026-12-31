import { useState } from "react"
import { format } from "date-fns"
import { z } from "zod"
import { EstadoVacio } from "@/components/estado-vacio"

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
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { ControlPointIcon, DotsThreeVerticalIcon, InfoIcon, LockIcon, PencilIcon, RemoveCircleOutlineIcon, UsersIcon, WarningIcon, XIcon, ChartBarIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { CharacterCounter } from "@/components/ui/character-counter"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"
import { maxLength, required } from "@/lib/forms/messages"
import { useEncuestaQuery } from "@/features/comunicaciones/chat/api/query/use-encuesta-query"
import {
  useCerrarEncuesta,
  useEditarEncuesta,
  useResponderEncuesta,
} from "@/features/comunicaciones/chat/api/mutations/use-crear-encuesta"
import type { Encuesta } from "@/features/comunicaciones/chat/api/types"
import { estadoEleccion } from "@/features/comunicaciones/chat/lib/eleccion"
import {
  MAX_OPCION,
  MAX_OPCIONES,
  MAX_PREGUNTA,
  MIN_OPCIONES,
  opcionesValidas,
  validarOpciones,
} from "@/features/comunicaciones/chat/lib/encuesta-academica"
import {
  useCrearEncuestaEspacio,
  useEncuestasEspacioQuery,
  type EncuestaEspacio,
} from "@/features/comunicaciones/espacios/api/query/use-encuestas-espacio"
import { useEquiposQuery } from "@/features/comunicaciones/espacios/api/query/use-foro-equipos-query"
import type { EspacioDetalle } from "@/features/comunicaciones/espacios/api/types"
import { BadgeEstadoEncuesta } from "@/features/comunicaciones/espacios/components/badge-estado-encuesta"
import { RespuestasIndividualesEncuesta } from "@/features/comunicaciones/espacios/components/respuestas-individuales-encuesta"

const FORM_ID = "nueva-encuesta-espacio"
// "0" = Todo el espacio; si no, el id del equipo (el select toma "" por vacío).
const TODO_EL_ESPACIO = "0"

const schema = z.object({
  pregunta: z.string().trim().min(1, required("La pregunta", { femenino: true })).max(MAX_PREGUNTA, maxLength(MAX_PREGUNTA, "La pregunta")),
  fechaCierre: z
    .string()
    .refine((v) => !!v, required("La fecha de cierre", { femenino: true }))
    .refine((v) => !v || new Date(v).getTime() > Date.now(), "La fecha de cierre debe ser futura."),
  dirigida: z.string(),
  resumen: z.enum(["PUBLICOS", "AL_CIERRE"]),
})

/**
 * «Nueva encuesta» del espacio (Comunicaciones 5.4, M.3.HER.2): Pregunta (500), Opciones (2 a 10, de
 * 150), Respuesta Única/Múltiple, Cierra (dentro del período del espacio), Dirigida a (Todo el espacio o
 * un equipo) y Resumen (Al responder / Solo al cierre). Los participantes los pone el espacio.
 */
function NuevaEncuestaDialog({
  detalle,
  editar,
  onClose,
}: {
  detalle: EspacioDetalle
  // Modificar (M.3.HER.5): solo sin respuestas; pregunta, opciones, tipo, cierre y resumen.
  editar?: Encuesta
  onClose: () => void
}) {
  const { notify } = useNotify()
  const id = detalle.espacio.id
  const crearEncuesta = useCrearEncuestaEspacio(id)
  const editarEncuesta = useEditarEncuesta(editar?.conversacionId ?? 0)
  const crear = editar ? editarEncuesta : crearEncuesta
  const equipos = useEquiposQuery(id).data ?? []
  const preguntaActual = editar?.preguntas[0]
  const [opciones, setOpciones] = useState(preguntaActual ? preguntaActual.opciones.map((o) => o.texto) : ["", ""])
  const [tipo, setTipo] = useState<"UNICA" | "MULTIPLE">(preguntaActual?.tipo === "MULTIPLE" ? "MULTIPLE" : "UNICA")
  const [intentado, setIntentado] = useState(false)
  const errores = validarOpciones(opciones)
  const cierreEspacio = detalle.espacio.fechaCierre ? new Date(`${detalle.espacio.fechaCierre.slice(0, 10)}T23:59`) : undefined

  const form = useAppForm({
    defaultValues: {
      pregunta: preguntaActual?.texto ?? "",
      fechaCierre: editar?.fechaCierre ? format(new Date(editar.fechaCierre), "yyyy-MM-dd'T'HH:mm") : "",
      dirigida: TODO_EL_ESPACIO,
      resumen: (editar?.resultados === "AL_CIERRE" ? "AL_CIERRE" : "PUBLICOS") as "PUBLICOS" | "AL_CIERRE",
    },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      if (!opcionesValidas(opciones)) return
      if (editar) {
        const editada = await editarEncuesta
          .mutateAsync({
            nombre: value.pregunta.trim(),
            descripcion: editar.descripcion,
            fechaInicio: editar.fechaInicio,
            fechaCierre: new Date(value.fechaCierre).toISOString(),
            resultados: value.resumen,
            preguntas: [{ tipo, texto: value.pregunta.trim(), opciones: opciones.map((o) => o.trim()) }],
          })
          .catch(() => null)
        if (!editada) return
        notify("Encuesta modificada.")
        onClose()
        return
      }
      const ok = await crearEncuesta
        .mutateAsync({
          pregunta: value.pregunta.trim(),
          opciones: opciones.map((o) => o.trim()),
          tipo,
          fechaCierre: new Date(value.fechaCierre).toISOString(),
          equipo: value.dirigida === TODO_EL_ESPACIO ? null : Number(value.dirigida),
          resumen: value.resumen,
        })
        .catch(() => null)
      if (!ok) return
      notify("Encuesta publicada.")
      onClose()
    },
  })

  return (
    <Dialog open onOpenChange={(o) => !o && !crear.isPending && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{editar ? "Modificar encuesta" : "Nueva encuesta"}</DialogTitle>
          <DialogDescription className="sr-only">
            No es un examen ni genera calificación. La encuesta no es anónima: usted ve quién respondió qué.
          </DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={crear.isError ? crear.error : null} fallback={crear.isError ? getErrorMessage(crear.error) : undefined} />
        <form
          id={FORM_ID}
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            setIntentado(true)
            void form.handleSubmit()
          }}
        >
          <form.AppField name="pregunta">
            {(f) => <f.TextField label="Pregunta" required maxLength={MAX_PREGUNTA} showCounter placeholder="Escriba la pregunta" />}
          </form.AppField>
          <div className="grid gap-3 sm:grid-cols-2">
            {opciones.map((o, i) => (
              <Field key={i} variant="outlined" data-invalid={(intentado && !!errores.porOpcion[i]) || undefined}>
                <FieldLabel htmlFor={`opcion-${i}`}>{`Opción ${i + 1} *`}</FieldLabel>
                <div className="flex items-center gap-1">
                  <Input
                    id={`opcion-${i}`}
                    placeholder="Agregar"
                    value={o}
                    maxLength={MAX_OPCION}
                    onChange={(ev) => setOpciones((l) => l.map((x, j) => (j === i ? ev.target.value : x)))}
                  />
                  {opciones.length > MIN_OPCIONES && (
                    <Button
                      type="button"
                      variant="ghost"
                      color="neutral"
                      size="icon-sm"
                      aria-label={`Quitar opción ${i + 1}`}
                      onClick={() => setOpciones((l) => l.filter((_, j) => j !== i))}
                    >
                      <RemoveCircleOutlineIcon />
                    </Button>
                  )}
                </div>
                <span className="flex justify-between gap-2">
                  {intentado && errores.porOpcion[i] ? <FieldError>{errores.porOpcion[i]}</FieldError> : <span />}
                  <CharacterCounter value={o} max={MAX_OPCION} />
                </span>
              </Field>
            ))}
          </div>
          {opciones.length < MAX_OPCIONES && (
            <Button type="button" variant="outline" color="neutral" onClick={() => setOpciones((l) => [...l, ""])}>
              <ControlPointIcon data-icon="inline-start" />
              Agregar opción
            </Button>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <MarcoOpciones id="tipo-respuesta" label="Respuesta" required>
              <RadioGroup value={tipo} onValueChange={(v) => setTipo(v as "UNICA" | "MULTIPLE")} className="flex gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <RadioGroupItem value="UNICA" />
                  Única
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <RadioGroupItem value="MULTIPLE" />
                  Múltiple
                </label>
              </RadioGroup>
            </MarcoOpciones>
            <form.AppField name="fechaCierre">
              {(f) => <f.DateField label="Cierra" required mode="datetime" minDate={new Date()} maxDate={cierreEspacio} />}
            </form.AppField>
            {!editar && (
            <form.AppField name="dirigida">
              {(f) => (
                <f.SelectField
                  label="Dirigida a"
                  options={[
                    { value: TODO_EL_ESPACIO, label: "Todo el espacio" },
                    ...equipos.map((q) => ({ value: String(q.id), label: q.nombre })),
                  ]}
                />
              )}
            </form.AppField>
            )}
            <form.AppField name="resumen">
              {(f) => (
                <f.SelectField
                  label="Resumen"
                  options={[
                    { value: "PUBLICOS", label: "Al responder" },
                    { value: "AL_CIERRE", label: "Solo al cierre" },
                  ]}
                />
              )}
            </form.AppField>
          </div>
        </form>
        <DialogFooter className="items-center">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" type="button" onClick={onClose} disabled={crear.isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} disabled={crear.isPending} aria-busy={crear.isPending}>
            {editar ? "Guardar cambios" : "Publicar encuesta"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const diaMes = (iso: string | null) => (iso ? format(new Date(iso), "dd/MM") : "")

/** Confirmación del cierre anticipado (M.3.HER.6): una encuesta cerrada no se reabre (Sección 5.9). */
function CerrarEncuestaDialog({ encuesta: e, onClose }: { encuesta: Encuesta; onClose: () => void }) {
  const { notify } = useNotify()
  const cerrar = useCerrarEncuesta(e.conversacionId)
  const pregunta = e.preguntas[0]?.texto ?? e.nombre
  const fecha = diaMes(e.fechaCierre)
  return (
    <AlertDialog open onOpenChange={(o) => !o && !cerrar.isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <WarningIcon aria-hidden className="size-5 text-orange" />
            Cerrar encuesta
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-2">
            <span className="block">
              Se cerrará <strong>{pregunta}</strong> antes de la fecha prevista{fecha ? ` (${fecha})` : ""}.
            </span>
            <span className="block">Los estudiantes ya no podrán responder ni cambiar su respuesta, y no podrá reabrirla.</span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ErrorNoticeBanner error={cerrar.isError ? cerrar.error : null} />
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={cerrar.isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            color="destructive"
            disabled={cerrar.isPending}
            aria-busy={cerrar.isPending}
            onClick={() =>
              cerrar.mutate(undefined, {
                onSuccess: () => {
                  notify("Encuesta cerrada.")
                  onClose()
                },
              })
            }
          >
            Cerrar encuesta
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** Barras del resumen: «opción ─── votos · %»; marca «Su respuesta» en la del estudiante. */
function ResumenEncuesta({ encuesta: e, marcar }: { encuesta: Encuesta; marcar?: number[] }) {
  const p = e.preguntas[0]
  if (!p) return null
  const base = p.totalRespuestas || 0
  return (
    <ul className="space-y-2">
      {p.opciones.map((o) => {
        const pct = base ? Math.round((o.votos / base) * 100) : 0
        return (
          <li key={o.id} className="grid grid-cols-[minmax(0,12rem)_1fr_auto] items-center gap-4 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate">{o.texto}</span>
              {marcar?.includes(o.id) && (
                <Badge variant="soft" color="info">
                  Su respuesta
                </Badge>
              )}
            </span>
            <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
              <span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
            </span>
            <span className="text-right text-muted-foreground tabular-nums">
              {o.votos} · {pct} %
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Vista del estudiante (Sección 5.4): aviso de que no es anónima, su opción y «Guardar respuesta»,
 * modificable hasta el cierre. Con «Solo al cierre» o silenciado no ve porcentajes; silenciado,
 * además, las opciones y el botón quedan deshabilitados (Sección 5.7).
 */
function ParticipanteEncuesta({ encuesta: e, silenciado }: { encuesta: Encuesta; silenciado: boolean }) {
  const { notify } = useNotify()
  const p = e.preguntas[0]
  const vigente = e.miRespuesta ?? []
  const [elegidas, setElegidas] = useState<number[]>(vigente)
  const responder = useResponderEncuesta(e.conversacionId)
  const abierta = estadoEleccion(e) === "ACTIVA"
  if (!p) return null
  const multiple = p.tipo === "MULTIPLE"
  const bloqueado = silenciado || !abierta || responder.isPending
  const sinCambios = elegidas.length === vigente.length && elegidas.every((x) => vigente.includes(x))
  // W.19.ESP.4a: el silenciado ve el resumen al cierre, como «Solo al cierre».
  const ocultarResumen = abierta && (silenciado || e.resultados === "AL_CIERRE")
  const verResumen = !ocultarResumen && (e.yaRespondi || !abierta)

  return (
    <div className="space-y-3">
      {abierta && (
        <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm">
          <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-blue" />
          Esta encuesta no es anónima: su docente ve quién respondió qué.
        </p>
      )}
      {abierta && (
        <form
          aria-label={`Responder: ${p.texto}`}
          className="space-y-3"
          onSubmit={(ev) => {
            ev.preventDefault()
            responder.mutate([{ preguntaId: p.id, opcionIds: elegidas, texto: null }], {
              onSuccess: () => notify("Respuesta guardada."),
            })
          }}
        >
          <fieldset className="space-y-2" disabled={bloqueado}>
            <legend className="sr-only">{p.texto}</legend>
            {p.opciones.map((o) => (
              <label key={o.id} className="flex items-center gap-2 text-sm has-disabled:opacity-60">
                <input
                  type={multiple ? "checkbox" : "radio"}
                  name={`encuesta-${e.conversacionId}`}
                  className="size-4 accent-primary"
                  checked={elegidas.includes(o.id)}
                  disabled={bloqueado}
                  onChange={(ev) =>
                    setElegidas((l) =>
                      multiple ? (ev.target.checked ? [...l, o.id] : l.filter((x) => x !== o.id)) : [o.id],
                    )
                  }
                />
                {o.texto}
              </label>
            ))}
          </fieldset>
          <ErrorNoticeBanner error={responder.isError ? responder.error : null} />
          <div className="flex flex-wrap items-center justify-end gap-3">
            {!silenciado && (
              <span className="text-sm text-muted-foreground">Puede cambiar su respuesta hasta el cierre.</span>
            )}
            <Button type="submit" disabled={bloqueado || elegidas.length === 0 || sinCambios} aria-busy={responder.isPending}>
              Guardar respuesta
            </Button>
          </div>
        </form>
      )}
      {verResumen && <ResumenEncuesta encuesta={e} marcar={vigente} />}
      {ocultarResumen && (
        <p className="text-sm text-muted-foreground">
          Resultados disponibles al cierre{e.fechaCierre ? ` (${diaMes(e.fechaCierre)})` : ""}
        </p>
      )}
    </div>
  )
}

/** Tarjeta de una encuesta (M.3.HER.2 / M.3.HER.5): cabecera con estado y menú ⁞ del docente. */
function TarjetaEncuesta({
  item,
  equipo,
  detalle,
  onVerRespuestas,
}: {
  item: EncuestaEspacio
  equipo: string | null
  detalle: EspacioDetalle
  onVerRespuestas: (e: Encuesta) => void
}) {
  const { data: e, isPending, isError } = useEncuestaQuery(item.conversacionId)
  const [dialogo, setDialogo] = useState<"modificar" | "cerrar" | null>(null)
  if (isPending) return <Skeleton className="h-40 w-full" />
  if (isError || !e) return <p className="text-sm text-red">No se pudo cargar la encuesta.</p>
  const gestiona = e.gestiona ?? e.esCreador
  const propietario = gestiona && detalle.espacio.rol === "PROPIETARIO"
  const abierta = estadoEleccion(e) === "ACTIVA"
  const conRespuestas = e.participantes > 0
  return (
    <section className="space-y-3 rounded-md border p-4">
      <header className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3 className="font-semibold">Encuesta: {e.preguntas[0]?.texto ?? e.nombre}</h3>
          <BadgeEstadoEncuesta encuesta={e} />
          {equipo && <span className="text-xs text-muted-foreground">{equipo}</span>}
        </div>
        {propietario && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" color="neutral" size="icon-sm" aria-label="Acciones de la encuesta">
                  <DotsThreeVerticalIcon />
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="min-w-56">
              <DropdownMenuItem onClick={() => onVerRespuestas(e)}>
                <UsersIcon />
                Ver respuestas individuales
              </DropdownMenuItem>
              <DropdownMenuItem disabled={conRespuestas || !abierta} onClick={() => setDialogo("modificar")}>
                <PencilIcon />
                Modificar
                {conRespuestas && <span className="ml-auto pl-4 text-xs text-muted-foreground">Ya tiene respuestas</span>}
              </DropdownMenuItem>
              {abierta && (
                <DropdownMenuItem onClick={() => setDialogo("cerrar")}>
                  <LockIcon />
                  Cerrar encuesta
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>
      {gestiona ? (
        <ResumenEncuesta encuesta={e} />
      ) : (
        <ParticipanteEncuesta key={(e.miRespuesta ?? []).join()} encuesta={e} silenciado={detalle.silenciado} />
      )}
      {gestiona && (
        <p className="text-sm text-muted-foreground">
          {e.participantes} de {e.totalHabilitados} estudiantes respondieron ·{" "}
          {e.cerradaPorDocente
            ? "Cerrada por el docente antes de la fecha prevista"
            : `Resumen: ${e.resultados === "AL_CIERRE" ? "solo al cierre" : "al responder"}`}
        </p>
      )}
      {dialogo === "modificar" && <NuevaEncuestaDialog detalle={detalle} editar={e} onClose={() => setDialogo(null)} />}
      {dialogo === "cerrar" && <CerrarEncuestaDialog encuesta={e} onClose={() => setDialogo(null)} />}
    </section>
  )
}

/** Pestaña Encuestas del espacio (M.3.HER.2): + Nueva encuesta (solo el docente) y las encuestas. */
export function EncuestasEspacio({ detalle }: { detalle: EspacioDetalle }) {
  const id = detalle.espacio.id
  const { data: encuestas = [], isPending, isError } = useEncuestasEspacioQuery(id)
  const equipos = useEquiposQuery(id).data ?? []
  const [nueva, setNueva] = useState(false)
  const [respuestas, setRespuestas] = useState<Encuesta | null>(null)
  const puedeCrear = detalle.puedeAdministrar && detalle.herramientas.includes("ENCUESTAS")

  // M.3.HER.7: las respuestas individuales reemplazan la lista hasta «Volver».
  if (respuestas) return <RespuestasIndividualesEncuesta encuesta={respuestas} onVolver={() => setRespuestas(null)} />

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">
          {["Encuestas", detalle.espacio.grupo, detalle.espacio.asignatura].filter(Boolean).join(" · ")}
        </h2>
        {puedeCrear && (
          <Button onClick={() => setNueva(true)}>
            <ControlPointIcon data-icon="inline-start" />
            Nueva encuesta
          </Button>
        )}
      </div>
      {isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : isError ? (
        <p className="text-sm text-red">No se pudieron cargar las encuestas.</p>
      ) : encuestas.length === 0 ? (
        <EstadoVacio icono={<ChartBarIcon />}>Todavía no hay encuestas en este espacio.</EstadoVacio>
      ) : (
        encuestas.map((item) => (
          <TarjetaEncuesta
            key={item.conversacionId}
            item={item}
            detalle={detalle}
            onVerRespuestas={setRespuestas}
            equipo={item.equipoId ? (equipos.find((q) => q.id === item.equipoId)?.nombre ?? null) : null}
          />
        ))
      )}
      {nueva && <NuevaEncuestaDialog detalle={detalle} onClose={() => setNueva(false)} />}
    </div>
  )
}
