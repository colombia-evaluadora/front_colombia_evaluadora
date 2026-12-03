import { useState } from "react"
import { format } from "date-fns"
import { z } from "zod"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { ControlPointIcon, TrashIcon, XIcon } from "@/components/ui/icons"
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
import { EncuestaResultados } from "@/features/comunicaciones/chat/components/encuesta-panel"
import { EncuestaParticipante } from "@/features/comunicaciones/chat/components/encuesta-participante"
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
function NuevaEncuestaDialog({ detalle, onClose }: { detalle: EspacioDetalle; onClose: () => void }) {
  const { notify } = useNotify()
  const id = detalle.espacio.id
  const crear = useCrearEncuestaEspacio(id)
  const equipos = useEquiposQuery(id).data ?? []
  const [opciones, setOpciones] = useState(["", ""])
  const [tipo, setTipo] = useState<"UNICA" | "MULTIPLE">("UNICA")
  const [intentado, setIntentado] = useState(false)
  const errores = validarOpciones(opciones)
  const cierreEspacio = detalle.espacio.fechaCierre ? new Date(`${detalle.espacio.fechaCierre.slice(0, 10)}T23:59`) : undefined

  const form = useAppForm({
    defaultValues: { pregunta: "", fechaCierre: "", dirigida: TODO_EL_ESPACIO, resumen: "PUBLICOS" as "PUBLICOS" | "AL_CIERRE" },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      if (!opcionesValidas(opciones)) return
      const ok = await crear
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
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Nueva encuesta</DialogTitle>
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
                      color="destructive"
                      size="icon-sm"
                      aria-label={`Quitar opción ${i + 1}`}
                      onClick={() => setOpciones((l) => l.filter((_, j) => j !== i))}
                    >
                      <TrashIcon />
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
            Publicar encuesta
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Tarjeta de una encuesta: «Encuesta: pregunta ‹Abierta · cierra dd/MM›» y, según el rol, responder o gestionar. */
function TarjetaEncuesta({ item, equipo }: { item: EncuestaEspacio; equipo: string | null }) {
  const { data: e, isPending, isError } = useEncuestaQuery(item.conversacionId)
  if (isPending) return <Skeleton className="h-40 w-full" />
  if (isError || !e) return <p className="text-sm text-red">No se pudo cargar la encuesta.</p>
  const gestiona = e.gestiona ?? e.esCreador
  const abierta = estadoEleccion(e) === "ACTIVA"
  return (
    <section className="space-y-3 rounded-md border p-4">
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold">Encuesta: {e.preguntas[0]?.texto ?? e.nombre}</h3>
        <Badge variant="soft" color={abierta ? "success" : "neutral"}>
          {abierta ? "Abierta" : "Cerrada"}
          {abierta && e.fechaCierre ? ` · cierra ${format(new Date(e.fechaCierre), "dd/MM")}` : ""}
        </Badge>
        {equipo && <span className="text-xs text-muted-foreground">{equipo}</span>}
      </header>
      {gestiona ? <EncuestaResultados encuesta={e} isPending={false} /> : <EncuestaParticipante encuesta={e} isPending={false} />}
    </section>
  )
}

/** Pestaña Encuestas del espacio (M.3.HER.2): + Nueva encuesta (solo el docente) y las encuestas. */
export function EncuestasEspacio({ detalle }: { detalle: EspacioDetalle }) {
  const id = detalle.espacio.id
  const { data: encuestas = [], isPending, isError } = useEncuestasEspacioQuery(id)
  const equipos = useEquiposQuery(id).data ?? []
  const [nueva, setNueva] = useState(false)
  const puedeCrear = detalle.puedeAdministrar && detalle.herramientas.includes("ENCUESTAS")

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
        <p className="py-6 text-center text-sm text-muted-foreground">Todavía no hay encuestas en este espacio.</p>
      ) : (
        encuestas.map((item) => (
          <TarjetaEncuesta
            key={item.conversacionId}
            item={item}
            equipo={item.equipoId ? (equipos.find((q) => q.id === item.equipoId)?.nombre ?? null) : null}
          />
        ))
      )}
      {nueva && <NuevaEncuestaDialog detalle={detalle} onClose={() => setNueva(false)} />}
    </div>
  )
}
