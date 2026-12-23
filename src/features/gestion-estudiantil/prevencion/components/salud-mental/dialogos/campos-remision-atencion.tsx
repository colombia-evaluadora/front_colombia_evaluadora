import { DatePicker } from "@/components/date-picker"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { ControlPointIcon, XIcon } from "@/components/ui/icons"
import { parseDateValue } from "@/lib/date-value"

import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import type { FechaEsperadaRemision } from "@/features/gestion-estudiantil/prevencion/api/types"
import { RECORDATORIOS_MAX } from "@/features/gestion-estudiantil/prevencion/utils/formularios-gestion"
import {
  MOTIVO_REMISION_MAX,
  RESPUESTA_MAX,
  esperadaAjustada,
  type ValoresAtencion,
} from "@/features/gestion-estudiantil/prevencion/utils/formularios-salud-mental"

interface Props {
  v: ValoresAtencion
  set: (p: Partial<ValoresAtencion>) => void
  err: (campo: keyof ValoresAtencion) => string | undefined
  propuesta: FechaEsperadaRemision | null
}

const enDias = (base: Date, dias: number) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + dias)

/** Remisión externa y su seguimiento (G.8.SAL.6, Regla 46): se piden cuando la atención lleva Entidad remitida. */
export function CamposRemisionAtencion({ v, set, err, propuesta }: Props) {
  const hoy = new Date()
  const setRecordatorio = (i: number, d: Date | undefined) =>
    set({ recordatorios: v.recordatorios.map((x, j) => (j === i ? d : x)) })

  return (
    <>
      <div className="sm:col-span-2">
        <TextoLargo
          id="atencion-motivo"
          label="Motivo de la remisión"
          required
          max={MOTIVO_REMISION_MAX}
          value={v.motivo}
          error={err("motivo")}
          descripcion="La conducta observable, sin diagnóstico ni notas de valoración. Sale en el documento Remisión externa."
          onChange={(motivo) => set({ motivo })}
        />
      </div>

      <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={Boolean(err("esperada")) || undefined}>
        <FieldLabel htmlFor="atencion-esperada">Fecha esperada de respuesta*</FieldLabel>
        <DatePicker
          id="atencion-esperada"
          value={v.esperada ?? parseDateValue(propuesta?.fecha_propuesta.slice(0, 10) ?? "")}
          minDate={v.fecha && enDias(v.fecha, 1)}
          aria-invalid={Boolean(err("esperada")) || undefined}
          onChange={(esperada) => set({ esperada })}
        />
        {err("esperada") ? (
          <FieldError>{err("esperada")}</FieldError>
        ) : (
          <FieldDescription>
            {propuesta
              ? `Propuesta con el plazo de seguimiento de remisiones (${propuesta.plazo_dias_habiles} días hábiles); se puede ajustar con motivo.`
              : "Si no la elige, se asigna al registrar con el plazo de seguimiento de remisiones."}
          </FieldDescription>
        )}
      </Field>
      <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={Boolean(err("fechaRespuesta")) || undefined}>
        <FieldLabel htmlFor="atencion-fecha-respuesta">Fecha de respuesta</FieldLabel>
        <DatePicker
          id="atencion-fecha-respuesta"
          value={v.fechaRespuesta}
          minDate={v.fecha}
          maxDate={hoy}
          aria-invalid={Boolean(err("fechaRespuesta")) || undefined}
          onChange={(fechaRespuesta) => set({ fechaRespuesta })}
        />
        {err("fechaRespuesta") ? (
          <FieldError>{err("fechaRespuesta")}</FieldError>
        ) : (
          <FieldDescription>Cuando la entidad responde.</FieldDescription>
        )}
      </Field>

      {esperadaAjustada(v, propuesta?.fecha_propuesta ?? null) && (
        <div className="sm:col-span-2">
          <TextoLargo
            id="atencion-motivo-ajuste"
            label="Motivo del ajuste"
            required
            rows={2}
            max={MOTIVO_REMISION_MAX}
            value={v.motivoAjuste}
            error={err("motivoAjuste")}
            descripcion="Queda con el historial de la fecha esperada."
            onChange={(motivoAjuste) => set({ motivoAjuste })}
          />
        </div>
      )}

      <div className="sm:col-span-2">
        <TextoLargo
          id="atencion-respuesta"
          label="Respuesta recibida"
          required={v.fechaRespuesta != null}
          max={RESPUESTA_MAX}
          placeholder="Obligatoria si hay Fecha de respuesta"
          value={v.respuesta}
          error={err("respuesta")}
          onChange={(respuesta) => set({ respuesta })}
        />
      </div>

      {/* Una remisión que nace respondida no admite recordatorios (V666). */}
      {!v.fechaRespuesta && (
        <div className="flex flex-col gap-3 sm:col-span-2" data-invalid={Boolean(err("recordatorios")) || undefined}>
          <span className="text-sm font-medium">Recordatorios</span>
          {v.recordatorios.map((d, i) => (
            // Sin id propio: el índice es la identidad de un recordatorio aún sin guardar.
            <div key={i} className="flex items-center gap-2">
              <Field orientation="vertical" variant="outlined" className="flex-1 gap-2">
                <FieldLabel htmlFor={`atencion-recordatorio-${i}`}>Fecha del recordatorio {i + 1}</FieldLabel>
                <DatePicker
                  id={`atencion-recordatorio-${i}`}
                  value={d}
                  minDate={enDias(hoy, 1)}
                  onChange={(x) => setRecordatorio(i, x)}
                />
              </Field>
              <Button
                size="sm"
                type="button"
                variant="ghost"
                color="neutral"
                onClick={() => set({ recordatorios: v.recordatorios.filter((_, j) => j !== i) })}
              >
                <XIcon data-icon="inline-start" />
                Quitar
              </Button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="sm"
              type="button"
              variant="outline"
              color="neutral"
              disabled={v.recordatorios.length >= RECORDATORIOS_MAX}
              onClick={() => set({ recordatorios: [...v.recordatorios, undefined] })}
            >
              <ControlPointIcon data-icon="inline-start" />
              Agregar recordatorio
            </Button>
            <span className="text-xs text-muted-foreground">Opcional · hasta {RECORDATORIOS_MAX} fechas</span>
          </div>
          {err("recordatorios") ? (
            <FieldError>{err("recordatorios")}</FieldError>
          ) : (
            <FieldDescription>Cada fecha avisa una sola vez, ese día, mientras la remisión siga Enviada.</FieldDescription>
          )}
        </div>
      )}
    </>
  )
}
