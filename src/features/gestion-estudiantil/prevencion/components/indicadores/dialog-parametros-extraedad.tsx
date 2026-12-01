import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { CheckIcon } from "@/components/ui/icons"

import { DialogoOperacionShell } from "@/features/gestion-estudiantil/commons/components/dialogo-operacion-shell"
import { useEstadoDialogo } from "@/features/gestion-estudiantil/commons/hooks/use-estado-dialogo"
import { enfocarPrimerError } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import { useGuardarParametroIndicador } from "@/features/gestion-estudiantil/prevencion/api/mutations/indicadores-extraedad"
import type { IndicadorExtraedadRow } from "@/features/gestion-estudiantil/prevencion/api/types"
import { CampoTexto } from "@/features/gestion-estudiantil/prevencion/components/estrategias/form/campo-texto"
import {
  INDICADORES_EXTRAEDAD,
  parseDecimal,
  textoDecimal,
} from "@/features/gestion-estudiantil/prevencion/utils/indicadores-extraedad"

interface Props {
  establecimientoId: number
  fila: IndicadorExtraedadRow
  onClose: () => void
}

const PLAZO_MAX = 60

/** Plazo (días hábiles) y umbrales Medio/Alto de un indicador (G.8.IND.1); los rangos los valida el back y su error se muestra tal cual. */
export function DialogParametrosExtraedad({ establecimientoId, fila, onClose }: Props) {
  const { notify } = useNotify()
  const s = useEstadoDialogo()
  const def = INDICADORES_EXTRAEDAD.find((i) => i.codigo === fila.indicador)
  const [plazo, setPlazo] = useState(fila.plazo_dias == null ? "" : String(fila.plazo_dias))
  const [medio, setMedio] = useState(textoDecimal(fila.umbral_medio))
  const [alto, setAlto] = useState(textoDecimal(fila.umbral_alto))
  const mut = useGuardarParametroIndicador({
    mutationConfig: {
      onSuccess: () => {
        notify("Parámetros guardados. Rigen para lo que se calcule desde ahora.", { variant: "success" })
        onClose()
      },
      onError: (e: Error) => s.setError(e),
    },
  })

  const plazoN = plazo.trim() === "" ? null : Number(plazo)
  const medioN = parseDecimal(medio)
  const altoN = parseDecimal(alto)
  const errPlazo =
    plazoN != null && (!Number.isInteger(plazoN) || plazoN < 1 || plazoN > PLAZO_MAX)
      ? `Entre 1 y ${PLAZO_MAX} días hábiles.`
      : undefined
  const errUmbral = (v: number | null) => (v != null && (Number.isNaN(v) || v < 0 || v > 100) ? "Entre 0 y 100." : undefined)
  const errMedio = errUmbral(medioN) ?? (medioN == null && altoN != null ? "Se fijan juntos: falta el umbral Medio." : undefined)
  const errAlto =
    errUmbral(altoN) ??
    (altoN == null && medioN != null
      ? "Se fijan juntos: falta el umbral Alto."
      : medioN != null && altoN != null && altoN <= medioN
        ? "El umbral Alto debe ser mayor que el Medio."
        : undefined)

  return (
    <DialogoOperacionShell
      titulo={`Parámetros — ${def?.titulo ?? fila.indicador}`}
      resumen={<span>Rigen para el establecimiento y para lo que se calcule desde ahora.</span>}
      onClose={onClose}
      error={s.error}
      pending={mut.isPending}
      confirmar={{
        label: "Guardar",
        icon: <CheckIcon data-icon="inline-start" />,
        onClick: () => {
          s.setIntento(true)
          s.setError(null)
          if (errPlazo || errMedio || errAlto) {
            enfocarPrimerError()
            return
          }
          mut.mutate({
            ESTABLECIMIENTO: establecimientoId,
            INDICADOR: fila.indicador,
            PLAZO_DIAS: def?.conPlazo ? plazoN : null,
            UMBRAL_MEDIO: medioN,
            UMBRAL_ALTO: altoN,
          })
        },
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {def?.conPlazo && (
          <CampoTexto
            id="extraedad-plazo"
            label="Plazo (días hábiles)"
            inputMode="numeric"
            value={plazo}
            ayuda="Vacío usa el plazo por defecto."
            error={s.intento ? errPlazo : undefined}
            onChange={setPlazo}
          />
        )}
        <CampoTexto
          id="extraedad-umbral-medio"
          label="Umbral Medio (%)"
          value={medio}
          ayuda="Sin umbrales solo se muestra la cifra."
          error={s.intento ? errMedio : undefined}
          onChange={setMedio}
        />
        <CampoTexto
          id="extraedad-umbral-alto"
          label="Umbral Alto (%)"
          value={alto}
          error={s.intento ? errAlto : undefined}
          onChange={setAlto}
        />
      </div>
    </DialogoOperacionShell>
  )
}
