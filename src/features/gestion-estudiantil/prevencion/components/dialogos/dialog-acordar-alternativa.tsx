import { useState } from "react"

import { DatePicker } from "@/components/date-picker"
import { parseDateValue } from "@/lib/date-value"
import { useNotify } from "@/components/notice/notice-context"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { ControlPointIcon } from "@/components/ui/icons"

import { DialogoOperacionShell } from "@/features/gestion-estudiantil/commons/components/dialogo-operacion-shell"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { useEstadoDialogo } from "@/features/gestion-estudiantil/commons/hooks/use-estado-dialogo"
import { enfocarPrimerError, errorLargo } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import { useAcordarAlternativa } from "@/features/gestion-estudiantil/prevencion/api/mutations/alternativa"
import { fechaParaBackend } from "@/features/gestion-estudiantil/prevencion/utils/formularios"

const ALT_MIN = 3
const ALT_MAX = 200

interface Props {
  valoracionId: number
  estudianteNombre: string
  fechaValoracion?: string
  onClose: () => void
}

/** Acordar otra alternativa tras cancelar la anterior: texto de 3 a 200 y fecha acordada (puede ser futura). */
export function DialogAcordarAlternativa({ valoracionId, estudianteNombre, fechaValoracion, onClose }: Props) {
  const { notify } = useNotify()
  const s = useEstadoDialogo()
  const [alternativa, setAlternativa] = useState("")
  const [fecha, setFecha] = useState<Date | undefined>(undefined)
  const mut = useAcordarAlternativa({
    mutationConfig: {
      onSuccess: () => {
        notify("Alternativa acordada.", { variant: "success" })
        onClose()
      },
      onError: (e: Error) => s.setError(e),
    },
  })
  const errAlt = errorLargo(alternativa, ALT_MIN, ALT_MAX, "La alternativa")
  const desde = fechaValoracion ? parseDateValue(fechaValoracion.slice(0, 10)) : undefined
  const errFecha = !fecha
    ? "La fecha acordada es obligatoria."
    : desde && fecha < desde
      ? "La fecha acordada de inicio no puede ser anterior a la fecha de la valoración."
      : undefined

  return (
    <DialogoOperacionShell
      titulo={`Acordar otra alternativa — ${estudianteNombre}`}
      onClose={onClose}
      error={s.error}
      pending={mut.isPending}
      confirmar={{
        label: "Acordar alternativa",
        icon: <ControlPointIcon data-icon="inline-start" />,
        onClick: () => {
          s.setIntento(true)
          s.setError(null)
          if (errAlt || errFecha || !fecha) {
            enfocarPrimerError()
            return
          }
          mut.mutate({ id: valoracionId, ALTERNATIVA_EDUCATIVA: alternativa, FECHA_INICIO_ALTERNATIVA: fechaParaBackend(fecha) })
        },
      }}
    >
      <div className="grid grid-cols-1 gap-4">
        <TextoLargo
          id="alternativa-acordar-texto"
          label="Alternativa educativa"
          required
          max={ALT_MAX}
          value={alternativa}
          error={s.intento ? errAlt : undefined}
          descripcion={`Entre ${ALT_MIN} y ${ALT_MAX} caracteres.`}
          onChange={setAlternativa}
        />
        <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={Boolean(s.intento && errFecha) || undefined}>
          <FieldLabel htmlFor="alternativa-acordar-fecha">Fecha acordada de inicio*</FieldLabel>
          <DatePicker
            id="alternativa-acordar-fecha"
            value={fecha}
            minDate={desde}
            aria-invalid={Boolean(s.intento && errFecha) || undefined}
            onChange={setFecha}
          />
          {s.intento && errFecha && <FieldError>{errFecha}</FieldError>}
        </Field>
      </div>
    </DialogoOperacionShell>
  )
}
