import { useRef, useState } from "react"
import type { ReactNode } from "react"
import { z } from "zod"

import { CampoArchivo } from "@/components/campo-archivo"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ControlPointIcon, DotsThreeVerticalIcon, PaperclipIcon, PencilIcon, TrashIcon, XIcon } from "@/components/ui/icons"
import { isFieldInvalid, useAppForm } from "@/lib/forms"
import { fileTooLarge, maxLength, required } from "@/lib/forms/messages"
import { DialogoPublicar } from "@/features/comunicaciones/procesos/components/dialogo-publicar"
import { DialogoEliminarEleccion } from "@/features/comunicaciones/procesos/components/dialogo-eliminar-proceso"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SelectOpciones } from "@/components/select-opciones"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api-client"
import {
  ETAPAS_CRONOGRAMA,
  ETAPA_CRONOGRAMA_LABEL,
  FUNCION_LABEL,
  fechaCorta,
  useGuardarProceso,
  POBLACION_LABEL,
  aIso,
  aLocal,
  useAccionProceso,
  useCursosQuery,
  useJornadasQuery,
  usePersonasQuery,
} from "@/features/comunicaciones/procesos/api/procesos"
import type { ArchivoProceso, EleccionProceso, EtapaCronograma, Funcion, Proceso } from "@/features/comunicaciones/procesos/api/procesos"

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

function procesoSchema({ publicado, conReglamento }: { publicado: boolean; conReglamento: boolean }) {
  return z.object({
    nombre: z.string().trim().min(1, required("El nombre")).max(150, maxLength(150, "El nombre")),
    objeto: z.string().trim().min(1, required("El objeto")).max(500, maxLength(500, "El objeto")),
    establecimiento: z.string(),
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
 * M.4.PRO.1 (Guía 9.2). Reglamento (archivo, obligatorio), soportes (hasta 5), cronograma por etapa y las
 * elecciones del proceso. Publicado, un cambio crea versión de la convocatoria y exige motivo.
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

  const publicado = Boolean(proceso?.publicadoEn)
  const reglamentoActual = proceso?.reglamentoArchivo ?? null
  const totalSoportes = soportesConservados.length + soportesNuevos.length
  const fechasIniciales = { ...FECHAS_VACIAS }
  for (const etapa of ETAPAS_CRONOGRAMA) fechasIniciales[etapa] = proceso?.cronograma?.[etapa] ?? ""

  const schema = procesoSchema({ publicado, conReglamento: reglamentoActual !== null })
  const form = useAppForm({
    defaultValues: {
      nombre: proceso?.nombre ?? "",
      objeto: proceso?.objeto ?? "",
      establecimiento: proceso?.establecimientoNombre ?? "Su establecimiento educativo",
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
            <form.AppField name="nombre">{(f) => <f.TextField label="Nombre" required maxLength={150} />}</form.AppField>
            <form.AppField name="establecimiento">
              {(f) => (
                <f.TextField
                  label="Establecimiento"
                  required
                  readOnly
                  disabled
                  description={proceso ? undefined : "Se asigna el establecimiento de su sesión."}
                />
              )}
            </form.AppField>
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
                disabled={totalSoportes >= MAX_SOPORTES}
                error={errorSoportes ?? undefined}
                descripcion={`Hasta ${MAX_SOPORTES} archivos de ${MAX_ARCHIVO_MB} MB cada uno (${totalSoportes} de ${MAX_SOPORTES}).`}
              />
              {totalSoportes > 0 && (
                <ul className="flex flex-col gap-1 text-sm">
                  {soportesConservados.map((s) => (
                    <ArchivoItem
                      key={`g-${s.id}`}
                      nombre={s.nombre ?? `Archivo ${s.id}`}
                      onQuitar={() => setSoportesConservados((prev) => prev.filter((x) => x.id !== s.id))}
                    />
                  ))}
                  {soportesNuevos.map((archivo, i) => (
                    <ArchivoItem
                      key={`n-${i}-${archivo.name}`}
                      nombre={archivo.name}
                      onQuitar={() => setSoportesNuevos((prev) => prev.filter((_, j) => j !== i))}
                    />
                  ))}
                </ul>
              )}
            </div>
            <fieldset className="flex flex-col gap-3 sm:col-span-2">
              <legend className="mb-1 text-sm font-medium">Cronograma</legend>
              <p className="text-xs text-muted-foreground">Indique solo las fechas de las etapas que use el proceso.</p>
              <div className="grid gap-x-4 gap-y-5 sm:grid-cols-4">
                {ETAPAS_CRONOGRAMA.map((etapa) => (
                  <form.AppField key={etapa} name={`fechas.${etapa}`}>
                    {(f) => <f.DateField id={`proceso-fecha-${etapa}`} label={ETAPA_CRONOGRAMA_LABEL[etapa]} mode="date" />}
                  </form.AppField>
                ))}
              </div>
            </fieldset>
            {publicado && proceso && (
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
          />
          <DialogFooter className="items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">Los campos marcados con <span className="text-red">*</span> son obligatorios</p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" color="neutral" disabled={guardar.isPending} onClick={onCerrar}>
                <XIcon data-icon="inline-start" />
                Cancelar
              </Button>
              {publicado ? (
                <Button type="submit" form={FORM_PROCESO} disabled={guardar.isPending}>Guardar cambios</Button>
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
  if (!proceso) return "Versión 1 al publicar la convocatoria."
  const actual = proceso.reglamentoArchivo ? `Actual: ${proceso.reglamentoArchivo.nombre ?? "reglamento"} · ` : ""
  const version = proceso.publicadoEn
    ? `versión ${proceso.version}, publicada el ${fechaCorta(proceso.publicadoEn)}`
    : "versión 1 al publicar"
  const texto = `${actual}${version}.`
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

function ArchivoItem({ nombre, onQuitar }: { nombre: string; onQuitar: () => void }) {
  return (
    <li className="flex items-center gap-2">
      <PaperclipIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 flex-1 truncate" title={nombre}>{nombre}</span>
      <Button type="button" variant="ghost" color="neutral" size="icon-sm" aria-label={`Quitar ${nombre}`} onClick={onQuitar}>
        <XIcon />
      </Button>
    </li>
  )
}

/**
 * Elecciones o selecciones del proceso (M.4.PRO.1): nombre · método · titulares y suplentes, con ⁞ para
 * modificar o eliminar (los diálogos de siempre). En un proceso nuevo se agregan tras guardar el borrador.
 */
function EleccionesDelProceso({ proceso, onAgregar, onModificar, onEliminar }: {
  proceso?: Proceso
  onAgregar: () => void
  onModificar: (e: EleccionProceso) => void
  onEliminar: (e: EleccionProceso) => void
}) {
  const elecciones = proceso?.elecciones ?? []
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
      ) : elecciones.length === 0 ? (
        <p className="text-xs text-muted-foreground">Aún no hay elecciones ni selecciones.</p>
      ) : (
        <ul className="divide-y rounded-md border text-sm">
          {elecciones.map((e) => (
            <li key={e.id} className="flex items-center gap-2 px-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="font-medium">{e.nombre}</span>
                <span className="text-muted-foreground">
                  {" · "}
                  {e.metodo === "VOTACION" ? "Votación" : "Selección motivada"}
                  {" · "}
                  {e.titulares} {e.titulares === 1 ? "titular" : "titulares"}, {e.suplentes} {e.suplentes === 1 ? "suplente" : "suplentes"}
                </span>
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" color="muted" size="icon-sm" aria-label={`Acciones de ${e.nombre}`} />}>
                  <DotsThreeVerticalIcon />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem disabled={!["PREPARACION", "POSTULACIONES"].includes(e.etapa)} onClick={() => onModificar(e)}>
                    <PencilIcon className="size-[15px]" />
                    Modificar
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" disabled={e.etapa !== "PREPARACION"} onClick={() => onEliminar(e)}>
                    <TrashIcon className="size-[15px]" />
                    Eliminar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}
    </div>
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
 * M.4.PRO.2. Solo se ofrece lo implementado: candidaturas individuales, voto secreto de una opción y
 * sin puesto de votación. Valoración por comité y voto nominal no aparecen porque aún no existen.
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
