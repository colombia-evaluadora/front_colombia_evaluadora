import { useEffect, useRef, useState } from "react"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useStore } from "@tanstack/react-form"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ImageUploadField } from "@/components/image-upload-field"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  PlusCircleIcon,
  XIcon,
} from "@/components/ui/icons"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"
import { maxLength, required } from "@/lib/forms/messages"
import { cn } from "@/lib/utils"
import { useJornadasEleccionQuery } from "@/features/comunicaciones/chat/api/query/use-jornadas-eleccion-query"
import { usePredeterminadoQuery } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import {
  useCrearEleccion,
  useEditarEleccion,
  type CandidatoNuevo,
} from "@/features/comunicaciones/chat/api/mutations/use-crear-eleccion"
import { iniciales } from "@/features/comunicaciones/chat/lib/chat-format"
import { isoALocal, validarInicioNoPasado, validarRangoFechas } from "@/features/comunicaciones/chat/lib/fechas-canal"
import { toNombreInput } from "@/features/establishment/shared/person-field-rules"
import { caracteresPermitidos } from "@/features/comunicaciones/chat/lib/texto-actividad"
import type { Eleccion } from "@/features/comunicaciones/chat/api/types"
import { SelectorVotantes } from "@/features/comunicaciones/chat/components/selector-votantes"
import { DateRangeField } from "@/features/establishment/academic-period/components/fields/date-range-field"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import {
  useAutoguardadoActividad,
  useEliminarBorradorActividad,
} from "@/features/comunicaciones/chat/api/mutations/use-borrador-actividad"
import { BarraBorrador } from "@/features/comunicaciones/chat/components/estado-autoguardado"
import {
  candidatosGuardables,
  datosDe,
  hayContenido,
  idsDe,
  revivirCandidatos,
} from "@/features/comunicaciones/chat/lib/borrador-actividad"
import { fotoComoDataUrl } from "@/features/comunicaciones/chat/lib/foto-candidato"

const MIN_CANDIDATOS = 2

// El rango se elige por días: abre al empezar el primero y cierra al terminar el último.
const aInicio = (dia: string) => `${dia}T00:00`
const aCierre = (dia: string) => `${dia}T23:59`

const datosSchema = z
  .object({
    nombre: z.string().trim().min(1, required("El nombre")).max(80, maxLength(80, "El nombre")).superRefine(caracteresPermitidos("El nombre")),
    descripcion: z.string().max(500, maxLength(500, "La descripción")).superRefine(caracteresPermitidos("La descripción", { puntuacion: true })),
    fechaInicio: z.string().nullable(),
    fechaCierre: z.string().nullable(),
    jornadaId: z.number().min(1, required("La jornada", { femenino: true })),
    // "Comentarios" del paso 1 (diseño 3846:71356): los participantes escriben en el canal.
    permiteComentarios: z.boolean(),
  })
  .superRefine((v, ctx) => validarRangoFechas(v, ctx))

type Datos = z.infer<typeof datosSchema>

const DATOS_INICIALES: Datos = {
  nombre: "",
  descripcion: "",
  fechaInicio: null,
  fechaCierre: null,
  jornadaId: 0,
  permiteComentarios: false,
}

interface CandidatoLocal extends CandidatoNuevo {
  clave: number
}

// `yyyy-MM-dd'T'HH:mm` local → ISO para el back.
const aIso = (v: string | null) => (v ? new Date(v).toISOString() : null)

export function CrearEleccionDialog({
  open,
  onClose,
  onCreada,
  editar,
  borrador,
}: {
  open: boolean
  onClose: () => void
  onCreada: (conversacionId: number) => void
  // "Editar elección" (diseño 4058:62794): mismos pasos sin el de votantes (el censo no cambia).
  // Quien la abre la monta con `key` para que los valores iniciales se lean una vez.
  editar?: Eleccion
  // Borrador retomado desde "Borradores y enviados" (montado con `key`). Con `editar`, son los
  // cambios sin guardar de esa edición (se aplican sobre lo publicado).
  borrador?: { id: number; datos: Record<string, unknown> | null }
}) {
  const { notify } = useNotify()
  const [paso, setPaso] = useState<1 | 2 | 3>(1)
  const [votantes, setVotantes] = useState<Set<number>>(() => idsDe(borrador?.datos?.votantes))
  const [votantesIntentado, setVotantesIntentado] = useState(false)
  const [candidatos, setCandidatos] = useState<CandidatoLocal[]>(() =>
    (editar && !Array.isArray(borrador?.datos?.candidatos)
      ? editar.candidatos
      : revivirCandidatos(borrador?.datos?.candidatos)
    ).map((c) => ({
      clave: siguienteClave++,
      nombre: c.nombre,
      numero: c.numero,
      lema: c.lema,
      foto: null,
      fotoUrl: c.fotoUrl,
    })),
  )
  const [descartar, setDescartar] = useState(false)
  // Figma 7162:78097: "Crear" está habilitado aunque falten candidatos; el aviso sale al intentarlo.
  const [faltanCandidatos, setFaltanCandidatos] = useState(false)
  const crearNueva = useCrearEleccion()
  const editarEleccion = useEditarEleccion(editar?.conversacionId ?? 0)
  const crear = editar ? editarEleccion : crearNueva
  const { data: jornadasEstablecimiento = [] } = useJornadasEleccionQuery()
  // Al editar, la jornada guardada se conserva aunque ya no esté en un periodo activo (el backend
  // la acepta si no cambia); así el select no queda en blanco.
  const jornadas =
    editar?.jornadaId && !jornadasEstablecimiento.some((j) => j.id === editar.jornadaId)
      ? [...jornadasEstablecimiento, { id: editar.jornadaId, nombre: "Jornada actual" }]
      : jornadasEstablecimiento

  const datos = useAppForm({
    defaultValues: datosDe(
      borrador?.datos,
      editar
        ? {
            nombre: editar.nombre,
            descripcion: editar.descripcion,
            fechaInicio: isoALocal(editar.fechaInicio),
            fechaCierre: isoALocal(editar.fechaCierre),
            jornadaId: editar.jornadaId,
            permiteComentarios: !!editar.permiteComentarios,
          }
        : DATOS_INICIALES,
    ),
    // QA 77: inicio no en el pasado (al editar, uno que no cambió se acepta).
    validators: { onSubmit: datosSchema.superRefine((v, ctx) => validarInicioNoPasado(v, ctx, editar ? isoALocal(editar.fechaInicio) : null)) },
    onSubmit: () => setPaso(editar ? 3 : 2),
  })

  // Elección nueva: jornada arranca en el predeterminado de Listas valor si el
  // establecimiento la tiene, una vez por apertura.
  const { data: jornadaPredeterminada } = usePredeterminadoQuery("JORNADA")
  const jornadaAplicadaRef = useRef(false)
  useEffect(() => {
    if (!open) {
      jornadaAplicadaRef.current = false
      return
    }
    if (editar || !jornadaPredeterminada || jornadasEstablecimiento.length === 0 || jornadaAplicadaRef.current) return
    jornadaAplicadaRef.current = true
    const disponible = jornadasEstablecimiento.some((j) => j.id === jornadaPredeterminada.pk_lista_valor)
    if (disponible && !datos.state.values.jornadaId) datos.setFieldValue("jornadaId", jornadaPredeterminada.pk_lista_valor)
  }, [open, editar, jornadaPredeterminada, jornadasEstablecimiento, datos])

  // Lo escrito se autoguarda como borrador (comms-service); al editar una publicada, atado a ella.
  const valores = useStore(datos.store, (s) => s.values)
  const autoguardado = useAutoguardadoActividad({
    tipo: "ELECCION",
    habilitado: open,
    titulo: valores.nombre,
    datos: { ...valores, candidatos: candidatosGuardables(candidatos), votantes: [...votantes] },
    conContenido: hayContenido(valores.nombre, valores.descripcion, ...candidatos.map((c) => c.nombre), votantes),
    borradorInicial: borrador?.id,
    conversacionId: editar?.conversacionId,
  })
  const eliminarBorrador = useEliminarBorradorActividad()

  const reiniciar = () => {
    autoguardado.reiniciar()
    datos.reset(DATOS_INICIALES)
    setCandidatos([])
    setVotantes(new Set())
    setVotantesIntentado(false)
    setFaltanCandidatos(false)
    setPaso(1)
    crear.reset()
    onClose()
  }

  const intentarCerrar = async () => {
    if (crear.isPending) return
    // Cerrar no pierde nada: lo escrito queda en "Borradores y enviados".
    const id = await autoguardado.guardarYa()
    if (id) {
      notify(
        editar
          ? "Tus cambios sin guardar quedaron en Borradores y enviados."
          : "La elección quedó guardada en Borradores y enviados.",
      )
    }
    reiniciar()
  }

  const crearEleccion = async () => {
    if (candidatos.length < MIN_CANDIDATOS) {
      setFaltanCandidatos(true)
      return
    }
    const v = datos.state.values
    const cuerpo = {
      nombre: v.nombre.trim(),
      descripcion: v.descripcion.trim(),
      fechaInicio: aIso(v.fechaInicio),
      fechaCierre: aIso(v.fechaCierre),
      jornadaId: v.jornadaId,
      permiteComentarios: v.permiteComentarios,
      candidatos: candidatos.map(({ clave: _clave, ...c }) => c),
    }
    if (editar) {
      // Guardar desde el borrador de la edición lo elimina (?borrador).
      const borradorId = await autoguardado.guardarYa()
      editarEleccion.mutate({ ...cuerpo, borradorId }, {
        onSuccess: (e) => {
          notify(`Se guardaron los cambios de ${e.nombre}.`)
          reiniciar()
        },
      })
      return
    }
    const borradorId = await autoguardado.guardarYa()
    crearNueva.mutate(
      { ...cuerpo, votantes: [...votantes], borradorId },
      {
        onSuccess: (canal) => {
          notify(`Se creó la elección ${canal.nombre}.`)
          reiniciar()
          onCreada(canal.id)
        },
      },
    )
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && void intentarCerrar()}>
        {/* Título, pie y (en candidatos) "Agregar candidato" quedan fijos; solo scrollea el contenido
            largo de cada paso (Natalia: antes scrolleaba todo el modal). */}
        <DialogContent className="flex max-h-[90dvh] flex-col gap-4 overflow-hidden sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editar ? "Editar elección" : "Crear una elección"}</DialogTitle>
          </DialogHeader>
          <ErrorNoticeBanner
            error={crear.isError ? crear.error : autoguardado.estado === "error" ? true : null}
            fallback="No se pudo guardar el borrador."
          />

          {paso === 1 ? (
            <form
              id="eleccion-datos"
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                void datos.handleSubmit()
              }}
              className="-mx-1 min-h-0 space-y-4 overflow-y-auto px-1 pb-1"
            >
              <datos.AppField name="nombre">
                {(f) => (
                  <f.TextField
                    label="Nombre"
                    required
                    maxLength={80} showCounter
                    placeholder="Por ejemplo, Elección personero 2026"
                  />
                )}
              </datos.AppField>
              <datos.AppField name="descripcion">
                {(f) => <f.TextareaField label="Descripción" maxLength={500} />}
              </datos.AppField>
              <datos.Subscribe selector={(st) => [st.values.fechaInicio, st.values.fechaCierre] as const}>
                {([inicio, cierre]) => (
                  <datos.Field name="fechaInicio">
                    {(f) => {
                      const error = f.state.meta.errors[0] ?? datos.getFieldMeta("fechaCierre")?.errors[0]
                      const mensaje = typeof error === "string" ? error : error?.message
                      return (
                        <Field variant="outlined" data-invalid={!!mensaje || undefined}>
                          {/* Figma 3846:71356: "Fecha" sin asterisco (igual es obligatoria). */}
                          <FieldLabel>Fecha</FieldLabel>
                          <DateRangeField
                            value={{ startDate: inicio?.slice(0, 10) ?? "", endDate: cierre?.slice(0, 10) ?? "" }}
                            onChange={({ startDate, endDate }) => {
                              f.handleChange(aInicio(startDate))
                              datos.setFieldValue("fechaCierre", aCierre(endDate))
                            }}
                          />
                          {mensaje && <FieldError>{mensaje}</FieldError>}
                        </Field>
                      )
                    }}
                  </datos.Field>
                )}
              </datos.Subscribe>
              <datos.AppField name="jornadaId">
                {(f) => (
                  <f.SelectField
                    label="Jornada"
                    required
                    emptyValue={0}
                    placeholder="Seleccionar"
                    options={jornadas.map((j) => ({ value: j.id, label: j.nombre }))}
                  />
                )}
              </datos.AppField>
              <fieldset className="rounded-lg border px-3 pt-1 pb-3">
                <legend className="px-1 text-sm font-medium">Permitir</legend>
                {/*
                  Sin "Ver resultados en tiempo real" (Figma 3846:71356 lo tenía): los resultados se
                  conocen solo al cierre, para todos, y comms-service ya no manda conteos antes.
                */}
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  <datos.AppField name="permiteComentarios">
                    {(f) => <f.CheckboxField label="Comentarios" className="w-auto" />}
                  </datos.AppField>
                </div>
              </fieldset>
            </form>
          ) : paso === 2 ? (
            <div className="-mx-1 min-h-0 overflow-y-auto px-1 pb-1">
              <SelectorVotantes
                seleccion={votantes}
                onCambio={setVotantes}
                invalido={votantesIntentado && votantes.size === 0}
                permitirYo
              />
            </div>
          ) : (
            <PasoCandidatos
              candidatos={candidatos}
              onCambio={(c) => {
                setCandidatos(c)
                if (c.length >= MIN_CANDIDATOS) setFaltanCandidatos(false)
              }}
              faltanCandidatos={faltanCandidatos}
            />
          )}

          {/* Sin nada guardado aún no ocupa espacio: el pie queda como en Figma 3846:71356. */}
          {(autoguardado.estado !== "inactivo" || !!autoguardado.borradorId) && (
            <BarraBorrador
              estado={autoguardado.estado}
              hayBorrador={!!autoguardado.borradorId}
              onDescartar={() => setDescartar(true)}
              deshabilitado={crear.isPending}
              edicion={!!editar}
            />
          )}

          <DialogFooter className="sm:justify-between">
            {paso === 1 ? (
              <Button type="submit" form="eleccion-datos" className="sm:ml-auto">
                Siguiente
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            ) : paso === 2 ? (
              <>
                <Button type="button" variant="outline" onClick={() => setPaso(1)}>
                  <ArrowLeftIcon data-icon="inline-start" />
                  Atrás
                </Button>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" color="neutral" onClick={() => void intentarCerrar()}>
                    <XIcon data-icon="inline-start" />
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      setVotantesIntentado(true)
                      if (votantes.size > 0) setPaso(3)
                    }}
                  >
                    Siguiente
                    <ArrowRightIcon data-icon="inline-end" />
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={() => setPaso(editar ? 1 : 2)} disabled={crear.isPending}>
                  <ArrowLeftIcon data-icon="inline-start" />
                  Atrás
                </Button>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline" color="neutral"
                    onClick={() => void intentarCerrar()}
                    disabled={crear.isPending}
                  >
                    <XIcon data-icon="inline-start" />
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    onClick={() => void crearEleccion()}
                    disabled={crear.isPending}
                    aria-busy={crear.isPending}
                  >
                    {editar ? "Guardar" : "Crear"}
                    <ArrowRightIcon data-icon="inline-end" />
                  </Button>
                </div>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDiscardDialog
        open={descartar}
        onOpenChange={setDescartar}
        onConfirm={() => {
          setDescartar(false)
          if (autoguardado.borradorId) {
            // Promesa y no callbacks de `mutate`: al descartar, el diálogo puede desmontarse (sale de
            // "Borradores y enviados" o cambia su `key`) y React Query no llama los callbacks por llamada.
            eliminarBorrador
              .mutateAsync(autoguardado.borradorId)
              .then(() => notify("Borrador descartado."))
              .catch((error: unknown) => notify(getErrorMessage(error), { variant: "error" }))
          }
          reiniciar()
        }}
      />
    </>
  )
}

const candidatoSchema = z.object({
  nombre: z.string().trim().min(1, required("El nombre")).max(80, maxLength(80, "El nombre")).superRefine(caracteresPermitidos("El nombre")),
  numero: z.string().trim().min(1, required("El número")),
  lema: z.string().max(80, maxLength(80, "El lema")).superRefine(caracteresPermitidos("El lema", { puntuacion: true })),
})

let siguienteClave = 1

function PasoCandidatos({
  candidatos,
  onCambio,
  faltanCandidatos,
}: {
  candidatos: CandidatoLocal[]
  onCambio: (c: CandidatoLocal[]) => void
  faltanCandidatos: boolean
}) {
  const [foto, setFoto] = useState<File | null>(null)

  const form = useAppForm({
    defaultValues: { nombre: "", numero: "", lema: "" },
    validators: { onSubmit: candidatoSchema },
    onSubmit: async ({ value }) => {
      // La foto pasa a data URL reducida al agregarla: así viaja en el borrador y en la elección.
      let fotoUrl: string | null = null
      if (foto) fotoUrl = await fotoComoDataUrl(foto).catch(() => null)
      onCambio([
        ...candidatos,
        {
          clave: siguienteClave++,
          nombre: value.nombre.trim(),
          numero: value.numero.trim(),
          lema: value.lema.trim(),
          foto: fotoUrl ? null : foto,
          fotoUrl,
        },
      ])
      form.reset()
      setFoto(null)
    },
  })

  return (
    <div className="flex min-h-0 flex-col gap-4">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void form.handleSubmit()
        }}
        className="shrink-0 space-y-3 border-b pb-4"
      >
        <h3 className="text-sm font-semibold">Agregar candidato</h3>
        <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
          <ImageUploadField
            value={foto}
            onValueChange={setFoto}
            description="la foto del candidato"
            deleteLabel="Quitar foto"
            className="min-h-40 sm:h-full"
          />
          <div className="space-y-3">
            <form.AppField name="nombre">
              {(f) => <f.TextField label="Nombre" maxLength={80} showCounter transform={toNombreInput} />}
            </form.AppField>
            <form.AppField
              name="numero"
              validators={{
                onSubmit: ({ value }) =>
                  candidatos.some((c) => c.numero === value.trim())
                    ? "Ya hay un candidato con ese número."
                    : undefined,
              }}
            >
              {(f) => <f.NumberField label="Número" maxDigits={3} />}
            </form.AppField>
            <form.AppField name="lema">
              {(f) => <f.TextField label="Lema" maxLength={80} showCounter />}
            </form.AppField>
          </div>
        </div>
        <div className="flex justify-end">
          <Button type="submit">
            <PlusCircleIcon data-icon="inline-start" />
            Agregar
          </Button>
        </div>
      </form>

      {/* Solo la lista (con "Voto en blanco") scrollea; el formulario de arriba queda fijo. */}
      <ul className="-mx-1 min-h-0 space-y-2 overflow-y-auto px-1 pb-1" aria-label="Candidatos agregados">
        {candidatos.map((c) => (
          <li key={c.clave}>
            <TarjetaCandidato
              candidato={c}
              onQuitar={() => onCambio(candidatos.filter((x) => x.clave !== c.clave))}
            />
          </li>
        ))}
        <li className="rounded-lg border px-4 py-3 text-sm font-semibold">Voto en blanco</li>
      </ul>
      {faltanCandidatos && candidatos.length < MIN_CANDIDATOS && (
        <p role="alert" className="text-sm text-red">
          Agrega al menos {MIN_CANDIDATOS} candidatos para crear la elección.
        </p>
      )}
    </div>
  )
}

function TarjetaCandidato({
  candidato: c,
  onQuitar,
}: {
  candidato: CandidatoLocal
  onQuitar: () => void
}) {
  const url = useUrlArchivo(c.foto) ?? c.fotoUrl ?? null
  return (
    <div className="relative flex items-center gap-3 rounded-lg border px-4 py-3">
      <span className="w-8 shrink-0 text-lg font-bold text-muted-foreground tabular-nums">
        {c.numero}
      </span>
      <FotoCandidato url={url} nombre={c.nombre} />
      <div className="min-w-0 flex-1 pr-6">
        <p className="truncate font-semibold">{c.nombre}</p>
        {c.lema && <p className="truncate text-sm text-muted-foreground">{c.lema}</p>}
      </div>
      <button
        type="button"
        aria-label={`Quitar a ${c.nombre}`}
        onClick={onQuitar}
        className="absolute top-2 right-2 grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
      >
        <XIcon className="size-4" />
      </button>
    </div>
  )
}

export function FotoCandidato({
  url,
  nombre,
  className,
}: {
  url: string | null
  nombre: string
  className?: string
}) {
  return url ? (
    <img src={url} alt="" className={cn("size-12 shrink-0 rounded-md object-cover", className)} />
  ) : (
    <span
      aria-hidden
      className={cn(
        "grid size-12 shrink-0 place-items-center rounded-md bg-navy-22 text-sm font-semibold text-navy",
        className,
      )}
    >
      {iniciales(nombre)}
    </span>
  )
}

// URL temporal para previsualizar un archivo local; se libera al cambiar.
function useUrlArchivo(archivo: File | null) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!archivo) return
    const u = URL.createObjectURL(archivo)
    setUrl(u)
    return () => {
      URL.revokeObjectURL(u)
      setUrl(null)
    }
  }, [archivo])
  return url
}
