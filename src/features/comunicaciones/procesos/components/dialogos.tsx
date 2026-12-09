import { useEffect, useRef, useState } from "react"
import type { ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import { z } from "zod"

import { CampoArchivo } from "@/components/campo-archivo"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ControlPointIcon, PaperclipIcon, PencilIcon, TrashIcon, XIcon } from "@/components/ui/icons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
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
  useGuardarProceso,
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
function Marco({ titulo, abierto, onCerrar, error, pie, children }: {
  titulo: string
  abierto: boolean
  onCerrar: () => void
  error: string | null
  pie: ReactNode
  children: ReactNode
}) {
  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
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
export function DialogoTexto({ titulo, etiqueta, descripcion, accion, metodo, onCerrar, onHecho, campo = "MOTIVO", extra }: {
  titulo: string
  etiqueta?: string
  descripcion?: string
  accion: string
  metodo?: "patch"
  onCerrar: () => void
  onHecho: (mensaje: string) => void
  campo?: string
  extra?: Record<string, unknown>
}) {
  const [texto, setTexto] = useState("")
  const m = useAccionProceso()
  const [error, setError] = useState<string | null>(null)
  return (
    <Marco titulo={titulo} abierto onCerrar={onCerrar} error={error} pie={
      <>
        <Button variant="outline" color="neutral" onClick={onCerrar}>Cancelar</Button>
        <Button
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
          <Textarea className={TEXTAREA_OUTLINED} value={texto} maxLength={1000} onChange={(e) => setTexto(e.target.value)} />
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

function procesoSchema({ publicado, conReglamento, nuevo }: { publicado: boolean; conReglamento: boolean; nuevo: boolean }) {
  return z.object({
    nombre: z.string().trim().min(1, required("El nombre")).max(150, maxLength(150, "El nombre")),
    objeto: z.string().trim().min(1, required("El objeto")).max(500, maxLength(500, "El objeto")),
    establecimiento: z.string(),
    // Al crear se elige (0 = sin elegir); al modificar no cambia y se muestra en solo lectura.
    establecimientoId: nuevo ? z.number().int().positive(required("El establecimiento")) : z.number(),
    motivo: publicado
      ? z.string().trim().min(1, required("El motivo del cambio")).max(500, maxLength(500, "El motivo"))
      : z.string(),
    reglamento: z
      .instanceof(File)
      .nullable()
      .refine((f) => f !== null || conReglamento, required("El reglamento"))
      .refine((f) => !f || f.size <= MAX_ARCHIVO_MB * 1024 * 1024, fileTooLarge(MAX_ARCHIVO_MB)),
    fechas: fechasSchema,
  })
}

/**
 * M.4.PRO.1 (Guía 9.2). Establecimiento (al crear, entre los que administra), reglamento (archivo,
 * obligatorio), soportes (hasta 5), cronograma por etapa y las elecciones del proceso. Publicado, la
 * convocatoria queda en solo lectura hasta «Crear nueva versión de la convocatoria»: ese modo pide motivo
 * y el servidor guarda la versión anterior.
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

  const schema = procesoSchema({ publicado: publicado && nuevaVersion, conReglamento: reglamentoActual !== null, nuevo: !proceso })
  const form = useAppForm({
    defaultValues: {
      nombre: proceso?.nombre ?? "",
      objeto: proceso?.objeto ?? "",
      establecimiento: proceso?.establecimientoNombre ?? "",
      establecimientoId: 0,
      motivo: "",
      reglamento: null as File | null,
      fechas: fechasIniciales,
    },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => {
      setError(null)
      guardar.mutate(
        {
          id: proceso?.id,
          nombre: value.nombre,
          objeto: value.objeto,
          motivo: value.motivo,
          establecimiento: proceso ? null : value.establecimientoId,
          funciones,
          reglamento: value.reglamento,
          soportesNuevos,
          soportesConservados: soportesConservados.map((s) => s.id),
          fechas: value.fechas,
        },
        {
          onSuccess: (guardado) => {
            if (publicarAlGuardar.current && guardado) setPublicarId(guardado.id)
            else onHecho(proceso ? "Proceso actualizado." : "Proceso creado.")
          },
          onError: (e) => setError(getErrorMessage(e)),
        },
      )
    },
  })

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
      setErrorSoportes(fileTooLarge(MAX_ARCHIVO_MB))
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
                  archivo={f.state.value}
                  disabled={bloqueado}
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
            {publicado && nuevaVersion && proceso && (
              <div className="sm:col-span-2">
                <form.AppField name="motivo">
                  {(f) => (
                    <f.TextareaField
                      label={`Motivo del cambio (crea la versión ${proceso.version + 1})`}
                      required
                      maxLength={500}
                      description="La convocatoria publicada conserva su versión anterior y se avisa del cambio."
                    />
                  )}
                </form.AppField>
              </div>
            )}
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
      {proceso && eleccion && (
        <DialogoEleccion
          proceso={proceso}
          eleccion={eleccion === "nueva" ? undefined : eleccion}
          onCerrar={() => setEleccion(null)}
          onHecho={() => setEleccion(null)}
        />
      )}
      {proceso && valorar && (
        <DialogoValoracion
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
        <div className="rounded-md border">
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
                      <AccionFila label="Modificar" disabled={!["PREPARACION", "POSTULACIONES"].includes(e.etapa)} onClick={() => onModificar(e)}>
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

/** Cuerpo completo de una elección guardada (PUT /elecciones/{id} reemplaza todos sus campos). */
function cuerpoDesdeEleccion(e: EleccionProceso) {
  const votacion = e.metodo === "VOTACION"
  return {
    NOMBRE: e.nombre,
    TITULARES: e.titulares,
    SUPLENTES: e.suplentes,
    EJERCICIO_DESDE: e.ejercicioDesde,
    EJERCICIO_HASTA: e.ejercicioHasta,
    METODO: e.metodo,
    POBLACION_POSTULA: e.poblacionPostula,
    POBLACION_VOTA: votacion ? e.poblacionVota : [],
    CURSOS: e.cursos,
    REQUISITOS: e.requisitos,
    AUTOPOSTULACION: e.autopostulacion ? "S" : "N",
    POR_TERCEROS: e.porTerceros ? "S" : "N",
    UMBRAL_PCT: votacion ? e.umbralPct : null,
    PARTICIPACION_MINIMA_PCT: votacion ? e.participacionMinimaPct : null,
    MECANISMO_EMPATE: e.mecanismoEmpate,
    FK_JORNADA: votacion ? e.jornada : null,
    POSTULACION_DESDE: e.postulacionDesde,
    POSTULACION_HASTA: e.postulacionHasta,
    VOTACION_INICIO: votacion ? e.votacionInicio : null,
    VOTACION_CIERRE: votacion ? e.votacionCierre : null,
    RECLAMACION_DIAS: e.reclamacionDias,
  }
}

const MAX_CRITERIOS = 20

/** Suma de pesos redondeada a centésimas (evita 99.99999 por coma flotante). */
function totalPesos(criterios: { peso: string | number }[]) {
  const suma = criterios.reduce((t, c) => t + (Number(c.peso) || 0), 0)
  return Math.round(suma * 100) / 100
}

/**
 * Valoración por comité (Informe 9.2): criterios con su peso en %. Se puede guardar incompleta; para
 * publicar la convocatoria los pesos deben sumar 100 % (Regla 36, lo valida el servidor al publicar).
 * Con la convocatoria publicada el cambio crea versión y pide motivo, como el formulario de la elección.
 */
function DialogoValoracion({ eleccion, onCerrar, onHecho }: { eleccion: EleccionProceso; onCerrar: () => void; onHecho: () => void }) {
  const m = useAccionProceso()
  const [error, setError] = useState<string | null>(null)
  const [criterios, setCriterios] = useState<{ nombre: string; peso: string }[]>(
    (eleccion.criteriosValoracion ?? []).map((c: CriterioValoracion) => ({ nombre: c.nombre, peso: String(c.peso) })),
  )
  const [motivo, setMotivo] = useState("")
  const publicada = eleccion.etapa !== "PREPARACION"
  const total = totalPesos(criterios)
  const cambiar = (i: number, campo: "nombre" | "peso", valor: string) =>
    setCriterios((prev) => prev.map((c, j) => (j === i ? { ...c, [campo]: valor } : c)))
  const incompletos = criterios.some((c) => !c.nombre.trim() || !(Number(c.peso) > 0) || Number(c.peso) > 100)

  const guardar = () => {
    setError(null)
    const cuerpo = {
      ...cuerpoDesdeEleccion(eleccion),
      CRITERIOS_VALORACION: criterios.map((c) => ({ NOMBRE: c.nombre.trim(), PESO: Number(c.peso) })),
    }
    const sufijo = publicada ? `?motivo=${encodeURIComponent(motivo.trim())}` : ""
    m.mutate(
      { ruta: `/elecciones/${eleccion.id}${sufijo}`, metodo: "put", cuerpo },
      { onSuccess: onHecho, onError: (e) => setError(getErrorMessage(e)) },
    )
  }

  return (
    <Marco titulo={`Configurar valoración: ${eleccion.nombre}`} abierto onCerrar={onCerrar} error={error} pie={
      <>
        <Button variant="outline" color="neutral" disabled={m.isPending} onClick={onCerrar}>
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
        <Button disabled={m.isPending || incompletos || (publicada && !motivo.trim())} onClick={guardar}>Guardar</Button>
      </>
    }>
      <p className="text-sm text-muted-foreground">
        Defina los criterios con los que el comité valora a cada postulante y su peso. Para publicar la convocatoria los pesos deben sumar 100 %.
      </p>
      {criterios.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aún no hay criterios.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {criterios.map((c, i) => (
            <li key={i} className="flex items-end gap-2">
              <Field variant="outlined" className="flex-1">
                <FieldLabel htmlFor={`criterio-nombre-${i}`}>Criterio <span className="text-red">*</span></FieldLabel>
                <Input id={`criterio-nombre-${i}`} value={c.nombre} maxLength={100} onChange={(e) => cambiar(i, "nombre", e.target.value)} />
              </Field>
              <Field variant="outlined" className="w-28">
                <FieldLabel htmlFor={`criterio-peso-${i}`}>Peso (%) <span className="text-red">*</span></FieldLabel>
                <Input
                  id={`criterio-peso-${i}`}
                  inputMode="decimal"
                  value={c.peso}
                  onChange={(e) => cambiar(i, "peso", e.target.value.replace(/[^\d.]/g, "").slice(0, 6))}
                />
              </Field>
              <Button
                type="button"
                variant="ghost"
                color="destructive"
                size="icon-sm"
                aria-label={`Quitar criterio ${c.nombre || i + 1}`}
                onClick={() => setCriterios((prev) => prev.filter((_, j) => j !== i))}
              >
                <TrashIcon />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          color="primary"
          disabled={criterios.length >= MAX_CRITERIOS}
          onClick={() => setCriterios((prev) => [...prev, { nombre: "", peso: "" }])}
        >
          <ControlPointIcon data-icon="inline-start" />
          Agregar criterio
        </Button>
        <p className={cn("text-sm font-medium tabular-nums", total === 100 ? "text-green" : "text-red")}>Total: {total} %</p>
      </div>
      {criterios.length > 0 && total !== 100 && (
        <p role="status" className="rounded-md bg-yellow-22 px-3 py-2 text-sm">
          Los pesos suman {total} %. Deben sumar 100 % para poder publicar la convocatoria.
        </p>
      )}
      {publicada && (
        <Field variant="outlined">
          <FieldLabel>Motivo del cambio (crea una nueva versión de la convocatoria) <span className="text-red">*</span></FieldLabel>
          <Input value={motivo} maxLength={500} onChange={(e) => setMotivo(e.target.value)} />
        </Field>
      )}
    </Marco>
  )
}

function Poblaciones({ valor, onCambio }: { valor: string[]; onCambio: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-4">
      {Object.entries(POBLACION_LABEL).map(([clave, etiqueta]) => (
        <label key={clave} className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={valor.includes(clave)}
            onCheckedChange={(c) => onCambio(c ? [...valor, clave] : valor.filter((x) => x !== clave))}
          />
          {etiqueta}
        </label>
      ))}
    </div>
  )
}

/**
 * M.4.PRO.2. Candidaturas individuales, voto secreto de una opción y sin puesto de votación; voto
 * nominal no aparece porque aún no existe. En valoración por comité los criterios y pesos se configuran
 * aparte («Configurar valoración» en la tabla de elecciones): este formulario no los manda y el servidor
 * los conserva.
 */
export function DialogoEleccion({ proceso, eleccion, onCerrar, onHecho }: {
  proceso: Proceso
  eleccion?: EleccionProceso
  onCerrar: () => void
  onHecho: (m: string) => void
}) {
  const m = useAccionProceso()
  const cursos = useCursosQuery()
  const jornadas = useJornadasQuery()
  const [error, setError] = useState<string | null>(null)
  const [v, setV] = useState({
    NOMBRE: eleccion?.nombre ?? "",
    TITULARES: String(eleccion?.titulares ?? 1),
    SUPLENTES: String(eleccion?.suplentes ?? 0),
    EJERCICIO_DESDE: eleccion?.ejercicioDesde ?? "",
    EJERCICIO_HASTA: eleccion?.ejercicioHasta ?? "",
    METODO: eleccion?.metodo ?? "VOTACION",
    POBLACION_POSTULA: eleccion?.poblacionPostula ?? ["ESTUDIANTES"],
    POBLACION_VOTA: eleccion?.poblacionVota ?? ["ESTUDIANTES"],
    CURSOS: eleccion?.cursos ?? [],
    REQUISITOS: (eleccion?.requisitos ?? []).join("\n"),
    AUTOPOSTULACION: eleccion?.autopostulacion ?? true,
    POR_TERCEROS: eleccion?.porTerceros ?? false,
    UMBRAL_PCT: eleccion?.umbralPct == null ? "" : String(eleccion.umbralPct),
    PARTICIPACION_MINIMA_PCT: eleccion?.participacionMinimaPct == null ? "" : String(eleccion.participacionMinimaPct),
    MECANISMO_EMPATE: eleccion?.mecanismoEmpate ?? "DECISION",
    FK_JORNADA: eleccion?.jornada == null ? "" : String(eleccion.jornada),
    POSTULACION_DESDE: aLocal(eleccion?.postulacionDesde),
    POSTULACION_HASTA: aLocal(eleccion?.postulacionHasta),
    VOTACION_INICIO: aLocal(eleccion?.votacionInicio),
    VOTACION_CIERRE: aLocal(eleccion?.votacionCierre),
    RECLAMACION_DIAS: eleccion?.reclamacionDias == null ? "" : String(eleccion.reclamacionDias),
    MOTIVO: "",
  })
  const set = <K extends keyof typeof v>(k: K, valor: (typeof v)[K]) => setV((p) => ({ ...p, [k]: valor }))
  const publicada = Boolean(eleccion && eleccion.etapa !== "PREPARACION")
  const votacion = v.METODO === "VOTACION"
  const num = (s: string) => (s === "" ? null : Number(s))

  const guardar = () => {
    setError(null)
    const cuerpo = {
      NOMBRE: v.NOMBRE,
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
    }
    const motivo = publicada ? `?motivo=${encodeURIComponent(v.MOTIVO)}` : ""
    m.mutate(
      { ruta: eleccion ? `/elecciones/${eleccion.id}${motivo}` : `/${proceso.id}/elecciones`, metodo: eleccion ? "put" : "post", cuerpo },
      { onSuccess: () => onHecho("Elección guardada."), onError: (e) => setError(getErrorMessage(e)) },
    )
  }

  const fecha = (k: "POSTULACION_DESDE" | "POSTULACION_HASTA" | "VOTACION_INICIO" | "VOTACION_CIERRE", etiqueta: string) => (
    <Field variant="outlined">
      <FieldLabel>{etiqueta}</FieldLabel>
      <Input type="datetime-local" value={v[k]} onChange={(e) => set(k, e.target.value)} />
    </Field>
  )

  return (
    <Marco titulo={eleccion ? `Elección: ${eleccion.nombre}` : "Agregar elección o selección"} abierto onCerrar={onCerrar} error={error} pie={
      <>
        <Button variant="outline" color="neutral" onClick={onCerrar}>Cancelar</Button>
        <Button disabled={m.isPending} onClick={guardar}>Guardar</Button>
      </>
    }>
      <Field variant="outlined">
        <FieldLabel>* Cargo, representación o cupo</FieldLabel>
        <Input value={v.NOMBRE} maxLength={100} onChange={(e) => set("NOMBRE", e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-4">
        <Field variant="outlined"><FieldLabel>Titulares</FieldLabel><Input inputMode="numeric" value={v.TITULARES} onChange={(e) => set("TITULARES", e.target.value.replace(/\D/g, ""))} /></Field>
        <Field variant="outlined"><FieldLabel>Suplentes</FieldLabel><Input inputMode="numeric" value={v.SUPLENTES} onChange={(e) => set("SUPLENTES", e.target.value.replace(/\D/g, ""))} /></Field>
        <Field variant="outlined"><FieldLabel>Ejercicio desde</FieldLabel><Input type="date" value={v.EJERCICIO_DESDE} onChange={(e) => set("EJERCICIO_DESDE", e.target.value)} /></Field>
        <Field variant="outlined"><FieldLabel>Ejercicio hasta</FieldLabel><Input type="date" value={v.EJERCICIO_HASTA} onChange={(e) => set("EJERCICIO_HASTA", e.target.value)} /></Field>
      </div>
      <Field variant="outlined">
        <FieldLabel>* Método</FieldLabel>
        <SelectOpciones
          disabled={publicada}
          value={v.METODO}
          onValueChange={(x) => set("METODO", x as typeof v.METODO)}
          opciones={[
            { value: "VOTACION", label: "Votación (secreta, una opción, con voto en blanco)" },
            { value: "SELECCION_MOTIVADA", label: "Selección motivada por responsable" },
            { value: "VALORACION_COMITE", label: "Valoración por comité (criterios ponderados)" },
          ]}
        />
      </Field>
      <Field><FieldLabel>* Pueden postularse</FieldLabel><Poblaciones valor={v.POBLACION_POSTULA} onCambio={(x) => set("POBLACION_POSTULA", x)} /></Field>
      {votacion && <Field><FieldLabel>* Votan</FieldLabel><Poblaciones valor={v.POBLACION_VOTA} onCambio={(x) => set("POBLACION_VOTA", x)} /></Field>}
      <Field variant="outlined">
        <FieldLabel>Cursos (acotan a los estudiantes; sin marcar, todos)</FieldLabel>
        <SelectOpciones
          multiple
          value={v.CURSOS}
          onValueChange={(x) => set("CURSOS", x)}
          opciones={(cursos.data ?? []).map((c) => ({ value: c, label: c }))}
        />
      </Field>
      <Field variant="outlined">
        <FieldLabel>Requisitos (uno por línea)</FieldLabel>
        <Textarea className={TEXTAREA_OUTLINED} value={v.REQUISITOS} onChange={(e) => set("REQUISITOS", e.target.value)} />
      </Field>
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={v.AUTOPOSTULACION} onCheckedChange={(c) => set("AUTOPOSTULACION", Boolean(c))} /> Autopostulación</label>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={v.POR_TERCEROS} onCheckedChange={(c) => set("POR_TERCEROS", Boolean(c))} /> Postulación por terceros</label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {fecha("POSTULACION_DESDE", "* Postulaciones desde")}
        {fecha("POSTULACION_HASTA", "* Postulaciones hasta")}
        {votacion && fecha("VOTACION_INICIO", "* Votación desde")}
        {votacion && fecha("VOTACION_CIERRE", "* Votación hasta")}
      </div>
      {votacion && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Field variant="outlined">
            <FieldLabel>* Jornada</FieldLabel>
            <SelectOpciones
              value={v.FK_JORNADA}
              onValueChange={(x) => set("FK_JORNADA", x)}
              opciones={[
                { value: "", label: "Elige" },
                ...(jornadas.data ?? []).map((j) => ({ value: String(j.id), label: j.nombre })),
              ]}
            />
          </Field>
          <Field variant="outlined"><FieldLabel>Umbral (%)</FieldLabel><Input inputMode="decimal" value={v.UMBRAL_PCT} onChange={(e) => set("UMBRAL_PCT", e.target.value)} /></Field>
          <Field variant="outlined"><FieldLabel>Participación mínima (%)</FieldLabel><Input inputMode="decimal" value={v.PARTICIPACION_MINIMA_PCT} onChange={(e) => set("PARTICIPACION_MINIMA_PCT", e.target.value)} /></Field>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field variant="outlined">
          <FieldLabel>Mecanismo ante empate o umbral</FieldLabel>
          <SelectOpciones
            value={v.MECANISMO_EMPATE}
            onValueChange={(x) => set("MECANISMO_EMPATE", x)}
            opciones={[
              { value: "DECISION", label: "Decisión documentada" },
              { value: "NUEVA_VOTACION", label: "Nueva votación" },
              { value: "SEGUNDA_VUELTA", label: "Segunda vuelta" },
            ]}
          />
        </Field>
        <Field variant="outlined">
          <FieldLabel>Días para reclamar (vacío: sin reclamaciones)</FieldLabel>
          <Input inputMode="numeric" value={v.RECLAMACION_DIAS} onChange={(e) => set("RECLAMACION_DIAS", e.target.value.replace(/\D/g, ""))} />
        </Field>
      </div>
      {publicada && (
        <Field variant="outlined">
          <FieldLabel>* Motivo del cambio (crea una nueva versión de la convocatoria)</FieldLabel>
          <Input value={v.MOTIVO} onChange={(e) => set("MOTIVO", e.target.value)} />
        </Field>
      )}
    </Marco>
  )
}
