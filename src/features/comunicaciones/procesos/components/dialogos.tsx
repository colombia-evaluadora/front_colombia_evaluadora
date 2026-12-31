import { DialogoDecisionIniciada } from "@/features/comunicaciones/procesos/components/dialogo-decision-iniciada"
import { useEffect, useRef, useState } from "react"
import type { ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import { useQueryClient } from "@tanstack/react-query"
import { z } from "zod"

import { CampoArchivo } from "@/components/campo-archivo"
import { MarcoOpciones } from "@/components/marco-opciones"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { toDigitsOnly } from "@/lib/text-input"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ControlPointIcon, FloppyDiskIcon, InfoIcon, LockIcon, PaperclipIcon, PencilIcon, RemoveCircleOutlineIcon, TrashIcon, XIcon } from "@/components/ui/icons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { SelectorChips } from "@/features/comunicaciones/chat/components/selector-chips"
import { Badge } from "@/components/ui/badge"
import { ChipsSeleccion } from "@/components/chips-seleccion"
import { sortBySortKey, TableSortableHeader } from "@/components/table-sort-header"
import type { TableSort } from "@/components/table-sort-header"
import {
  ACTIONS_CELL_CLASS,
  actionsOverlayClass,
  actionsSpacerCell,
  actionsSpacerHeadCell,
} from "@/components/table-row-actions"
import { paths } from "@/config/paths"
import { FormDisabledProvider, isFieldInvalid, useAppForm } from "@/lib/forms"
import { fileTooLarge, maxLength, required } from "@/lib/forms/messages"
import { DialogoNuevaVersion } from "@/features/comunicaciones/procesos/components/dialogo-nueva-version"
import {
  compararEleccion,
  compararProceso,
  cuerpoDesdeEleccion,
  eleccionesEnDecision,
} from "@/features/comunicaciones/procesos/lib/comparar-version"
import type { CambioVersion, CuerpoEleccion } from "@/features/comunicaciones/procesos/lib/comparar-version"
import { DialogoPublicar } from "@/features/comunicaciones/procesos/components/dialogo-publicar"
import { DialogoEliminarEleccion } from "@/features/comunicaciones/procesos/components/dialogo-eliminar-proceso"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SelectOpciones } from "@/components/select-opciones"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import {
  ETAPAS_CRONOGRAMA,
  ETAPA_CRONOGRAMA_LABEL,
  FUNCION_LABEL,
  METODO_LABEL,
  fechaCorta,
  fetchProceso,
  procesosKeys,
  useGuardarProceso,
  useNuevaVersionEleccion,
  POBLACION_LABEL,
  aIso,
  aLocal,
  useAccionProceso,
  useCursosQuery,
  useEstablecimientosProcesoQuery,
  useJornadasQuery,
  usePersonasQuery,
} from "@/features/comunicaciones/procesos/api/procesos"
import type { ArchivoProceso, CriterioValoracion, EleccionProceso, EtapaCronograma, Funcion, Proceso } from "@/features/comunicaciones/procesos/api/procesos"

/** Marco común: error en banner local mientras está abierto; el éxito lo muestra la página. */
function Marco({ titulo, abierto, onCerrar, error, pie, children, ancho = "sm:max-w-2xl" }: {
  ancho?: string
  titulo: string
  abierto: boolean
  onCerrar: () => void
  error: string | null
  pie: ReactNode
  children: ReactNode
}) {
  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent showCloseButton={false} className={`max-h-[90vh] overflow-y-auto ${ancho}`}>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
        </DialogHeader>
        {error && <NoticeBanner onClose={() => {}} variant="error" notice={{ id: 0, message: error }} />}
        <div className="flex flex-col gap-4">{children}</div>
        <DialogFooter>{pie}</DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Acción que pide un texto obligatorio (motivo, respuesta...) o solo confirmar. */
export function DialogoTexto({ titulo, etiqueta, descripcion, accion, metodo, onCerrar, onHecho, campo = "MOTIVO", extra, destructivo = false }: {
  titulo: string
  etiqueta?: string
  descripcion?: string
  accion: string
  metodo?: "patch"
  onCerrar: () => void
  onHecho: (mensaje: string) => void
  campo?: string
  extra?: Record<string, unknown>
  destructivo?: boolean
}) {
  const [texto, setTexto] = useState("")
  const m = useAccionProceso()
  const [error, setError] = useState<string | null>(null)
  return (
    <Marco titulo={titulo} abierto onCerrar={onCerrar} error={error} pie={
      <>
        <Button variant="outline" color="neutral" onClick={onCerrar}>Cancelar</Button>
        <Button
          color={destructivo ? "destructive" : "primary"}
          disabled={m.isPending || (Boolean(etiqueta) && !texto.trim())}
          onClick={() => m.mutate({ ruta: accion, metodo, cuerpo: { ...extra, ...(etiqueta ? { [campo]: texto.trim() } : {}) } }, {
            onSuccess: () => onHecho(`${titulo}: listo.`),
            onError: (e) => setError(getErrorMessage(e)),
          })}
        >
          Confirmar
        </Button>
      </>
    }>
      {descripcion && <p className="text-sm text-muted-foreground">{descripcion}</p>}
      {etiqueta && (
        <Field variant="outlined">
          <FieldLabel>{etiqueta}</FieldLabel>
          <Textarea placeholder="Agregar" className={TEXTAREA_OUTLINED} value={texto} maxLength={1000} onChange={(e) => setTexto(e.target.value)} />
        </Field>
      )}
    </Marco>
  )
}

const FUNCIONES = Object.keys(FUNCION_LABEL) as Funcion[]

/** Guía 9.2: reglamento y soportes, hasta 10 MB cada archivo; hasta 5 soportes. */
const MAX_ARCHIVO_MB = 10
const MAX_SOPORTES = 5
const FECHAS_VACIAS = Object.fromEntries(ETAPAS_CRONOGRAMA.map((e) => [e, ""])) as Record<EtapaCronograma, string>

/**
 * Fechas de las etapas: opcionales (solo las que use el proceso), pero las que estén no retroceden.
 * El servidor valida lo mismo (`fn_proceso_validar_convocatoria_documentos`).
 */
const fechasSchema = z.record(z.enum(ETAPAS_CRONOGRAMA), z.string()).superRefine((fechas, ctx) => {
  let previa: { etapa: EtapaCronograma; fecha: string } | null = null
  for (const etapa of ETAPAS_CRONOGRAMA) {
    const fecha = fechas[etapa]
    if (!fecha) continue
    if (previa && fecha < previa.fecha) {
      ctx.addIssue({
        code: "custom",
        path: [etapa],
        message: `No puede ser anterior a ${ETAPA_CRONOGRAMA_LABEL[previa.etapa].toLowerCase()}.`,
      })
    }
    previa = { etapa, fecha }
  }
})

function procesoSchema({ conReglamento, nuevo }: { conReglamento: boolean; nuevo: boolean }) {
  return z.object({
    nombre: z.string().trim().min(1, required("El nombre")).max(150, maxLength(150, "El nombre")),
    objeto: z.string().trim().min(1, required("El objeto")).max(500, maxLength(500, "El objeto")),
    establecimiento: z.string(),
    // Al crear se elige (0 = sin elegir); al modificar no cambia y se muestra en solo lectura.
    establecimientoId: nuevo ? z.number().int().positive(required("El establecimiento")) : z.number(),
    reglamento: z
      .instanceof(File)
      .nullable()
      .refine((f) => f !== null || conReglamento, required("El reglamento"))
      .superRefine((f, ctx) => {
        if (f && f.size > MAX_ARCHIVO_MB * 1024 * 1024) ctx.addIssue({ code: "custom", message: fileTooLarge(MAX_ARCHIVO_MB, f.size) })
      }),
    fechas: fechasSchema,
  })
}

type ValoresProceso = z.infer<ReturnType<typeof procesoSchema>>

/**
 * M.4.PRO.1 (Guía 9.2). Establecimiento (al crear, entre los que administra), reglamento (archivo,
 * obligatorio), soportes (hasta 5), cronograma por etapa y las elecciones del proceso. Publicado, la
 * convocatoria queda en solo lectura hasta «Crear nueva versión de la convocatoria»; al guardar se abre
 * `DialogoNuevaVersion` (M.4.PRO.3: comparación, motivo y reglamento actualizado) y el servidor guarda la
 * versión anterior.
 *
 * Las elecciones cuelgan de un proceso ya guardado: en uno nuevo se agregan después de guardar el borrador
 * (el diálogo lo indica). «Publicar convocatoria» guarda primero y luego abre la verificación de
 * `DialogoPublicar`, que dice qué falta (p. ej. sin elecciones) antes de publicar.
 */
export function DialogoProceso({ proceso, onCerrar, onHecho }: { proceso?: Proceso; onCerrar: () => void; onHecho: (m: string) => void }) {
  const guardar = useGuardarProceso()
  const [error, setError] = useState<string | null>(null)
  const [publicarId, setPublicarId] = useState<number | null>(null)
  // Ref y no estado: `enviar` lo fija y llama a handleSubmit en el mismo tick.
  const publicarAlGuardar = useRef(false)
  const personas = usePersonasQuery("FUNCIONARIOS")
  const [funciones, setFunciones] = useState<{ USUARIO: number; FUNCION: Funcion }[]>(
    proceso?.funciones.map((f) => ({ USUARIO: f.usuario, FUNCION: f.funcion })) ?? [],
  )
  const [soportesConservados, setSoportesConservados] = useState<ArchivoProceso[]>(proceso?.soportes ?? [])
  const [soportesNuevos, setSoportesNuevos] = useState<File[]>([])
  const [errorSoportes, setErrorSoportes] = useState<string | null>(null)
  const [eleccion, setEleccion] = useState<EleccionProceso | "nueva" | null>(null)
  const [borrarEleccion, setBorrarEleccion] = useState<EleccionProceso | null>(null)
  const [valorar, setValorar] = useState<EleccionProceso | null>(null)

  const publicado = Boolean(proceso?.publicadoEn)
  const [nuevaVersion, setNuevaVersion] = useState(false)
  const bloqueado = publicado && !nuevaVersion
  const establecimientos = useEstablecimientosProcesoQuery(!proceso)
  const opcionesEstablecimiento = (establecimientos.data ?? []).map((e) => ({ value: e.id, label: e.nombre }))
  const reglamentoActual = proceso?.reglamentoArchivo ?? null
  const totalSoportes = soportesConservados.length + soportesNuevos.length
  const fechasIniciales = { ...FECHAS_VACIAS }
  for (const etapa of ETAPAS_CRONOGRAMA) fechasIniciales[etapa] = proceso?.cronograma?.[etapa] ?? ""

  const schema = procesoSchema({ conReglamento: reglamentoActual !== null, nuevo: !proceso })
  // M.4.PRO.3: con la convocatoria publicada, lo validado espera en el diálogo de nueva versión.
  const [version, setVersion] = useState<{ valores: ValoresProceso; cambios: CambioVersion[] } | null>(null)
  const form = useAppForm({
    defaultValues: {
      nombre: proceso?.nombre ?? "",
      objeto: proceso?.objeto ?? "",
      establecimiento: proceso?.establecimientoNombre ?? "",
      establecimientoId: 0,
      reglamento: null as File | null,
      fechas: fechasIniciales,
    },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => {
      setError(null)
      if (proceso && publicado) {
        const cambios = compararProceso(proceso, {
          nombre: value.nombre,
          objeto: value.objeto,
          fechas: value.fechas,
          funciones,
          soportes: [...soportesConservados.map((s) => s.nombre ?? `Archivo ${s.id}`), ...soportesNuevos.map((a) => a.name)],
          nombres: new Map((personas.data ?? []).map((p) => [p.id, p.nombre])),
        })
        if (cambios.length === 0) {
          setError("No hay cambios para publicar en una nueva versión.")
          return
        }
        setVersion({ valores: value, cambios })
        return
      }
      enviarProceso(value, null)
    },
  })

  const enviarProceso = (value: ValoresProceso, nueva: { motivo: string; reglamento: File } | null) => {
    setError(null)
    setErrorVersion(null)
    guardar.mutate(
        {
          id: proceso?.id,
          nombre: value.nombre,
          objeto: value.objeto,
          motivo: nueva?.motivo ?? "",
          establecimiento: proceso ? null : value.establecimientoId,
          funciones,
          reglamento: nueva?.reglamento ?? value.reglamento,
          soportesNuevos,
          soportesConservados: soportesConservados.map((s) => s.id),
          fechas: value.fechas,
        },
        {
          onSuccess: (guardado) => {
            if (publicarAlGuardar.current && guardado) setPublicarId(guardado.id)
            else onHecho(proceso ? "Proceso actualizado." : "Proceso creado.")
          },
          onError: (e) => (nueva ? setErrorVersion(getErrorMessage(e)) : setError(getErrorMessage(e))),
        },
      )
  }
  const [errorVersion, setErrorVersion] = useState<string | null>(null)

  // Con un solo establecimiento administrable se preselecciona (las opciones llegan después de montar).
  const unicoEstablecimiento = !proceso && opcionesEstablecimiento.length === 1 ? opcionesEstablecimiento[0].value : null
  useEffect(() => {
    if (unicoEstablecimiento && !form.getFieldValue("establecimientoId")) form.setFieldValue("establecimientoId", unicoEstablecimiento)
  }, [unicoEstablecimiento, form])

  const enviar = (publicar: boolean) => {
    publicarAlGuardar.current = publicar
    form.handleSubmit()
  }

  const agregarSoporte = (archivo: File | null) => {
    if (!archivo) return
    if (archivo.size > MAX_ARCHIVO_MB * 1024 * 1024) {
      setErrorSoportes(fileTooLarge(MAX_ARCHIVO_MB, archivo.size))
      return
    }
    setErrorSoportes(null)
    setSoportesNuevos((prev) => [...prev, archivo])
  }

  // Guardado: se cambia este diálogo por la verificación de publicar del proceso recién guardado.
  if (publicarId !== null) {
    return (
      <DialogoPublicar
        id={publicarId}
        onCerrar={() => onHecho(proceso ? "Proceso actualizado." : "Proceso creado.")}
        onHecho={() => onHecho("Convocatoria publicada.")}
      />
    )
  }

  const titulo = proceso ? "Modificar proceso" : "Nuevo proceso"
  return (
    <>
      <Dialog open onOpenChange={(o) => !o && !guardar.isPending && onCerrar()}>
        <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{titulo}</DialogTitle>
          </DialogHeader>
          {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
          <form
            id={FORM_PROCESO}
            className="grid gap-x-4 gap-y-5 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault()
              enviar(false)
            }}
          >
            <FormDisabledProvider disabled={bloqueado}>
            <form.AppField name="nombre">{(f) => <f.TextField label="Nombre" required maxLength={150} />}</form.AppField>
            {proceso ? (
              <form.AppField name="establecimiento">
                {(f) => <f.TextField label="Establecimiento" required readOnly disabled />}
              </form.AppField>
            ) : (
              <form.AppField name="establecimientoId">
                {(f) => (
                  <f.SelectField
                    label="Establecimiento"
                    required
                    options={opcionesEstablecimiento}
                    emptyValue={0}
                    disabled={establecimientos.isPending}
                    description={establecimientos.isSuccess && opcionesEstablecimiento.length === 0 ? "No administra ningún establecimiento educativo." : undefined}
                  />
                )}
              </form.AppField>
            )}
            <div className="sm:col-span-2">
              <form.AppField name="objeto">{(f) => <f.TextareaField label="Objeto" required maxLength={500} />}</form.AppField>
            </div>
            <form.AppField name="reglamento">
              {(f) => (
                <CampoArchivo
                  id="proceso-reglamento"
                  label="Reglamento"
                  required
                  accept=".pdf,.doc,.docx"
                  maxMb={MAX_ARCHIVO_MB}
                  archivo={f.state.value}
                  disabled={publicado}
                  onChange={(archivo) => f.handleChange(archivo)}
                  error={isFieldInvalid(f, form.state.submissionAttempts) ? f.state.meta.errors.map((e) => (typeof e === "string" ? e : e?.message)).join(" ") : undefined}
                  descripcion={descripcionReglamento(proceso)}
                />
              )}
            </form.AppField>
            <div className="flex flex-col gap-2">
              <CampoArchivo
                id="proceso-soportes"
                label="Soportes de la convocatoria"
                archivo={null}
                onChange={agregarSoporte}
                maxMb={MAX_ARCHIVO_MB}
                disabled={bloqueado || totalSoportes >= MAX_SOPORTES}
                error={errorSoportes ?? undefined}
                descripcion={`Hasta ${MAX_SOPORTES} archivos de ${MAX_ARCHIVO_MB} MB cada uno (${totalSoportes} de ${MAX_SOPORTES}).`}
              />
              {totalSoportes > 0 && (
                <ul className="flex flex-col gap-1 text-sm">
                  {soportesConservados.map((s) => (
                    <ArchivoItem
                      key={`g-${s.id}`}
                      nombre={s.nombre ?? `Archivo ${s.id}`}
                      disabled={bloqueado}
                      onQuitar={() => setSoportesConservados((prev) => prev.filter((x) => x.id !== s.id))}
                    />
                  ))}
                  {soportesNuevos.map((archivo, i) => (
                    <ArchivoItem
                      key={`n-${i}-${archivo.name}`}
                      nombre={archivo.name}
                      disabled={bloqueado}
                      onQuitar={() => setSoportesNuevos((prev) => prev.filter((_, j) => j !== i))}
                    />
                  ))}
                </ul>
              )}
            </div>
            <fieldset className="flex flex-col gap-3 sm:col-span-2">
              <legend className="mb-1 text-sm font-medium">Cronograma</legend>
              {publicado && !nuevaVersion && (
                <Button type="button" variant="link" color="primary" className="h-auto self-start p-0" onClick={() => setNuevaVersion(true)}>
                  Crear nueva versión de la convocatoria
                </Button>
              )}
              <p className="text-xs text-muted-foreground">Indique solo las fechas de las etapas que use el proceso.</p>
              <div className="grid gap-x-4 gap-y-5 sm:grid-cols-4">
                {ETAPAS_CRONOGRAMA.map((etapa) => (
                  <form.AppField key={etapa} name={`fechas.${etapa}`}>
                    {(f) => <f.DateField id={`proceso-fecha-${etapa}`} label={ETAPA_CRONOGRAMA_LABEL[etapa]} mode="date" />}
                  </form.AppField>
                ))}
              </div>
            </fieldset>
            </FormDisabledProvider>
          </form>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">Funciones del proceso</p>
            <p className="text-xs text-muted-foreground">No son roles ni dan vistas globales. Se asignan a funcionarios; quien sea candidato o reclamante necesita un sustituto.</p>
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
              {FUNCIONES.map((funcion) => {
                const asignados = funciones.filter((f) => f.FUNCION === funcion).map((f) => f.USUARIO)
                return (
                  <Field variant="outlined" key={funcion}>
                    <FieldLabel>{FUNCION_LABEL[funcion]}</FieldLabel>
                    <SelectOpciones
                      multiple
                      disabled={bloqueado}
                      value={asignados.map(String)}
                      onValueChange={(valores) => {
                        const ids = valores.map(Number)
                        setFunciones((prev) => [...prev.filter((f) => f.FUNCION !== funcion), ...ids.map((USUARIO) => ({ USUARIO, FUNCION: funcion }))])
                      }}
                      opciones={(personas.data ?? []).map((p) => ({ value: String(p.id), label: p.nombre }))}
                    />
                  </Field>
                )
              })}
            </div>
          </div>
          <EleccionesDelProceso
            proceso={proceso}
            onAgregar={() => setEleccion("nueva")}
            onModificar={setEleccion}
            onEliminar={setBorrarEleccion}
            onValorar={setValorar}
            onIrAlDetalle={onCerrar}
          />
          <DialogFooter className="items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">Los campos marcados con <span className="text-red">*</span> son obligatorios</p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" color="neutral" disabled={guardar.isPending} onClick={onCerrar}>
                <XIcon data-icon="inline-start" />
                Cancelar
              </Button>
              {publicado ? (
                <Button type="submit" form={FORM_PROCESO} disabled={guardar.isPending || bloqueado}>Guardar cambios</Button>
              ) : (
                <>
                  <Button variant="outline" color="primary" disabled={guardar.isPending} onClick={() => enviar(false)}>
                    Guardar como borrador
                  </Button>
                  <Button disabled={guardar.isPending} onClick={() => enviar(true)}>Publicar convocatoria</Button>
                </>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {proceso && version && (
        <DialogoNuevaVersion
          proceso={proceso}
          cambios={version.cambios}
          enDecision={eleccionesEnDecision(proceso.elecciones).map((e) => e.nombre)}
          pendiente={guardar.isPending}
          error={errorVersion}
          onCerrarError={() => setErrorVersion(null)}
          onCancelar={() => {
            setErrorVersion(null)
            setVersion(null)
          }}
          onPublicar={(nueva) => enviarProceso(version.valores, nueva)}
        />
      )}
      {proceso && eleccion && eleccion !== "nueva" && eleccionesEnDecision([eleccion]).length > 0 && (
        <DialogoDecisionIniciada nombre={eleccion.nombre} onCerrar={() => setEleccion(null)} />
      )}
      {proceso && eleccion && (eleccion === "nueva" || eleccionesEnDecision([eleccion]).length === 0) && (
        <DialogoEleccion
          proceso={proceso}
          eleccion={eleccion === "nueva" ? undefined : eleccion}
          onCerrar={() => setEleccion(null)}
          onHecho={() => setEleccion(null)}
        />
      )}
      {proceso && valorar && (
        <DialogoValoracion
          proceso={proceso}
          // El proceso se recarga al guardar: se lee la elección vigente por id.
          eleccion={proceso.elecciones.find((e) => e.id === valorar.id) ?? valorar}
          onCerrar={() => setValorar(null)}
          onHecho={() => setValorar(null)}
        />
      )}
      {proceso && borrarEleccion && (
        <DialogoEliminarEleccion
          eleccion={borrarEleccion}
          proceso={proceso.nombre}
          onCerrar={() => setBorrarEleccion(null)}
          onHecho={() => setBorrarEleccion(null)}
        />
      )}
    </>
  )
}

const FORM_PROCESO = "form-proceso"

/** Versión del reglamento (la fija el sistema: 1 al publicar y +1 por cada cambio posterior). */
function descripcionReglamento(proceso?: Proceso) {
  const version = `Versión ${proceso?.version ?? 1}`
  const estado = proceso?.publicadoEn ? `, publicada el ${fechaCorta(proceso.publicadoEn)}` : " (se fija al publicar)"
  const actual = proceso?.reglamentoArchivo ? ` · Actual: ${proceso.reglamentoArchivo.nombre ?? "reglamento"}` : ""
  return `${version}${estado}${actual}.`
}

function ArchivoItem({ nombre, onQuitar, disabled }: { nombre: string; onQuitar: () => void; disabled?: boolean }) {
  return (
    <li className="flex items-center gap-2">
      <PaperclipIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 flex-1 truncate" title={nombre}>{nombre}</span>
      <Button type="button" variant="ghost" color="neutral" size="icon-sm" aria-label={`Quitar ${nombre}`} disabled={disabled} onClick={onQuitar}>
        <XIcon />
      </Button>
    </li>
  )
}

type ClaveOrden = "nombre" | "metodo" | "cupos"

/**
 * Elecciones o selecciones del proceso (M.4.PRO.1): tabla con Nombre, Método y Titulares y suplentes
 * ordenables (estado local) y acciones de fila al hover. El método enlaza su paso propio: la valoración
 * por comité abre la configuración de criterios y pesos; la selección motivada lleva al detalle del
 * proceso, donde el selector la registra. En un proceso nuevo se agregan tras guardar el borrador.
 */
function EleccionesDelProceso({ proceso, onAgregar, onModificar, onEliminar, onValorar, onIrAlDetalle }: {
  proceso?: Proceso
  onAgregar: () => void
  onModificar: (e: EleccionProceso) => void
  onEliminar: (e: EleccionProceso) => void
  onValorar: (e: EleccionProceso) => void
  onIrAlDetalle: () => void
}) {
  const [orden, setOrden] = useState<TableSort<ClaveOrden>>(null)
  const filas = sortBySortKey(
    (proceso?.elecciones ?? []).map((e) => ({
      e,
      nombre: e.nombre,
      metodo: METODO_LABEL[e.metodo] ?? e.metodo,
      // Titulares primero y, a igual número, suplentes.
      cupos: e.titulares * 1000 + e.suplentes,
    })),
    orden,
  )
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Elecciones o selecciones</p>
        <Button size="sm" variant="outline" color="primary" disabled={!proceso} onClick={onAgregar}>
          <ControlPointIcon data-icon="inline-start" />
          Agregar
        </Button>
      </div>
      {!proceso ? (
        <p className="text-xs text-muted-foreground">Las elecciones o selecciones se agregan después de guardar el borrador.</p>
      ) : filas.length === 0 ? (
        <p className="text-xs text-muted-foreground">Aún no hay elecciones ni selecciones.</p>
      ) : (
        <div>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent has-aria-expanded:bg-transparent">
                <TableHead><TableSortableHeader title="Nombre" sortKey="nombre" sort={orden} onSortChange={setOrden} /></TableHead>
                <TableHead><TableSortableHeader title="Método" sortKey="metodo" sort={orden} onSortChange={setOrden} /></TableHead>
                <TableHead><TableSortableHeader title="Titulares y suplentes" sortKey="cupos" sort={orden} onSortChange={setOrden} /></TableHead>
                {actionsSpacerHeadCell}
                <TableHead className="w-px"><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.map(({ e, metodo }) => (
                <TableRow key={e.id} className="group/row">
                  <TableCell className="font-medium">{e.nombre}</TableCell>
                  <TableCell>
                    {metodo}
                    {e.metodo === "VALORACION_COMITE" && (
                      <>
                        {" · "}
                        <Button type="button" variant="link" color="primary" className="h-auto p-0" onClick={() => onValorar(e)}>
                          Configurar valoración
                        </Button>
                      </>
                    )}
                    {e.metodo === "SELECCION_MOTIVADA" && (
                      <>
                        {" · "}
                        <Link
                          to={paths.app.comunicacionesProcesoDetalle.getHref(proceso.id)}
                          className="text-primary underline-offset-4 hover:underline"
                          onClick={onIrAlDetalle}
                        >
                          Registrar selección
                        </Link>
                      </>
                    )}
                  </TableCell>
                  <TableCell>
                    {e.titulares} {e.titulares === 1 ? "titular" : "titulares"}, {e.suplentes} {e.suplentes === 1 ? "suplente" : "suplentes"}
                  </TableCell>
                  {actionsSpacerCell}
                  <TableCell className={ACTIONS_CELL_CLASS}>
                    <div className={cn(actionsOverlayClass(), "pointer-coarse:opacity-100")}>
                      <AccionFila label="Modificar" disabled={e.condicion === "ANULADA" || e.etapa === "CERRADA"} onClick={() => onModificar(e)}>
                        <PencilIcon />
                      </AccionFila>
                      <AccionFila label="Eliminar" destructivo disabled={e.etapa !== "PREPARACION"} onClick={() => onEliminar(e)}>
                        <TrashIcon />
                      </AccionFila>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

function AccionFila({ label, disabled, destructivo, onClick, children }: {
  label: string
  disabled?: boolean
  destructivo?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={<span className="inline-flex" />}>
        <Button
          type="button"
          variant="ghost"
          color={destructivo ? "destructive" : "neutral"}
          size="icon-sm"
          aria-label={label}
          disabled={disabled}
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

const MAX_CRITERIOS = 20

interface CriterioForm {
  nombre: string
  descriptor: string
  maximo: string
  peso: string
}

/** Suma de pesos redondeada a centésimas (evita 99.99999 por coma flotante). */
function totalPesos(criterios: { peso: string | number }[]) {
  const suma = criterios.reduce((t, c) => t + (Number(c.peso) || 0), 0)
  return Math.round(suma * 100) / 100
}

const criterioIncompleto = (c: CriterioForm) =>
  !c.nombre.trim() || !c.descriptor.trim() || !(Number(c.maximo) >= 1) || c.peso.trim() === "" || !(Number(c.peso) >= 0) || Number(c.peso) > 100

/** dd/MM/yyyy en hora de Colombia. */
const diaCorto = (iso: string) =>
  new Date(iso).toLocaleDateString("es-CO", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Bogota" })

/**
 * Valoración por comité (Informe 9.2 y 9.7, M.4.COM.1): criterios con descriptor, puntaje máximo y peso en %,
 * y los evaluadores autorizados (personas con la función «Evaluador o selector»). Los pesos deben sumar 100 %
 * para guardar. Iniciada la valoración (primer puntaje guardado) todo queda en solo lectura (Regla 49); el
 * servidor también lo rechaza. Con la convocatoria publicada el cambio crea versión y pide motivo.
 */
function DialogoValoracion({ proceso, eleccion, onCerrar, onHecho }: { proceso: Proceso; eleccion: EleccionProceso; onCerrar: () => void; onHecho: () => void }) {
  const m = useAccionProceso()
  const [error, setError] = useState<string | null>(null)
  const [intento, setIntento] = useState(false)
  const [criterios, setCriterios] = useState<CriterioForm[]>(
    (eleccion.criteriosValoracion ?? []).map((c: CriterioValoracion) => ({
      nombre: c.nombre,
      descriptor: c.descriptor ?? "",
      maximo: c.puntajeMaximo != null ? String(c.puntajeMaximo) : "",
      peso: String(c.peso),
    })),
  )
  const [evaluadores, setEvaluadores] = useState<number[]>((eleccion.evaluadores ?? []).map((e) => e.id))
  const [version, setVersion] = useState<{ cuerpo: CuerpoEleccion; cambios: CambioVersion[] } | null>(null)
  const publicada = eleccion.etapa !== "PREPARACION"
  const congelada = eleccion.valoracionCongeladaEn ?? null
  const total = totalPesos(criterios)
  const cambiar = (i: number, campo: keyof CriterioForm, valor: string) =>
    setCriterios((prev) => prev.map((c, j) => (j === i ? { ...c, [campo]: valor } : c)))
  const incompletos = criterios.some(criterioIncompleto)
  const sumaInvalida = criterios.length > 0 && total !== 100
  const sinEvaluadores = evaluadores.length === 0
  // Opciones: personas con la función «Evaluador o selector» en el proceso (las únicas que el servidor acepta).
  const opcionesEvaluadores = proceso.funciones
    .filter((f) => f.funcion === "SELECTOR")
    .map((f) => ({ id: f.usuario, label: f.nombre }))

  const guardar = () => {
    setError(null)
    setIntento(true)
    if (criterios.length === 0 || incompletos || sumaInvalida || sinEvaluadores) return
    const cuerpo: CuerpoEleccion = {
      ...cuerpoDesdeEleccion(eleccion),
      CRITERIOS_VALORACION: criterios.map((c) => ({
        NOMBRE: c.nombre.trim(),
        DESCRIPTOR: c.descriptor.trim(),
        PUNTAJE_MAXIMO: Number(c.maximo),
        PESO: Number(c.peso),
      })),
      EVALUADORES: evaluadores,
    }
    if (publicada) {
      const antes = { ...cuerpoDesdeEleccion(eleccion), CRITERIOS_VALORACION: criteriosCuerpo(eleccion), EVALUADORES: (eleccion.evaluadores ?? []).map((e) => e.id) }
      const cambios = compararEleccion(eleccion.nombre, antes, cuerpo)
      if (cambios.length === 0) setError("No hay cambios para publicar en una nueva versión.")
      else setVersion({ cuerpo, cambios })
      return
    }
    m.mutate(
      { ruta: `/elecciones/${eleccion.id}`, metodo: "put", cuerpo },
      { onSuccess: onHecho, onError: (e) => setError(getErrorMessage(e)) },
    )
  }

  const invalido = (vacio: boolean) => intento && vacio
  return (
    <Marco titulo={`Valoración por comité: ${eleccion.nombre}`} abierto onCerrar={onCerrar} error={error} ancho="sm:max-w-4xl" pie={
      <div className="flex w-full flex-wrap items-center justify-end gap-2">
        <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con <span className="text-red">*</span> son obligatorios.</p>
        {congelada ? (
          <Button onClick={onCerrar}>Cerrar</Button>
        ) : (
          <Button variant="outline" color="neutral" disabled={m.isPending} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
        )}
        {!congelada && (
          <Button disabled={m.isPending || sumaInvalida || (intento && (incompletos || sinEvaluadores))} onClick={guardar}>
            <FloppyDiskIcon data-icon="inline-start" />
            Guardar
          </Button>
        )}
      </div>
    }>
      {congelada && (
        <p role="status" className="flex items-center gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm">
          <InfoIcon className="size-4 shrink-0 text-blue" aria-hidden />
          Criterios, pesos y regla de cálculo congelados desde el {diaCorto(congelada)}, al iniciar la valoración.
        </p>
      )}
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold">Criterios</h3>
        {!congelada && (
          <Button
            type="button"
            variant="outline"
            color="neutral"
            disabled={criterios.length >= MAX_CRITERIOS}
            onClick={() => setCriterios((prev) => [...prev, { nombre: "", descriptor: "", maximo: "", peso: "" }])}
          >
            <ControlPointIcon data-icon="inline-start" />
            Agregar criterio
          </Button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              {(["Criterio", "Descriptor", "Puntaje máximo", "Peso (%)"] as const).map((t, i) => (
                <th key={t} scope="col" className={cn("px-2 py-2 font-medium", i >= 2 && "text-center")}>
                  <span className="text-red">*</span> {t}
                </th>
              ))}
              {!congelada && <th scope="col" className="w-10"><span className="sr-only">Acciones</span></th>}
            </tr>
          </thead>
          <tbody>
            {criterios.length === 0 ? (
              <tr>
                <td colSpan={5} className={cn("px-2 py-3", intento ? "text-red" : "text-muted-foreground")}>Aún no hay criterios.</td>
              </tr>
            ) : criterios.map((c, i) => (
              <tr key={i} className="border-b">
                <td className="w-[22%] px-2 py-2">
                  <CampoCriterio label={`Criterio ${i + 1}`} valor={c.nombre} max={100} congelado={!!congelada}
                    invalido={invalido(!c.nombre.trim())} onChange={(v) => cambiar(i, "nombre", v)} />
                </td>
                <td className="px-2 py-2">
                  <CampoCriterio label={`Descriptor del criterio ${i + 1}`} valor={c.descriptor} max={300} congelado={!!congelada}
                    invalido={invalido(!c.descriptor.trim())} onChange={(v) => cambiar(i, "descriptor", v)} />
                </td>
                <td className="w-32 px-2 py-2">
                  <CampoCriterio label={`Puntaje máximo del criterio ${i + 1}`} valor={c.maximo} numerico congelado={!!congelada}
                    invalido={invalido(!(Number(c.maximo) >= 1))} onChange={(v) => cambiar(i, "maximo", toDigitsOnly(v, 4))} />
                </td>
                <td className="w-28 px-2 py-2">
                  <CampoCriterio label={`Peso del criterio ${i + 1}`} valor={c.peso} numerico congelado={!!congelada}
                    invalido={sumaInvalida || invalido(c.peso.trim() === "" || Number(c.peso) > 100)}
                    onChange={(v) => cambiar(i, "peso", v.replace(/[^\d.]/g, "").slice(0, 6))} />
                </td>
                {!congelada && (
                  <td className="px-1 py-2 text-center">
                    <Tooltip>
                      <TooltipTrigger render={
                        <Button type="button" variant="ghost" color="neutral" size="icon-sm"
                          aria-label={`Quitar criterio ${c.nombre || i + 1}`}
                          onClick={() => setCriterios((prev) => prev.filter((_, j) => j !== i))} />
                      }>
                        <RemoveCircleOutlineIcon />
                      </TooltipTrigger>
                      <TooltipContent>Quitar criterio</TooltipContent>
                    </Tooltip>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col items-end gap-1">
        <p className="flex items-center gap-2 text-sm">
          Suma de pesos
          <Badge variant="soft" color={sumaInvalida ? "destructive" : "success"} className="tabular-nums" aria-invalid={sumaInvalida || undefined}>
            {total} %
          </Badge>
        </p>
        {sumaInvalida && <p role="alert" className="text-sm text-red">Los pesos deben sumar 100 %.</p>}
      </div>
      <div className="flex flex-col gap-1">
        <p id="evaluadores-valoracion" className="text-sm">
          <span className="text-red">*</span> Evaluadores autorizados
        </p>
        {congelada ? (
          <div aria-labelledby="evaluadores-valoracion" className="flex min-h-9 items-center gap-2 rounded-md border bg-muted px-2 py-1">
            <ChipsSeleccion elementos={(eleccion.evaluadores ?? []).map((e) => ({ id: e.id, label: e.nombre }))} className="flex-1" />
            <LockIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </div>
        ) : (
        <SelectorChips
          items={opcionesEvaluadores}
          value={opcionesEvaluadores.filter((o) => evaluadores.includes(o.id))}
          onChange={(v) => setEvaluadores(v.map((o) => o.id))}
          getId={(o) => o.id}
          getLabel={(o) => o.label}
          ariaLabel="Evaluadores autorizados"
          placeholder={evaluadores.length === 0 ? "Seleccione" : undefined}
          vacio="No hay personas con la función Evaluador o selector en el proceso."
          invalido={intento && sinEvaluadores}
          conFlecha
        />
        )}
        {!congelada && intento && sinEvaluadores && <p className="text-xs text-red">Seleccione al menos un evaluador.</p>}
        {!congelada && opcionesEvaluadores.length === 0 && (
          <p className="text-xs text-muted-foreground">Asigne la función «Evaluador o selector» en el proceso para poder elegir evaluadores.</p>
        )}
      </div>
      {version && (
        <DialogoVersionEleccion
          proceso={proceso}
          eleccion={eleccion}
          cuerpo={version.cuerpo}
          cambios={version.cambios}
          onCancelar={() => setVersion(null)}
          onHecho={onHecho}
        />
      )}
    </Marco>
  )
}

/** Celda editable de un criterio; el encabezado de la columna hace de etiqueta. Congelado: solo lectura. */
function CampoCriterio({ label, valor, max, numerico, congelado, invalido, onChange }: {
  label: string
  valor: string
  max?: number
  numerico?: boolean
  congelado: boolean
  invalido: boolean
  onChange: (v: string) => void
}) {
  return (
    congelado ? (
      <div className="relative">
        <Input placeholder="Agregar" aria-label={label} value={valor} readOnly
          className={cn("bg-muted text-muted-foreground", numerico ? "text-center tabular-nums" : "pr-8")} />
        {!numerico && <LockIcon className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />}
      </div>
    ) : <Input placeholder="Agregar"
      aria-label={label}
      value={valor}
      maxLength={max}
      inputMode={numerico ? "numeric" : undefined}
      aria-invalid={invalido || undefined}
      className={cn(numerico && "text-center tabular-nums")}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

const criteriosCuerpo = (e: EleccionProceso) =>
  (e.criteriosValoracion ?? []).map((c) => ({ NOMBRE: c.nombre, DESCRIPTOR: c.descriptor ?? null, PUNTAJE_MAXIMO: c.puntajeMaximo ?? null, PESO: c.peso }))

/**
 * M.4.PRO.3 desde una elección publicada: `DialogoNuevaVersion` y el PUT versionado con motivo y reglamento
 * actualizado (`useNuevaVersionEleccion`, por file-service).
 */
function DialogoVersionEleccion({ proceso, eleccion, cuerpo, cambios, onCancelar, onHecho }: {
  proceso: Proceso
  eleccion: EleccionProceso
  cuerpo: CuerpoEleccion
  cambios: CambioVersion[]
  onCancelar: () => void
  onHecho: () => void
}) {
  const nueva = useNuevaVersionEleccion()
  const [error, setError] = useState<string | null>(null)
  return (
    <DialogoNuevaVersion
      proceso={proceso}
      cambios={cambios}
      enDecision={eleccionesEnDecision([eleccion]).map((e) => e.nombre)}
      pendiente={nueva.isPending}
      error={error}
      onCerrarError={() => setError(null)}
      onCancelar={onCancelar}
      onPublicar={({ motivo, reglamento }) => {
        setError(null)
        nueva.mutate({ eleccion: eleccion.id, cuerpo, motivo, reglamento }, { onSuccess: onHecho, onError: (e) => setError(getErrorMessage(e)) })
      }}
    />
  )
}


/** Cargos habituales del gobierno escolar (Decreto 1075/2015). No es un catálogo del servidor: se guarda el nombre. */
const CARGOS = [
  "Personero estudiantil",
  "Contralor estudiantil",
  "Representante de los estudiantes ante el consejo directivo",
  "Representante de los docentes ante el consejo directivo",
  "Representante de los padres de familia ante el consejo directivo",
  "Representante de los exalumnos ante el consejo directivo",
  "Representante del sector productivo ante el consejo directivo",
  "Representante de grupo",
  "Consejo de padres de familia",
  "Comité de convivencia",
]
const CARGO_OTRO = "__otro__"

const EMPATE_OPCIONES = [
  { value: "SEGUNDA_VUELTA", label: "Segunda vuelta" },
  { value: "NUEVA_VOTACION", label: "Nueva votación" },
  { value: "DECISION", label: "Decisión documentada" },
]

function Requerido({ children }: { children: ReactNode }) {
  return <>{children} <span className="text-red">*</span></>
}

/** Radios Sí/No en `MarcoOpciones`; `soloSi` deja el No deshabilitado (la regla aún no admite otro valor). */
function SiNoRadios({ id, label, valor, onCambio, disabled, soloSi }: {
  id: string
  label: string
  valor: boolean
  onCambio?: (v: boolean) => void
  disabled?: boolean
  soloSi?: boolean
}) {
  return (
    <MarcoOpciones id={id} label={label}>
      <RadioGroup aria-labelledby={`${id}-label`} value={valor ? "S" : "N"} disabled={disabled} onValueChange={(x) => onCambio?.(x === "S")}>
        <label className="flex items-center gap-2"><RadioGroupItem value="S" /> Sí</label>
        <label className="flex items-center gap-2"><RadioGroupItem value="N" disabled={soloSi} /> No</label>
      </RadioGroup>
    </MarcoOpciones>
  )
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-3 text-sm font-medium">{titulo}</legend>
      {children}
    </fieldset>
  )
}

/**
 * M.4.PRO.2. Cargo, cupos y ejercicio; alcance; quién se postula y quién vota; método; votación; reglas.
 *
 * Lo que el prototipo muestra y el modelo aún no guarda queda visible con su único valor posible y
 * deshabilitado: voto secreto (no hay nominal), una opción por votante y siempre con voto en blanco, solo
 * con los canales de votación elegidos (en línea y/o en puesto, al menos uno; solo en Preparación). Sede y período académico no existen en la elección: el alcance
 * se acota con la jornada (obligatoria en votación, porque abre la votación de esa jornada) y los grados y
 * grupos (`CURSOS`). En valoración por comité los criterios y pesos se configuran aparte («Configurar
 * valoración por comité»): este formulario no los manda y el servidor los conserva.
 *
 * Al guardar se relee el proceso y se muestra lo que la comprobación de publicar (`verificacion`) dice que
 * le falta a esta elección; si falta algo el diálogo sigue abierto. Con la convocatoria publicada los campos
 * quedan en solo lectura hasta «Crear nueva versión de la convocatoria», que pide motivo.
 */
export function DialogoEleccion({ proceso, eleccion, onCerrar, onHecho }: {
  proceso: Proceso
  eleccion?: EleccionProceso
  onCerrar: () => void
  onHecho: (m: string) => void
}) {
  const m = useAccionProceso()
  const queryClient = useQueryClient()
  const cursos = useCursosQuery()
  const jornadas = useJornadasQuery()
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  // Una elección nueva, ya guardada, se sigue editando por su id (otro Guardar no la duplica).
  const [actual, setActual] = useState<EleccionProceso | undefined>(eleccion)
  const [dialogo, setDialogo] = useState<"eliminar" | "publicar" | "valorar" | null>(null)
  const [nuevaVersion, setNuevaVersion] = useState(false)
  const nombreInicial = eleccion?.nombre ?? CARGOS[0]
  const [v, setV] = useState({
    CARGO: CARGOS.includes(nombreInicial) ? nombreInicial : CARGO_OTRO,
    NOMBRE: nombreInicial,
    TITULARES: String(eleccion?.titulares ?? 1),
    SUPLENTES: String(eleccion?.suplentes ?? 0),
    EJERCICIO_DESDE: eleccion?.ejercicioDesde ?? "",
    EJERCICIO_HASTA: eleccion?.ejercicioHasta ?? "",
    METODO: eleccion?.metodo ?? ("VOTACION" as EleccionProceso["metodo"]),
    POBLACION_POSTULA: eleccion?.poblacionPostula ?? ["ESTUDIANTES"],
    POBLACION_VOTA: eleccion?.poblacionVota?.length ? eleccion.poblacionVota : ["ESTUDIANTES"],
    CURSOS: eleccion?.cursos ?? [],
    REQUISITOS: (eleccion?.requisitos ?? []).join("\n"),
    AUTOPOSTULACION: eleccion?.autopostulacion ?? true,
    POR_TERCEROS: eleccion?.porTerceros ?? false,
    UMBRAL_PCT: eleccion?.umbralPct == null ? "" : String(eleccion.umbralPct),
    PARTICIPACION_MINIMA_PCT: eleccion?.participacionMinimaPct == null ? "" : String(eleccion.participacionMinimaPct),
    MECANISMO_EMPATE: eleccion?.mecanismoEmpate ?? "SEGUNDA_VUELTA",
    FK_JORNADA: eleccion?.jornada == null ? "" : String(eleccion.jornada),
    POSTULACION_DESDE: aLocal(eleccion?.postulacionDesde),
    POSTULACION_HASTA: aLocal(eleccion?.postulacionHasta),
    VOTACION_INICIO: aLocal(eleccion?.votacionInicio),
    VOTACION_CIERRE: aLocal(eleccion?.votacionCierre),
    RECLAMACION_DIAS: eleccion?.reclamacionDias == null ? "" : String(eleccion.reclamacionDias),
    // M.4.PUE.1: sin el dato (elecciones anteriores) el servidor asume solo en línea.
    CANAL_EN_LINEA: eleccion?.canalEnLinea ?? true,
    CANAL_EN_PUESTO: eleccion?.canalEnPuesto ?? false,
  })
  const [version, setVersion] = useState<{ cuerpo: CuerpoEleccion; cambios: CambioVersion[] } | null>(null)
  const set = <K extends keyof typeof v>(k: K, valor: (typeof v)[K]) => setV((p) => ({ ...p, [k]: valor }))
  // El servidor pide motivo (y versiona) cuando la elección ya salió de Preparación.
  const publicada = Boolean(actual && actual.etapa !== "PREPARACION")
  const procesoPublicado = Boolean(proceso.publicadoEn)
  const bloqueado = publicada && !nuevaVersion
  const votacion = v.METODO === "VOTACION"
  const num = (s: string) => (s === "" ? null : Number(s))
  const pct = (s: string) => s.replace(/[^\d.]/g, "").slice(0, 6)

  const faltantes = () => {
    const f: string[] = []
    if (!v.NOMBRE.trim()) f.push("el cargo, representación o cupo")
    if (!(Number(v.TITULARES) >= 1)) f.push("al menos un titular")
    if (v.POBLACION_POSTULA.length === 0) f.push("quiénes pueden postularse")
    if (votacion && v.POBLACION_VOTA.length === 0) f.push("quiénes votan")
    if (votacion && !v.FK_JORNADA) f.push("la jornada")
    if (votacion && !v.CANAL_EN_LINEA && !v.CANAL_EN_PUESTO) f.push("al menos un canal de votación")
    if (votacion && (!v.VOTACION_INICIO || !v.VOTACION_CIERRE)) f.push("las fechas de la votación")
    if (!v.AUTOPOSTULACION && !v.POR_TERCEROS) f.push("autopostulación o postulación por terceros")
    if (v.EJERCICIO_DESDE && v.EJERCICIO_HASTA && v.EJERCICIO_HASTA < v.EJERCICIO_DESDE) f.push("un ejercicio que no termine antes de empezar")
    return f
  }

  /** Guarda; con `publicar` abre después la verificación de publicar del proceso. */
  const guardar = (publicar: boolean) => {
    setError(null)
    setAviso(null)
    const f = faltantes()
    if (f.length > 0) {
      setError(`Complete: ${f.join(", ")}.`)
      return
    }
    const cuerpo = {
      NOMBRE: v.NOMBRE.trim(),
      TITULARES: num(v.TITULARES),
      SUPLENTES: num(v.SUPLENTES) ?? 0,
      EJERCICIO_DESDE: v.EJERCICIO_DESDE || null,
      EJERCICIO_HASTA: v.EJERCICIO_HASTA || null,
      METODO: v.METODO,
      POBLACION_POSTULA: v.POBLACION_POSTULA,
      POBLACION_VOTA: votacion ? v.POBLACION_VOTA : [],
      CURSOS: v.CURSOS,
      REQUISITOS: v.REQUISITOS.split("\n").map((r) => r.trim()).filter(Boolean),
      AUTOPOSTULACION: v.AUTOPOSTULACION ? "S" : "N",
      POR_TERCEROS: v.POR_TERCEROS ? "S" : "N",
      UMBRAL_PCT: votacion ? num(v.UMBRAL_PCT) : null,
      PARTICIPACION_MINIMA_PCT: votacion ? num(v.PARTICIPACION_MINIMA_PCT) : null,
      MECANISMO_EMPATE: v.MECANISMO_EMPATE,
      FK_JORNADA: votacion ? num(v.FK_JORNADA) : null,
      POSTULACION_DESDE: aIso(v.POSTULACION_DESDE),
      POSTULACION_HASTA: aIso(v.POSTULACION_HASTA),
      VOTACION_INICIO: votacion ? aIso(v.VOTACION_INICIO) : null,
      VOTACION_CIERRE: votacion ? aIso(v.VOTACION_CIERRE) : null,
      RECLAMACION_DIAS: num(v.RECLAMACION_DIAS),
      CANAL_EN_LINEA: !votacion || v.CANAL_EN_LINEA ? "S" : "N",
      CANAL_EN_PUESTO: votacion && v.CANAL_EN_PUESTO ? "S" : "N",
    }
    if (actual && publicada) {
      const cambios = compararEleccion(actual.nombre, cuerpoDesdeEleccion(actual), cuerpo, new Map((jornadas.data ?? []).map((j) => [j.id, j.nombre])))
      if (cambios.length === 0) setError("No hay cambios para publicar en una nueva versión.")
      else setVersion({ cuerpo, cambios })
      return
    }
    m.mutate(
      { ruta: actual ? `/elecciones/${actual.id}` : `/${proceso.id}/elecciones`, metodo: actual ? "put" : "post", cuerpo },
      {
        onSuccess: () => despuesDeGuardar(publicar),
        onError: (e) => setError(getErrorMessage(e)),
      },
    )
  }

  /** Relee el proceso y aplica la comprobación de publicar (M.4.LIS.2) sobre lo guardado. */
  const despuesDeGuardar = async (publicar: boolean) => {
    // Comprobación de publicar (M.4.LIS.2) sobre el proceso recién guardado.
    let fresco: Proceso | null = null
    try {
      fresco = await queryClient.fetchQuery({ queryKey: procesosKeys.detalle(proceso.id), queryFn: () => fetchProceso(proceso.id), staleTime: 0 })
    } catch {
      // Sin la relectura se cierra como antes: lo guardado ya quedó.
    }
    const previas = new Set(proceso.elecciones.map((e) => e.id))
    const guardada = fresco?.elecciones.find((e) => (actual ? e.id === actual.id : !previas.has(e.id))) ?? actual
    if (publicar) {
      setActual(guardada)
      setDialogo("publicar")
      return
    }
    const falta = fresco?.verificacion?.find((x) => x.id === guardada?.id)?.falta
    if (falta && guardada) {
      setActual(guardada)
      setNuevaVersion(false)
      setAviso(`Elección guardada. Para publicar la convocatoria falta: ${falta}.`)
      return
    }
    onHecho("Elección guardada.")
  }

  if (dialogo === "publicar") {
    return <DialogoPublicar id={proceso.id} onCerrar={() => onHecho("Elección guardada.")} onHecho={() => onHecho("Convocatoria publicada.")} />
  }
  if (dialogo === "eliminar" && actual) {
    return (
      <DialogoEliminarEleccion
        eleccion={actual}
        proceso={proceso.nombre}
        onCerrar={() => setDialogo(null)}
        onHecho={() => onHecho("Elección eliminada.")}
      />
    )
  }
  if (dialogo === "valorar" && actual) {
    return (
      <DialogoValoracion
        proceso={proceso}
        eleccion={queryClient.getQueryData<Proceso>(procesosKeys.detalle(proceso.id))?.elecciones.find((e) => e.id === actual.id) ?? actual}
        onCerrar={() => setDialogo(null)}
        onHecho={() => setDialogo(null)}
      />
    )
  }

  const fecha = (k: "POSTULACION_DESDE" | "POSTULACION_HASTA" | "VOTACION_INICIO" | "VOTACION_CIERRE", etiqueta: string, req?: boolean) => (
    <Field variant="outlined">
      <FieldLabel htmlFor={`eleccion-${k}`}>{req ? <Requerido>{etiqueta}</Requerido> : etiqueta}</FieldLabel>
      <Input placeholder="Agregar" id={`eleccion-${k}`} type="datetime-local" disabled={bloqueado} value={v[k]} onChange={(e) => set(k, e.target.value)} />
    </Field>
  )
  const opcionesPoblacion = Object.entries(POBLACION_LABEL).map(([value, label]) => ({ value, label }))
  const enPreparacion = actual?.etapa === "PREPARACION"

  return (
    <Marco ancho="sm:max-w-4xl" titulo={actual ? `Elección: ${actual.nombre}` : "Agregar elección o selección"} abierto onCerrar={() => !m.isPending && onCerrar()} error={error} pie={
      <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {actual && enPreparacion && (
            <Button variant="outline" color="destructive" disabled={m.isPending} onClick={() => setDialogo("eliminar")}>
              <TrashIcon data-icon="inline-start" />
              Eliminar elección
            </Button>
          )}
          <p className="text-xs text-muted-foreground">Los campos marcados con <span className="text-red">*</span> son obligatorios</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" color="neutral" disabled={m.isPending} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          {!procesoPublicado && (
            <Button variant="outline" color="primary" disabled={m.isPending} onClick={() => guardar(true)}>Publicar convocatoria</Button>
          )}
          <Button disabled={m.isPending || bloqueado} onClick={() => guardar(false)}>Guardar</Button>
        </div>
      </div>
    }>
      {aviso && (
        <p role="status" className="rounded-md bg-yellow-22 px-3 py-2 text-sm">{aviso}</p>
      )}
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-6">
        <Field variant="outlined" className="sm:col-span-2">
          <FieldLabel htmlFor="eleccion-cargo"><Requerido>Cargo, representación o cupo</Requerido></FieldLabel>
          <SelectOpciones
            id="eleccion-cargo"
            disabled={bloqueado}
            value={v.CARGO}
            onValueChange={(x) => setV((p) => ({ ...p, CARGO: x, NOMBRE: x === CARGO_OTRO ? "" : x }))}
            opciones={[...CARGOS.map((c) => ({ value: c, label: c })), { value: CARGO_OTRO, label: "Otro" }]}
          />
        </Field>
        <Field variant="outlined">
          <FieldLabel htmlFor="eleccion-titulares"><Requerido>Titulares</Requerido></FieldLabel>
          <Input placeholder="Agregar" id="eleccion-titulares" inputMode="numeric" disabled={bloqueado} value={v.TITULARES} onChange={(e) => set("TITULARES", toDigitsOnly(e.target.value, 3))} />
        </Field>
        <Field variant="outlined">
          <FieldLabel htmlFor="eleccion-suplentes">Suplentes</FieldLabel>
          <Input placeholder="Agregar" id="eleccion-suplentes" inputMode="numeric" disabled={bloqueado} value={v.SUPLENTES} onChange={(e) => set("SUPLENTES", toDigitsOnly(e.target.value, 3))} />
        </Field>
        <Field variant="outlined">
          <FieldLabel htmlFor="eleccion-ejercicio-desde">Ejercicio desde</FieldLabel>
          <Input placeholder="Agregar" id="eleccion-ejercicio-desde" type="date" disabled={bloqueado} value={v.EJERCICIO_DESDE} onChange={(e) => set("EJERCICIO_DESDE", e.target.value)} />
        </Field>
        <Field variant="outlined">
          <FieldLabel htmlFor="eleccion-ejercicio-hasta">Ejercicio hasta</FieldLabel>
          <Input placeholder="Agregar" id="eleccion-ejercicio-hasta" type="date" disabled={bloqueado} value={v.EJERCICIO_HASTA} onChange={(e) => set("EJERCICIO_HASTA", e.target.value)} />
        </Field>
        {v.CARGO === CARGO_OTRO && (
          <Field variant="outlined" className="sm:col-span-6">
            <FieldLabel htmlFor="eleccion-nombre"><Requerido>Nombre del cargo, representación o cupo</Requerido></FieldLabel>
            <Input placeholder="Agregar" id="eleccion-nombre" maxLength={100} disabled={bloqueado} value={v.NOMBRE} onChange={(e) => set("NOMBRE", e.target.value)} />
          </Field>
        )}
      </div>

      <Seccion titulo="Alcance">
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
          <Field variant="outlined">
            <FieldLabel htmlFor="eleccion-jornada">{votacion ? <Requerido>Jornada</Requerido> : "Jornada"}</FieldLabel>
            <SelectOpciones
              id="eleccion-jornada"
              disabled={bloqueado || !votacion}
              value={votacion ? v.FK_JORNADA : ""}
              onValueChange={(x) => set("FK_JORNADA", x)}
              placeholder="Seleccione"
              opciones={[
                ...(votacion ? [] : [{ value: "", label: "Todas" }]),
                ...(jornadas.data ?? []).map((j) => ({ value: String(j.id), label: j.nombre })),
              ]}
            />
          </Field>
          <Field variant="outlined">
            <FieldLabel htmlFor="eleccion-cursos">Grados y grupos</FieldLabel>
            <SelectOpciones
              id="eleccion-cursos"
              multiple
              disabled={bloqueado}
              placeholder="Todos"
              value={v.CURSOS}
              onValueChange={(x) => set("CURSOS", x)}
              opciones={(cursos.data ?? []).map((c) => ({ value: c, label: c }))}
            />
          </Field>
        </div>
      </Seccion>

      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field variant="outlined">
          <FieldLabel htmlFor="eleccion-postulan"><Requerido>Pueden postularse</Requerido></FieldLabel>
          <SelectOpciones id="eleccion-postulan" multiple disabled={bloqueado} value={v.POBLACION_POSTULA} onValueChange={(x) => set("POBLACION_POSTULA", x)} opciones={opcionesPoblacion} />
        </Field>
        <Field variant="outlined">
          <FieldLabel htmlFor="eleccion-votan">{votacion ? <Requerido>Votan</Requerido> : "Votan"}</FieldLabel>
          <SelectOpciones
            id="eleccion-votan"
            multiple
            disabled={bloqueado || !votacion}
            placeholder={votacion ? "Seleccione" : "No aplica sin votación"}
            value={votacion ? v.POBLACION_VOTA : []}
            onValueChange={(x) => set("POBLACION_VOTA", x)}
            opciones={opcionesPoblacion}
          />
        </Field>
        <p className="text-xs text-muted-foreground sm:col-span-2">Estudiantes sin cuenta propia: el reglamento define si se excluyen o votan con ayuda.</p>
      </div>

      <div className="flex flex-col gap-2">
        <MarcoOpciones id="eleccion-metodo" label="Método" required>
          <RadioGroup
            aria-labelledby="eleccion-metodo-label"
            value={v.METODO}
            // El servidor no deja cambiar el método de una elección ya guardada.
            disabled={Boolean(actual) || bloqueado}
            onValueChange={(x) => set("METODO", x as typeof v.METODO)}
          >
            {(["VOTACION", "VALORACION_COMITE", "SELECCION_MOTIVADA"] as const).map((metodo) => (
              <label key={metodo} className="flex items-center gap-2"><RadioGroupItem value={metodo} /> {METODO_LABEL[metodo]}</label>
            ))}
          </RadioGroup>
        </MarcoOpciones>
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          <Button
            type="button"
            variant="link"
            color="primary"
            className="h-auto p-0"
            disabled={!actual || v.METODO !== "VALORACION_COMITE"}
            onClick={() => setDialogo("valorar")}
          >
            Configurar valoración por comité
          </Button>
          {actual && v.METODO === "SELECCION_MOTIVADA" ? (
            <Link to={paths.app.comunicacionesProcesoDetalle.getHref(proceso.id)} className="text-sm text-primary underline-offset-4 hover:underline" onClick={onCerrar}>
              Registrar selección motivada
            </Link>
          ) : (
            <Button type="button" variant="link" color="primary" className="h-auto p-0" disabled>Registrar selección motivada</Button>
          )}
        </div>
        {!actual && v.METODO !== "VOTACION" && (
          <p className="text-xs text-muted-foreground">Guarde la elección para configurar la valoración o registrar la selección.</p>
        )}
      </div>

      {votacion && (
        <Seccion titulo="Votación">
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <MarcoOpciones id="eleccion-modalidad" label="Modalidad" descripcion="Se fija antes de publicar; no cambia con la elección abierta.">
              <RadioGroup aria-labelledby="eleccion-modalidad-label" value="SECRETA" disabled={bloqueado}>
                <label className="flex items-center gap-2"><RadioGroupItem value="SECRETA" /> Secreta</label>
                <label className="flex items-center gap-2"><RadioGroupItem value="NOMINAL" disabled /> Nominal</label>
              </RadioGroup>
            </MarcoOpciones>
            <SiNoRadios id="eleccion-blanco" label="Voto en blanco" valor soloSi disabled={bloqueado} />
            <Field variant="outlined">
              <FieldLabel htmlFor="eleccion-min-opciones">Mín. de opciones</FieldLabel>
              <Input placeholder="Agregar" id="eleccion-min-opciones" value="1" disabled readOnly />
            </Field>
            <Field variant="outlined">
              <FieldLabel htmlFor="eleccion-max-opciones">Máx. de opciones</FieldLabel>
              <Input placeholder="Agregar" id="eleccion-max-opciones" value="1" disabled readOnly />
            </Field>
            <MarcoOpciones id="eleccion-canales" label="Canales de votación">
              {/* Solo en Preparación: publicada la convocatoria los canales quedan fijos (el servidor lo exige). */}
              <label className="flex items-center gap-2">
                <Checkbox checked={v.CANAL_EN_LINEA} disabled={publicada} onCheckedChange={(c) => set("CANAL_EN_LINEA", c === true)} /> En línea
              </label>
              <label className="flex items-center gap-2">
                <Checkbox checked={v.CANAL_EN_PUESTO} disabled={publicada} onCheckedChange={(c) => set("CANAL_EN_PUESTO", c === true)} /> En puesto de votación
              </label>
            </MarcoOpciones>
            <Field variant="outlined">
              <FieldLabel htmlFor="eleccion-participacion">Participación mínima (%)</FieldLabel>
              <Input placeholder="Agregar" id="eleccion-participacion" inputMode="decimal" disabled={bloqueado} value={v.PARTICIPACION_MINIMA_PCT} onChange={(e) => set("PARTICIPACION_MINIMA_PCT", pct(e.target.value))} />
            </Field>
            {fecha("VOTACION_INICIO", "Votación desde", true)}
            {fecha("VOTACION_CIERRE", "Votación hasta", true)}
          </div>
        </Seccion>
      )}

      <Seccion titulo="Reglas">
        {procesoPublicado && publicada && !nuevaVersion && (
          <Button type="button" variant="link" color="primary" className="h-auto self-start p-0" onClick={() => setNuevaVersion(true)}>
            Crear nueva versión de la convocatoria
          </Button>
        )}
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
          <SiNoRadios id="eleccion-autopostulacion" label="Autopostulación" valor={v.AUTOPOSTULACION} disabled={bloqueado} onCambio={(x) => set("AUTOPOSTULACION", x)} />
          <SiNoRadios id="eleccion-terceros" label="Postulación por terceros" valor={v.POR_TERCEROS} disabled={bloqueado} onCambio={(x) => set("POR_TERCEROS", x)} />
          <Field variant="outlined">
            <FieldLabel htmlFor="eleccion-empates">Empates</FieldLabel>
            <SelectOpciones id="eleccion-empates" disabled={bloqueado} value={v.MECANISMO_EMPATE} onValueChange={(x) => set("MECANISMO_EMPATE", x)} opciones={EMPATE_OPCIONES} />
          </Field>
          {votacion && (
            <Field variant="outlined">
              <FieldLabel htmlFor="eleccion-umbral">Umbral para elegir (%)</FieldLabel>
              <Input placeholder="Agregar" id="eleccion-umbral" inputMode="decimal" disabled={bloqueado} value={v.UMBRAL_PCT} onChange={(e) => set("UMBRAL_PCT", pct(e.target.value))} />
            </Field>
          )}
          {fecha("POSTULACION_DESDE", "Postulaciones desde")}
          {fecha("POSTULACION_HASTA", "Postulaciones hasta")}
          <Field variant="outlined">
            <FieldLabel htmlFor="eleccion-reclamacion">Días para reclamar (vacío: sin reclamaciones)</FieldLabel>
            <Input placeholder="Agregar" id="eleccion-reclamacion" inputMode="numeric" disabled={bloqueado} value={v.RECLAMACION_DIAS} onChange={(e) => set("RECLAMACION_DIAS", toDigitsOnly(e.target.value, 3))} />
          </Field>
          <Field variant="outlined" className="sm:col-span-2">
            <FieldLabel htmlFor="eleccion-requisitos">Requisitos (uno por línea)</FieldLabel>
            <Textarea placeholder="Agregar" id="eleccion-requisitos" className={TEXTAREA_OUTLINED} disabled={bloqueado} value={v.REQUISITOS} onChange={(e) => set("REQUISITOS", e.target.value)} />
          </Field>
        </div>
      </Seccion>

      {version && actual && (
        <DialogoVersionEleccion
          proceso={proceso}
          eleccion={actual}
          cuerpo={version.cuerpo}
          cambios={version.cambios}
          onCancelar={() => setVersion(null)}
          onHecho={() => {
            setVersion(null)
            void despuesDeGuardar(false)
          }}
        />
      )}
    </Marco>
  )
}
