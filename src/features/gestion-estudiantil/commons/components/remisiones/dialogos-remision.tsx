import { useCallback, useState } from "react"
import { useQueryClient, type QueryKey } from "@tanstack/react-query"

import { DatePicker } from "@/components/date-picker"
import { useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Button } from "@/components/ui/button"
import { ChatTextIcon, ControlPointIcon, FloppyDiskIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { MarcoOpciones } from "@/components/marco-opciones"
import { parseDateValue } from "@/lib/date-value"

import { useAuth } from "@/features/auth/hooks/use-auth"
import { BotonQuitar } from "@/features/gestion-estudiantil/commons/components/boton-quitar"
import { DialogoOperacionShell } from "@/features/gestion-estudiantil/commons/components/dialogo-operacion-shell"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { useEstadoDialogo } from "@/features/gestion-estudiantil/commons/hooks/use-estado-dialogo"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { enfocarPrimerError } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import { CampoFecha } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/campo-fecha"
import { fechaParaBackend } from "@/features/gestion-estudiantil/prevencion/utils/formularios"
import {
  GESTION_REMISION_MAX,
  RECORDATORIOS_MAX,
  RESPUESTA_REMISION_MAX,
  RUTA_TEXTO_MAX,
  errorRecordatorios,
  validarGestionRemision,
  validarRespuestaRemision,
  type ValoresGestionRemision,
} from "@/features/gestion-estudiantil/prevencion/utils/formularios-gestion"
// Remisión externa común (V669): se reutilizan las mutaciones de Reintegración, que ya la gestionan.
import {
  useCambiarRecordatorios,
  useRegistrarGestion,
  useResponderRemision,
} from "@/features/gestion-estudiantil/reintegracion/api/mutations/remisiones"
import { useRemisionExternaQuery } from "@/features/gestion-estudiantil/reintegracion/api/query/use-remisiones-query"
import type { RemisionExternaDetalle } from "@/features/gestion-estudiantil/reintegracion/api/types"

/**
 * Lo que muestran los modales de una remisión externa (Prevención G.8.GAL.8, Reintegración G.9.REM.4-5).
 * Con `estudiante_nombre` el título lo lleva tras la entidad; sin él, solo la entidad.
 */
export interface ResumenRemision {
  id: number
  entidad_nombre: string
  estudiante_nombre?: string | null
  fecha_remision: string | null
  fecha_esperada: string | null
  estado_etiqueta: string
  vencida: boolean
}

interface PropsDialogo {
  remision: ResumenRemision
  onClose: () => void
  /** Clave de otro módulo que también cambia con la gestión (las mutaciones ya invalidan Reintegración). */
  invalidar?: QueryKey
}

function ResumenDeRemision({ r }: { r: ResumenRemision }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      Fecha de remisión {formatFecha(r.fecha_remision) || "—"} · Fecha esperada actual {formatFecha(r.fecha_esperada) || "—"}
      <Badge variant="soft" color="info">
        <span>{r.estado_etiqueta}</span>
      </Badge>
      {r.vencida && (
        <Badge variant="soft" color="destructive">
          <span>Respuesta pendiente — plazo vencido</span>
        </Badge>
      )}
    </span>
  )
}

const tituloDe = (accion: string, r: ResumenRemision) =>
  `${accion} — ${r.entidad_nombre}${r.estudiante_nombre ? ` · ${r.estudiante_nombre}` : ""}`

/** Las mutaciones de Reintegración invalidan su módulo; `invalidar` suma el de quien lo usa. */
function useAlTerminar(mensaje: string, onClose: () => void, setError: (e: unknown) => void, invalidar?: QueryKey) {
  const { notify } = useNotify()
  const queryClient = useQueryClient()
  return {
    onSuccess: () => {
      if (invalidar) queryClient.invalidateQueries({ queryKey: invalidar })
      notify(mensaje, { variant: "success" })
      onClose()
    },
    onError: (e: Error) => setError(e),
  }
}

/** Registrar gestión (§10.4): sin detalle clínico; puede fijar una nueva fecha esperada con motivo. */
export function DialogoGestionRemision({ remision: r, onClose, invalidar }: PropsDialogo) {
  const s = useEstadoDialogo()
  const { user } = useAuth()
  const [v, setV] = useState<ValoresGestionRemision>(() => ({
    fecha: new Date(),
    descripcion: "",
    ajusta: false,
    nuevaFecha: undefined,
    motivoAjuste: "",
  }))
  const set = useCallback((p: Partial<ValoresGestionRemision>) => setV((prev) => ({ ...prev, ...p })), [])
  const errores = validarGestionRemision(v, r.fecha_remision)
  const err = (k: keyof ValoresGestionRemision) => (s.intento ? errores[k] : undefined)
  const mut = useRegistrarGestion({ mutationConfig: useAlTerminar("Gestión registrada.", onClose, s.setError, invalidar) })
  const manana = new Date()
  manana.setDate(manana.getDate() + 1)

  return (
    <DialogoOperacionShell
      titulo={tituloDe("Registrar gestión", r)}
      resumen={<ResumenDeRemision r={r} />}
      onClose={onClose}
      error={s.error}
      pending={mut.isPending}
      className="sm:max-w-2xl"
      confirmar={{
        label: "Registrar gestión",
        icon: <FloppyDiskIcon data-icon="inline-start" />,
        onClick: () => {
          s.setIntento(true)
          s.setError(null)
          if (Object.keys(errores).length > 0 || !v.fecha) return enfocarPrimerError()
          mut.mutate({
            id: r.id,
            FECHA: fechaParaBackend(v.fecha),
            DESCRIPCION: v.descripcion.trim(),
            NUEVA_FECHA: v.ajusta && v.nuevaFecha ? fechaParaBackend(v.nuevaFecha) : null,
            MOTIVO_AJUSTE: v.ajusta ? v.motivoAjuste.trim() : null,
          })
        },
      }}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <CampoFecha id="gestion-remision-fecha" label="Fecha" required value={v.fecha} error={err("fecha")} onChange={(fecha) => set({ fecha })} />
          <p className="text-xs text-muted-foreground">No posterior a hoy ni anterior a la fecha de la remisión.</p>
        </div>
        <Field orientation="vertical" variant="outlined" className="gap-2">
          <FieldLabel htmlFor="gestion-remision-registrada-por">Registrado por</FieldLabel>
          <Input placeholder="Agregar" id="gestion-remision-registrada-por" value={user?.name ?? ""} readOnly disabled />
        </Field>
        <div className="sm:col-span-2">
          <TextoLargo
            id="gestion-remision-descripcion"
            label="Descripción"
            required
            rows={3}
            max={GESTION_REMISION_MAX}
            value={v.descripcion}
            error={err("descripcion")}
            descripcion="De 10 a 2000 caracteres; sin detalle clínico."
            onChange={(descripcion) => set({ descripcion })}
          />
        </div>
        <MarcoOpciones id="gestion-remision-ajusta" label="Fijar nueva fecha esperada">
          <label className="flex w-fit cursor-pointer items-center gap-2">
            <Switch
              size="sm"
              round
              aria-labelledby="gestion-remision-ajusta-label"
              checked={v.ajusta}
              onCheckedChange={(ajusta) => set({ ajusta })}
            />
            <span className={v.ajusta ? undefined : "text-muted-foreground"}>{v.ajusta ? "Sí" : "No"}</span>
          </label>
        </MarcoOpciones>
        {v.ajusta && (
          <>
            <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={Boolean(err("nuevaFecha")) || undefined}>
              <FieldLabel htmlFor="gestion-remision-nueva">Nueva fecha esperada*</FieldLabel>
              <DatePicker
                id="gestion-remision-nueva"
                value={v.nuevaFecha}
                minDate={manana}
                aria-invalid={Boolean(err("nuevaFecha")) || undefined}
                onChange={(nuevaFecha) => set({ nuevaFecha })}
              />
              {err("nuevaFecha") ? <FieldError>{err("nuevaFecha")}</FieldError> : <FieldDescription>Posterior a hoy.</FieldDescription>}
            </Field>
            <div className="sm:col-span-2">
              <TextoLargo
                id="gestion-remision-ajuste"
                label="Motivo del ajuste"
                required
                rows={2}
                max={RUTA_TEXTO_MAX}
                value={v.motivoAjuste}
                error={err("motivoAjuste")}
                descripcion="De 10 a 1000 caracteres; queda con el historial de la fecha esperada."
                onChange={(motivoAjuste) => set({ motivoAjuste })}
              />
            </div>
          </>
        )}
      </div>
    </DialogoOperacionShell>
  )
}

/** Cambiar recordatorios (§10.4): agrega, cambia o quita los pendientes mientras la remisión siga Enviada. */
export function DialogoRecordatoriosRemision(props: PropsDialogo) {
  const { remision: r, onClose } = props
  const q = useRemisionExternaQuery(r.id)
  if (q.data) return <FormularioRecordatorios {...props} recordatorios={q.data.recordatorios} puedeCambiar={q.data.banderas.puede_cambiar_recordatorios} />
  return (
    <DialogoOperacionShell
      titulo={tituloDe("Recordatorios", r)}
      resumen={<ResumenDeRemision r={r} />}
      onClose={onClose}
      error={q.error}
      pending={false}
      sinCampos
      confirmar={{ label: "Guardar", icon: <FloppyDiskIcon data-icon="inline-start" />, disabled: true, onClick: () => {} }}
    >
      {q.isPending && <Skeleton className="h-24" />}
    </DialogoOperacionShell>
  )
}

interface FilaRecordatorio {
  key: string
  fecha: Date | undefined
}

function FormularioRecordatorios({
  remision: r,
  onClose,
  invalidar,
  recordatorios,
  puedeCambiar,
}: PropsDialogo & { recordatorios: RemisionExternaDetalle["recordatorios"]; puedeCambiar: boolean }) {
  const s = useEstadoDialogo()
  // Los ya avisados no se tocan, pero cuentan para el máximo de cinco (V666).
  const avisados = recordatorios.filter((x) => x.estado !== "PENDIENTE")
  const guardadas = recordatorios.filter((x) => x.estado === "PENDIENTE").map((x) => x.fecha.slice(0, 10))
  const [filas, setFilas] = useState<FilaRecordatorio[]>(() => guardadas.map((f) => ({ key: f, fecha: parseDateValue(f) })))
  const maximo = RECORDATORIOS_MAX - avisados.length
  const fechas = filas.map((f) => f.fecha)
  const enviadas = fechas.filter((d): d is Date => d != null).map(fechaParaBackend)
  const sinCambios = filas.length === guardadas.length && enviadas.length === guardadas.length && guardadas.every((f) => enviadas.includes(f))
  const repiteAvisado = avisados.some((x) => enviadas.includes(x.fecha.slice(0, 10)))
  const error = errorRecordatorios(fechas, new Date()) ?? (repiteAvisado ? "Esa fecha ya se avisó: elija otra." : undefined)
  const mut = useCambiarRecordatorios({ mutationConfig: useAlTerminar("Recordatorios guardados.", onClose, s.setError, invalidar) })
  const manana = new Date()
  manana.setDate(manana.getDate() + 1)

  return (
    <DialogoOperacionShell
      titulo={tituloDe("Recordatorios", r)}
      resumen={<ResumenDeRemision r={r} />}
      onClose={onClose}
      error={s.error}
      pending={mut.isPending}
      sinCampos
      confirmar={{
        label: "Guardar",
        icon: <FloppyDiskIcon data-icon="inline-start" />,
        disabled: !puedeCambiar || sinCambios,
        onClick: () => {
          s.setIntento(true)
          s.setError(null)
          if (error) return enfocarPrimerError()
          mut.mutate({ id: r.id, FECHAS: enviadas })
        },
      }}
    >
      <div className="flex flex-col gap-3" data-invalid={Boolean(s.intento && error) || undefined}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            Hasta {RECORDATORIOS_MAX} fechas. Cada una avisa una sola vez, ese día, mientras la remisión siga Enviada.
          </p>
          <Button
            size="sm"
            type="button"
            variant="outline"
            color="neutral"
            disabled={!puedeCambiar || filas.length >= maximo}
            onClick={() => setFilas([...filas, { key: crypto.randomUUID(), fecha: undefined }])}
          >
            <ControlPointIcon data-icon="inline-start" />
            Agregar recordatorio
          </Button>
        </div>
        {avisados.map((x) => (
          <p key={x.id} className="text-sm text-muted-foreground">
            {formatFecha(x.fecha)} · {x.estado === "AVISADO" ? "Ya avisado" : "Cancelado"}
          </p>
        ))}
        {recordatorios.length === 0 && filas.length === 0 && (
          <p className="text-sm text-muted-foreground">La remisión no tiene recordatorios.</p>
        )}
        {filas.map((f, i) => (
          <div key={f.key} className="flex items-end gap-2">
            <Field orientation="vertical" variant="outlined" className="flex-1 gap-2">
              <FieldLabel htmlFor={`recordatorio-${f.key}`}>Fecha del recordatorio {i + 1}</FieldLabel>
              <DatePicker
                id={`recordatorio-${f.key}`}
                value={f.fecha}
                minDate={manana}
                disabled={!puedeCambiar}
                aria-invalid={Boolean(s.intento && error) || undefined}
                onChange={(fecha) => setFilas(filas.map((x) => (x.key === f.key ? { ...x, fecha } : x)))}
              />
            </Field>
            {puedeCambiar && (
              <BotonQuitar label={`Quitar el recordatorio ${i + 1}`} onClick={() => setFilas(filas.filter((x) => x.key !== f.key))} />
            )}
          </div>
        ))}
        {s.intento && error && <FieldError>{error}</FieldError>}
      </div>
    </DialogoOperacionShell>
  )
}

/** Registrar respuesta: deja la remisión Respondida (Regla 46) y cancela los recordatorios pendientes. */
export function DialogoRespuestaRemision({ remision: r, onClose, invalidar }: PropsDialogo) {
  const s = useEstadoDialogo()
  const [fecha, setFecha] = useState<Date | undefined>(() => new Date())
  const [respuesta, setRespuesta] = useState("")
  const errores = validarRespuestaRemision({ fecha, respuesta }, r.fecha_remision)
  const mut = useResponderRemision({ mutationConfig: useAlTerminar("Respuesta registrada.", onClose, s.setError, invalidar) })

  return (
    <DialogoOperacionShell
      titulo={tituloDe("Registrar respuesta", r)}
      resumen={<ResumenDeRemision r={r} />}
      onClose={onClose}
      error={s.error}
      pending={mut.isPending}
      className="sm:max-w-2xl"
      confirmar={{
        label: "Registrar respuesta",
        icon: <ChatTextIcon data-icon="inline-start" />,
        onClick: () => {
          s.setIntento(true)
          s.setError(null)
          if (Object.keys(errores).length > 0 || !fecha) return enfocarPrimerError()
          mut.mutate({ id: r.id, FECHA_RESPUESTA: fechaParaBackend(fecha), RESPUESTA: respuesta.trim() })
        },
      }}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <CampoFecha
            id="respuesta-remision-fecha"
            label="Fecha de respuesta"
            required
            value={fecha}
            error={s.intento ? errores.fecha : undefined}
            onChange={setFecha}
          />
          <p className="text-xs text-muted-foreground">No anterior a la Fecha de remisión.</p>
        </div>
        <div className="sm:col-span-2">
          <TextoLargo
            id="respuesta-remision-texto"
            label="Respuesta recibida"
            required
            rows={4}
            max={RESPUESTA_REMISION_MAX}
            value={respuesta}
            error={s.intento ? errores.respuesta : undefined}
            descripcion="Obligatoria si hay Fecha de respuesta. Información sensible: al registrarla, la remisión queda Respondida."
            onChange={setRespuesta}
          />
        </div>
      </div>
    </DialogoOperacionShell>
  )
}
