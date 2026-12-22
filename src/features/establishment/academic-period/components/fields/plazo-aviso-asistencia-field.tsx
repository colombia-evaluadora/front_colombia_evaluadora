import { forwardRef, useEffect, useImperativeHandle, useState } from "react"

import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { WarningIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import type { NotifyOptions } from "@/components/notice/pending-notice"
import { getErrorMessage } from "@/lib/api-client"
import { toDigitsOnly } from "@/lib/text-input"

import {
  usePlazoAvisoAsistenciaQuery,
  useSavePlazoAvisoAsistencia,
} from "@/features/establishment/academic-period/api/query/use-plazo-aviso-asistencia"

type Notifier = (message: string, options?: NotifyOptions) => void

// Lo usa el Guardar del encabezado del período, como Criterios de evaluación.
// `save` avisa con el `notify` de la página y devuelve false si algún valor no
// es válido o si el back rechazó.
export interface PlazoAvisoAsistenciaHandle {
  save: (notify: Notifier) => Promise<boolean>
  isDirty: () => boolean
  discard: () => void
}

interface PlazoAvisoAsistenciaFieldProps {
  academicPeriodId: number
  readOnly: boolean
  onDirtyChange?: (dirty: boolean) => void
}

const MIN = 1
const MAX = 10
const fuera = (valor: string) => valor === "" || Number(valor) < MIN || Number(valor) > MAX

/** Parámetros del calendario (Sección 5.8), en días hábiles de 1 a 10:
 *  - Plazo del aviso de asistencia sin registrar (2 por defecto, Regla 109.3).
 *  - Plazo para que el acudiente informe una ausencia (3 por defecto, Gestión
 *    Académica, Regla 123). */
export const PlazoAvisoAsistenciaField = forwardRef<
  PlazoAvisoAsistenciaHandle,
  PlazoAvisoAsistenciaFieldProps
>(function PlazoAvisoAsistenciaField({ academicPeriodId, readOnly, onDirtyChange }, ref) {
  const { data: plazos, isPending } = usePlazoAvisoAsistenciaQuery(academicPeriodId)
  const save = useSavePlazoAvisoAsistencia(academicPeriodId)
  const [draftAviso, setDraftAviso] = useState<string | null>(null)
  const [draftAusencia, setDraftAusencia] = useState<string | null>(null)
  const aviso = draftAviso ?? (plazos != null ? String(plazos.aviso) : "")
  const ausencia = draftAusencia ?? (plazos != null ? String(plazos.ausencia) : "")
  const invalidoAviso = fuera(aviso)
  const invalidoAusencia = fuera(ausencia)
  const cambiado =
    (draftAviso != null && Number(aviso) !== plazos?.aviso) ||
    (draftAusencia != null && Number(ausencia) !== plazos?.ausencia)

  useEffect(() => {
    onDirtyChange?.(cambiado)
  }, [cambiado, onDirtyChange])
  // Al desmontar (cambio de período) ya no hay nada pendiente.
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange])

  function discard() {
    setDraftAviso(null)
    setDraftAusencia(null)
  }

  useImperativeHandle(ref, () => ({
    save: async (notify) => {
      if (!cambiado) return true
      if (invalidoAviso || invalidoAusencia) {
        notify(`Los plazos del calendario deben estar entre ${MIN} y ${MAX} días hábiles.`, {
          variant: "error",
        })
        return false
      }
      try {
        await save.mutateAsync({ aviso: Number(aviso), ausencia: Number(ausencia) })
        discard()
        notify("Se actualizaron los plazos del calendario.", { variant: "success" })
        return true
      } catch (error) {
        notify(getErrorMessage(error), { variant: "error" })
        return false
      }
    },
    isDirty: () => cambiado,
    discard,
  }))

  const disabled = readOnly || isPending || save.isPending

  return (
    <section aria-labelledby="plazos-asistencia-titulo" className="flex flex-col gap-4 rounded-md border border-border p-4">
    <h4 id="plazos-asistencia-titulo" className="text-base font-medium">Plazos de asistencia</h4>
    <div className="grid gap-4 md:grid-cols-2">
      <Field
        variant="outlined"
        className="w-full"
        data-invalid={(invalidoAviso && draftAviso != null) || undefined}
      >
        <FieldLabel htmlFor="plazo-aviso-asistencia">
          <TituloConAyuda titulo="Plazo del aviso de asistencia sin registrar" ayuda="De 1 a 10; por defecto 2. Avisa al Responsable de enseñanza y al Supervisor de sede.">
            <span>
              Plazo del aviso de asistencia sin registrar (días hábiles)<span data-required-mark="">*</span>
            </span>
          </TituloConAyuda>
        </FieldLabel>
        {/* Se guardan con el Guardar del período. `type="number"` vale aquí: son SMALLINT, no VARCHAR. */}
        <Input placeholder="Agregar"
          id="plazo-aviso-asistencia"
          type="number"
          min={MIN}
          max={MAX}
          step={1}
          variant="outlined"
          className="tabular-nums"
          inputMode="numeric"
          value={aviso}
          disabled={disabled}
          aria-invalid={invalidoAviso || undefined}
          onChange={(e) => setDraftAviso(toDigitsOnly(e.target.value, 2))}
        />
        {invalidoAviso && draftAviso != null && (
          <FieldError>Entre {MIN} y {MAX} días hábiles.</FieldError>
        )}
      </Field>
      <Field
        variant="outlined"
        className="w-full"
        data-invalid={(invalidoAusencia && draftAusencia != null) || undefined}
      >
        <FieldLabel htmlFor="plazo-ausencia-acudiente">
          <TituloConAyuda titulo="Plazo para que el acudiente informe una ausencia" ayuda="De 1 a 10; por defecto 3. Pasado el plazo, el acudiente ya no puede informar esa ausencia en el portal.">
            <span>
              Plazo para que el acudiente informe una ausencia (días hábiles)<span data-required-mark="">*</span>
            </span>
          </TituloConAyuda>
        </FieldLabel>
        <Input placeholder="Agregar"
          id="plazo-ausencia-acudiente"
          type="number"
          min={MIN}
          max={MAX}
          step={1}
          variant="outlined"
          className="tabular-nums"
          inputMode="numeric"
          value={ausencia}
          disabled={disabled}
          aria-invalid={invalidoAusencia || undefined}
          onChange={(e) => setDraftAusencia(toDigitsOnly(e.target.value, 2))}
        />
        {invalidoAusencia && draftAusencia != null && (
          <FieldError>Entre {MIN} y {MAX} días hábiles.</FieldError>
        )}
      </Field>
      {plazos?.territorial != null && !invalidoAviso && Number(aviso) !== plazos.territorial && (
        // 5.8: solo informa; no bloquea ni cambia el plazo del establecimiento.
        <Alert variant="warning" className="md:col-span-2">
          <WarningIcon aria-hidden />
          <AlertDescription className="text-foreground">
            <p>
              Su plazo ({aviso} {Number(aviso) === 1 ? "día hábil" : "días hábiles"}) no coincide con el de la
              entidad territorial para el indicador Cumplimiento del registro de asistencia ({plazos.territorial}{" "}
              {plazos.territorial === 1 ? "día hábil" : "días hábiles"}).
            </p>
            <p className="text-muted-foreground">
              Las sesiones que se registren después de {plazos.territorial}{" "}
              {plazos.territorial === 1 ? "día hábil" : "días hábiles"} no cuentan como registradas a tiempo en ese
              indicador, aunque estén dentro de su plazo.
            </p>
          </AlertDescription>
        </Alert>
      )}
    </div>
    </section>
  )
})
