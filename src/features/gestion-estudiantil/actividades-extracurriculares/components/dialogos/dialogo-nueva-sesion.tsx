import { useMemo, useState } from "react"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"

import { DatePicker } from "@/components/date-picker"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { FloppyDiskIcon, ListChecksIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"

import { DialogoOperacionShell } from "@/features/gestion-estudiantil/commons/components/dialogo-operacion-shell"
import { SoportesUpload } from "@/features/gestion-estudiantil/commons/components/soportes-upload"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { useEstadoDialogo } from "@/features/gestion-estudiantil/commons/hooks/use-estado-dialogo"
import { enfocarPrimerError } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import {
  useCorregirSesion,
  useRegistrarSesion,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/api/mutations/actividades"
import {
  useParticipantesQuery,
  useSesionQuery,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/api/query/use-actividades-query"
import type { ActividadDetalle, SesionVista } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import {
  horasPropias,
  participantesDeSesion,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/utils/sesion"
import {
  dateAFechaIso,
  fechaIsoADate,
  formatHoras,
  numeroDecimal,
  unDecimal,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/utils/formatos-actividad"

const OBSERVACION_MAX = 1000
const DURACION_MIN = 0.5
const DURACION_MAX = 12
const MAX_PARTICIPANTES = 1000

interface Props {
  actividad: ActividadDetalle
  servicioSocial: boolean
  onClose: () => void
}

// Sin filtro por estado: al terminar la actividad los Inscritos figuran como Finalizó y siguen siendo asistentes válidos.
const PARTICIPANTES_SESION = { pageIndex: 0, pageSize: MAX_PARTICIPANTES }

type Campo = "fecha" | "duracion" | "horas" | "soporte"

/**
 * Corregir una sesión (Regla 3): el mismo formulario con sus valores. Espera la sesión y los participantes porque
 * los asistentes viajan como lista completa: con datos a medias se perderían al guardar.
 */
export function DialogoCorregirSesion({ sesionId, ...props }: Props & { sesionId: number }) {
  const sesion = useSesionQuery(sesionId)
  const participantes = useParticipantesQuery(props.actividad.id, PARTICIPANTES_SESION)
  // Se fija al abrir: una recarga en segundo plano no debe volver a montar el formulario y borrar lo escrito.
  const [abierta, setAbierta] = useState<SesionVista | null>(null)
  if (!abierta && sesion.data && participantes.data && !sesion.isFetching && !participantes.isFetching) setAbierta(sesion.data)
  if (abierta) return <DialogoNuevaSesion {...props} sesion={abierta} />
  return (
    <DialogoOperacionShell
      sinCampos
      titulo={`Corregir sesión — ${props.actividad.nombre}`}
      className="sm:max-w-2xl"
      onClose={props.onClose}
      error={sesion.error ?? participantes.error}
      pending={false}
      cancelarLabel="Cerrar"
      confirmar={{ label: "Guardar", icon: <FloppyDiskIcon data-icon="inline-start" />, onClick: () => {}, disabled: true }}
    >
      {!sesion.isError && !participantes.isError && <Skeleton className="h-64" />}
    </DialogoOperacionShell>
  )
}

/**
 * Nueva sesión (G.5.ACT.SES.1-3): Fecha, Duración, Asistentes (Inscritos, todos marcados de entrada), Horas por
 * asistente en Servicio social, Observación y Soporte (obligatorio con entidad externa). Con `sesion`, la corrige.
 */
export function DialogoNuevaSesion({ actividad: a, servicioSocial, onClose, sesion }: Props & { sesion?: SesionVista }) {
  const { notify } = useNotify()
  const s = useEstadoDialogo()
  const inicio = fechaIsoADate(a.fecha_inicio)
  const fin = fechaIsoADate(a.fecha_fin)
  const hoy = useMemo(() => {
    const t = new Date()
    return new Date(t.getFullYear(), t.getMonth(), t.getDate())
  }, [])
  const maxFecha = fin && fin < hoy ? fin : hoy
  const exigeSoporte = Boolean(a.entidad_externa)
  const tieneSoporte = sesion?.fk_tarchivo_soporte != null

  const participantes = useParticipantesQuery(a.id, PARTICIPANTES_SESION)
  const participantesDe = () => participantesDeSesion(participantes.data?.rows ?? [], sesion?.asistentes)
  // Al corregir, quien se inscriba mientras el diálogo está abierto no debe entrar marcado como asistente.
  const [alAbrir] = useState(participantesDe)
  const inscritos = sesion ? alAbrir : participantesDe()

  const [fecha, setFecha] = useState<Date | undefined>(() =>
    sesion ? fechaIsoADate(sesion.fecha) : inicio && hoy < inicio ? undefined : maxFecha,
  )
  const [duracion, setDuracion] = useState(sesion ? formatHoras(sesion.duracion_horas) : "1,0")
  const [quitados, setQuitados] = useState<Set<number>>(() => {
    if (!sesion) return new Set()
    const asistieron = new Set(sesion.asistentes.map((x) => x.participante))
    return new Set(inscritos.filter((p) => !asistieron.has(p.id)).map((p) => p.id))
  })
  const [horasPorAsistente, setHorasPorAsistente] = useState<Record<number, string>>(() => (sesion ? horasPropias(sesion) : {}))
  const [observacion, setObservacion] = useState(sesion?.observacion ?? "")
  const [soporte, setSoporte] = useState<File[]>([])
  const [subiendo, setSubiendo] = useState(false)

  // «Guardar sin cambios = deshabilitado» (CLAUDE.md §13): la fecha de hoy, 1,0 h y todos marcados son los valores
  // por defecto y no cuentan; con cambios, «Cancelar» vuelve a ellos.
  const valores = () =>
    JSON.stringify({
      fecha: fecha ? dateAFechaIso(fecha) : "",
      duracion,
      quitados: [...quitados].sort((x, y) => x - y),
      horasPorAsistente,
      observacion,
      soporte: soporte.map((f) => `${f.name}:${f.size}`),
    })
  const [inicial] = useState(valores)
  const hayCambios = valores() !== inicial
  const deshacer = () => {
    const v = JSON.parse(inicial) as {
      fecha: string
      duracion: string
      quitados: number[]
      horasPorAsistente: Record<number, string>
      observacion: string
    }
    setFecha(fechaIsoADate(v.fecha || undefined))
    setDuracion(v.duracion)
    setQuitados(new Set(v.quitados))
    setHorasPorAsistente(v.horasPorAsistente)
    setObservacion(v.observacion)
    setSoporte([])
    s.setIntento(false)
    s.setError(null)
  }
  const marcados = inscritos.filter((p) => !quitados.has(p.id))
  const todosMarcados = inscritos.length > 0 && marcados.length === inscritos.length

  const duracionNum = numeroDecimal(duracion)
  const duracionValida = duracionNum != null && duracionNum >= DURACION_MIN && duracionNum <= DURACION_MAX && unDecimal(duracionNum)
  const textoHoras = (id: number) => horasPorAsistente[id] ?? duracion
  const horasValidas = (id: number) => {
    const n = numeroDecimal(textoHoras(id))
    return n != null && n >= DURACION_MIN && unDecimal(n) && (duracionNum == null || n <= duracionNum)
  }

  const errores: Partial<Record<Campo, string>> = {}
  if (!fecha) errores.fecha = "La fecha es obligatoria."
  if (!duracionValida) errores.duracion = "La duración debe estar entre 0,5 y 12 horas, con un decimal."
  if (servicioSocial && duracionValida && marcados.some((p) => !horasValidas(p.id)))
    errores.horas = `Las horas de cada asistente van desde 0,5 hasta la duración de la sesión (${formatHoras(duracionNum)} h), con un decimal.`
  if (exigeSoporte && !tieneSoporte && soporte.length === 0) errores.soporte = "Adjunte el soporte de la sesión: la actividad tiene entidad externa."
  const error = (c: Campo) => (s.intento ? errores[c] : undefined)

  const registrar = useRegistrarSesion({
    mutationConfig: {
      onSuccess: (r) => {
        notify(
          r.queued
            ? QUEUED_MESSAGE
            : servicioSocial
            ? `Sesión guardada; se sumaron las horas de ${r.asistentes} ${r.asistentes === 1 ? "estudiante" : "estudiantes"} a su servicio social.`
            : "Sesión guardada.",
          { variant: "success" },
        )
        onClose()
      },
      onError: (e: Error) => s.setError(e),
    },
  })
  const corregir = useCorregirSesion({
    mutationConfig: {
      onSuccess: (r) => {
        notify(r.queued ? QUEUED_MESSAGE : "Sesión corregida.", { variant: "success" })
        onClose()
      },
      onError: (e: Error) => s.setError(e),
    },
  })
  const mut = sesion ? corregir : registrar

  const guardar = async () => {
    s.setIntento(true)
    s.setError(null)
    if (Object.keys(errores).length > 0) {
      enfocarPrimerError()
      return
    }
    try {
      // El soporte se sube al enviar, encadenado con la sesión (también desde la cola).
      const archivo = soporte[0] ?? null
      mut.mutate({
        id: sesion?.id ?? a.id,
        FECHA: dateAFechaIso(fecha!),
        DURACION_HORAS: duracionNum!,
        OBSERVACION: observacion,
        FK_ARCHIVO_SOPORTE: archivo,
        ASISTENTES: marcados.map((p) => ({
          participante: p.id,
          horas: servicioSocial ? numeroDecimal(textoHoras(p.id)) : null,
        })),
      })
    } catch (e) {
      s.setError(e)
    } finally {
      setSubiendo(false)
    }
  }

  const alternarTodos = () => setQuitados(todosMarcados ? new Set(inscritos.map((p) => p.id)) : new Set())
  const alternar = (id: number) =>
    setQuitados((q) => {
      const n = new Set(q)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  return (
    <DialogoOperacionShell
      titulo={`${sesion ? "Corregir sesión" : "Nueva sesión"} — ${a.nombre}${servicioSocial ? " (Servicio social)" : ""}`}
      resumen={
        a.entidad_externa ? (
          <span className="text-sm">
            Entidad externa: {a.entidad_externa}
            {a.supervisor_externo ? ` · Supervisor: ${a.supervisor_externo}` : ""}
          </span>
        ) : undefined
      }
      className="sm:max-w-2xl"
      onClose={onClose}
      error={s.error}
      pending={mut.isPending || subiendo}
      cancelarLabel={hayCambios ? "Cancelar" : "Cerrar"}
      onCancelar={hayCambios ? deshacer : undefined}
      confirmar={{ label: "Guardar", icon: <FloppyDiskIcon data-icon="inline-start" />, onClick: guardar, disabled: !hayCambios }}
    >
      <div className="max-h-[60vh] overflow-y-auto">
        <div className="grid grid-cols-1 gap-4 p-1 sm:grid-cols-2">
          <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={Boolean(error("fecha")) || undefined}>
            <FieldLabel htmlFor="sesion-fecha">Fecha*</FieldLabel>
            <DatePicker
              id="sesion-fecha"
              value={fecha}
              minDate={inicio}
              maxDate={maxFecha}
              aria-invalid={Boolean(error("fecha")) || undefined}
              onChange={setFecha}
            />
            {error("fecha") && <FieldError>{error("fecha")}</FieldError>}
          </Field>
          <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={Boolean(error("duracion")) || undefined}>
            <FieldLabel htmlFor="sesion-duracion">Duración (horas)*</FieldLabel>
            <Input placeholder="Agregar"
              id="sesion-duracion"
              inputMode="decimal"
              value={duracion}
              aria-invalid={Boolean(error("duracion")) || undefined}
              onChange={(e) => setDuracion(e.target.value.replace(/[^\d.,]/g, ""))}
            />
            {error("duracion") && <FieldError>{error("duracion")}</FieldError>}
          </Field>

          <fieldset className="flex flex-col gap-2 sm:col-span-2" data-invalid={Boolean(error("horas")) || undefined}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="text-sm">
                <strong className="font-semibold">Asistentes</strong>{" "}
                <span className="text-muted-foreground">
                  {inscritos.length} {inscritos.length === 1 ? "inscrito" : "inscritos"} · {marcados.length}{" "}
                  {marcados.length === 1 ? "marcado" : "marcados"}
                </span>
              </legend>
              <Button type="button" size="sm" variant="outline" color="neutral" disabled={inscritos.length === 0} onClick={alternarTodos}>
                <ListChecksIcon data-icon="inline-start" />
                {todosMarcados ? "Quitar todos" : "Marcar todos"}
              </Button>
            </div>
            {inscritos.length === 0 && (
              <p className="text-sm text-muted-foreground">
                {participantes.isPending ? "Cargando participantes…" : "La actividad no tiene participantes inscritos."}
              </p>
            )}
            <ul className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
              {inscritos.map((p) => {
                const marcado = !quitados.has(p.id)
                const horasMal = servicioSocial && marcado && duracionValida && !horasValidas(p.id)
                return (
                  <li key={p.id} className="flex items-center gap-2">
                    <label className="flex min-w-0 flex-1 items-center gap-2 text-sm">
                      <Checkbox checked={marcado} onCheckedChange={() => alternar(p.id)} />
                      <span className="truncate" title={p.estudiante_nombre}>
                        {p.estudiante_nombre}
                        {p.grado_grupo && ` · ${p.grado_grupo}`}
                        {p.retirado && " · Retirado"}
                      </span>
                    </label>
                    {servicioSocial && marcado && (
                      // Campo con recuadro de 40 px como el resto del proyecto (no el subrayado), con la unidad adentro.
                      <div className="relative w-20 shrink-0">
                        <Input placeholder="Agregar"
                          variant="outlined"
                          aria-label={`Horas de ${p.estudiante_nombre}`}
                          className="pr-7 text-right tabular-nums"
                          inputMode="decimal"
                          value={textoHoras(p.id)}
                          aria-invalid={horasMal || undefined}
                          onChange={(e) =>
                            setHorasPorAsistente((h) => ({ ...h, [p.id]: e.target.value.replace(/[^\d.,]/g, "") }))
                          }
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground"
                        >
                          h
                        </span>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
            {servicioSocial && (
              <p className="text-xs text-muted-foreground">Las horas de cada asistente se suman a su servicio social.</p>
            )}
            {error("horas") && <FieldError>{error("horas")}</FieldError>}
          </fieldset>

          <div className="sm:col-span-2">
            <TextoLargo
              id="sesion-observacion"
              label="Observación"
              rows={3}
              max={OBSERVACION_MAX}
              value={observacion}
              onChange={setObservacion}
            />
          </div>

          {(exigeSoporte || servicioSocial) && (
            <div className="flex flex-col gap-1 sm:col-span-2" data-invalid={Boolean(error("soporte")) || undefined}>
              <span className="text-sm">Soporte{exigeSoporte && !tieneSoporte ? "*" : ""}</span>
              <SoportesUpload label="Soporte de la sesión" archivos={soporte} onChange={setSoporte} max={1} />
              {error("soporte") ? (
                <FieldError>{error("soporte")}</FieldError>
              ) : (
                <FieldDescription>
                  {tieneSoporte && "La sesión ya tiene un soporte; cargue otro solo para reemplazarlo. "}
                  Reporte firmado por el supervisor externo. PDF o imagen, máximo 10 MB.
                </FieldDescription>
              )}
            </div>
          )}
        </div>
      </div>
    </DialogoOperacionShell>
  )
}
