import { useState } from "react"

import { DatePicker } from "@/components/date-picker"
import { useNotify } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { FloppyDiskIcon, InfoIcon } from "@/components/ui/icons"
import { formatDateValue, parseDateValue } from "@/lib/date-value"

import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { DialogoOperacionShell } from "@/features/gestion-estudiantil/commons/components/dialogo-operacion-shell"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { useEstadoDialogo } from "@/features/gestion-estudiantil/commons/hooks/use-estado-dialogo"
import { enfocarPrimerError } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import { useRegistrarAtencion } from "@/features/gestion-estudiantil/prevencion/api/mutations/salud-mental"
import { useFechaEsperadaSenalQuery } from "@/features/gestion-estudiantil/prevencion/api/query/use-salud-mental-query"
import type { ResumenSenalSM } from "@/features/gestion-estudiantil/prevencion/api/types"
import { CamposRemisionAtencion } from "@/features/gestion-estudiantil/prevencion/components/salud-mental/dialogos/campos-remision-atencion"
import { ResumenSenalDialogo } from "@/features/gestion-estudiantil/prevencion/components/salud-mental/dialogos/resumen-senal-dialogo"
import {
  ACCION_MAX,
  atencionParaBackend,
  validarAtencion,
  valoresAtencionVacios,
  type ValoresAtencion,
} from "@/features/gestion-estudiantil/prevencion/utils/formularios-salud-mental"

interface Props {
  senal: ResumenSenalSM
  onClose: () => void
}

/**
 * Registrar atención (G.8.SAL.6): acción realizada, entidad remitida (opcional) y fecha. Con Entidad remitida
 * la acción es una remisión externa y se piden también su motivo y su seguimiento (Regla 46).
 */
export function DialogRegistrarAtencion({ senal, onClose }: Props) {
  const { notify } = useNotify()
  const s = useEstadoDialogo()
  const entidades = useCatalogo("ENTIDAD_REMISION")
  const [v, setV] = useState<ValoresAtencion>(valoresAtencionVacios)
  const set = (p: Partial<ValoresAtencion>) => setV((prev) => ({ ...prev, ...p }))

  const propuesta = useFechaEsperadaSenalQuery(senal.id, formatDateValue(v.fecha), v.entidad !== "").data ?? null
  const fechaPropuesta = propuesta?.fecha_propuesta ?? null

  const mut = useRegistrarAtencion({
    mutationConfig: {
      onSuccess: () => {
        notify("Atención registrada.", { variant: "success" })
        onClose()
      },
      onError: (e: Error) => s.setError(e),
    },
  })
  const errores = validarAtencion(v, senal.fecha, fechaPropuesta)
  const err = (c: keyof ValoresAtencion) => (s.intento ? errores[c] : undefined)

  function registrar() {
    s.setIntento(true)
    s.setError(null)
    if (Object.keys(errores).length > 0) {
      enfocarPrimerError()
      return
    }
    mut.mutate(atencionParaBackend(senal.id, v, fechaPropuesta))
  }

  return (
    <DialogoOperacionShell
      titulo={`Registrar atención — ${senal.estudiante_nombre}`}
      resumen={<ResumenSenalDialogo senal={senal} />}
      className="sm:max-w-3xl"
      onClose={onClose}
      error={s.error}
      pending={mut.isPending}
      confirmar={{ label: "Registrar", icon: <FloppyDiskIcon data-icon="inline-start" />, onClick: registrar }}
    >
      {/* `pt-2`: el scroll recortaría la etiqueta flotante del primer campo. */}
      <div className="grid max-h-[60vh] grid-cols-1 gap-4 overflow-y-auto pt-2 pr-1 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <TextoLargo
            id="atencion-accion"
            label="Acción realizada"
            required
            max={ACCION_MAX}
            value={v.accion}
            error={err("accion")}
            onChange={(accion) => set({ accion })}
          />
        </div>
        <ComboOpciones
          id="atencion-entidad"
          label="Entidad remitida"
          size="default"
          todos="Ninguna"
          placeholder="Ninguna"
          value={v.entidad}
          options={entidades.map((e) => ({ value: e.value, label: e.label }))}
          onChange={(entidad) => set({ entidad })}
        />
        <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={Boolean(err("fecha")) || undefined}>
          <FieldLabel htmlFor="atencion-fecha">Fecha*</FieldLabel>
          <DatePicker
            id="atencion-fecha"
            value={v.fecha}
            minDate={parseDateValue(senal.fecha)}
            maxDate={new Date()}
            aria-invalid={Boolean(err("fecha")) || undefined}
            onChange={(fecha) => set({ fecha })}
          />
          {err("fecha") && <FieldError>{err("fecha")}</FieldError>}
        </Field>
        {v.entidad && (
          <>
            <CamposRemisionAtencion v={v} set={set} err={err} propuesta={propuesta} />
            <Alert className="sm:col-span-2">
              <InfoIcon aria-hidden="true" />
              <AlertDescription>Con Entidad remitida, la señal pasará a Remitida externamente.</AlertDescription>
            </Alert>
          </>
        )}
      </div>
    </DialogoOperacionShell>
  )
}
