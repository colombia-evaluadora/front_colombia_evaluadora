import { useState } from "react"

import { DatePicker } from "@/components/date-picker"
import { useNotify } from "@/components/notice/notice-context"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { CheckCircleIcon } from "@/components/ui/icons"

import { DialogoOperacionShell } from "@/features/gestion-estudiantil/commons/components/dialogo-operacion-shell"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { useEstadoDialogo } from "@/features/gestion-estudiantil/commons/hooks/use-estado-dialogo"
import { enfocarPrimerError, errorLargo } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import { useIniciarAlternativa } from "@/features/gestion-estudiantil/prevencion/api/mutations/alternativa"
import { fechaParaBackend } from "@/features/gestion-estudiantil/prevencion/utils/formularios"

const EVIDENCIA_MIN = 10
const EVIDENCIA_MAX = 500

interface Props {
  valoracionId: number
  estudianteNombre: string
  alternativa: string
  onClose: () => void
}

/**
 * Confirmar el inicio de la alternativa (G.8.VAL.9): la fecha es el día en que el estudiante empezó (hoy o
 * anterior; el backend la compara con la acordada) y la evidencia de participación va de 10 a 500 caracteres.
 */
export function DialogConfirmarInicioAlternativa({ valoracionId, estudianteNombre, alternativa, onClose }: Props) {
  const { notify } = useNotify()
  const s = useEstadoDialogo()
  const [fecha, setFecha] = useState<Date | undefined>(undefined)
  const [evidencia, setEvidencia] = useState("")
  const mut = useIniciarAlternativa({
    mutationConfig: {
      onSuccess: () => {
        notify("Inicio de la alternativa confirmado.", { variant: "success" })
        onClose()
      },
      onError: (e: Error) => s.setError(e),
    },
  })
  const errFecha = !fecha ? "La fecha de inicio es obligatoria." : undefined
  const errEvidencia = errorLargo(evidencia, EVIDENCIA_MIN, EVIDENCIA_MAX, "La evidencia de participación")

  return (
    <DialogoOperacionShell
      titulo={`Confirmar inicio de la alternativa — ${estudianteNombre}`}
      resumen={<span>Alternativa acordada: {alternativa}</span>}
      onClose={onClose}
      error={s.error}
      pending={mut.isPending}
      confirmar={{
        label: "Confirmar inicio",
        icon: <CheckCircleIcon data-icon="inline-start" />,
        onClick: () => {
          s.setIntento(true)
          s.setError(null)
          if (errFecha || errEvidencia || !fecha) {
            enfocarPrimerError()
            return
          }
          mut.mutate({ id: valoracionId, FECHA_INICIO: fechaParaBackend(fecha), EVIDENCIA: evidencia })
        },
      }}
    >
      <div className="grid grid-cols-1 gap-4">
        <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={Boolean(s.intento && errFecha) || undefined}>
          <FieldLabel htmlFor="alternativa-inicio-fecha">Fecha de inicio*</FieldLabel>
          <DatePicker
            id="alternativa-inicio-fecha"
            value={fecha}
            maxDate={new Date()}
            aria-invalid={Boolean(s.intento && errFecha) || undefined}
            onChange={setFecha}
          />
          {s.intento && errFecha && <FieldError>{errFecha}</FieldError>}
        </Field>
        <TextoLargo
          id="alternativa-inicio-evidencia"
          label="Evidencia de participación"
          required
          max={EVIDENCIA_MAX}
          value={evidencia}
          error={s.intento ? errEvidencia : undefined}
          descripcion={`Entre ${EVIDENCIA_MIN} y ${EVIDENCIA_MAX} caracteres.`}
          onChange={setEvidencia}
        />
      </div>
    </DialogoOperacionShell>
  )
}
