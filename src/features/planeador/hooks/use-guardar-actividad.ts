import { useCallback, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { useNotify } from "@/components/notice/notice-context"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { fetchRotuloActividad } from "@/features/planeador/api/query/use-rotulo-actividad-query"
import { useUnidadesTabsQuery } from "@/features/planeador/api/query/use-unidades-tabs-query"
import { ROTULOS_POR_DEFECTO } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import { resolverRotuloUnidad } from "@/features/planeador/lib/unidad-instrumento-label"
import type { ResultadoGuardadoActividad } from "@/features/planeador/components/forms/form-editar-actividad"
import {
  esErrorEvidenciasFaltantes,
  esErrorInstrumento,
  irAlCampoInvalido,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/helpers"

export interface UseGuardarActividadResult {
  guardando: boolean
  setGuardando: (guardando: boolean) => void
  /** Avisa el error del backend; si es de evidencias/instrumento ofrece "Ir al campo" y lo devuelve para resaltarlo. */
  avisarErrorGuardado: (mensaje: string, pasoInstrumento?: boolean) => ResultadoGuardadoActividad | undefined
}

/**
 * Estado de guardado y aviso de errores compartidos por crear y editar. Debe usarse bajo un `NoticeProvider`.
 * Errores del backend de la sección del instrumento ("Marque al menos una evidencia…", instrumento rechazado):
 * el form resalta el campo y el aviso ofrece "Ir al campo", como los de validación local.
 */
export function useGuardarActividad(formId: string): UseGuardarActividadResult {
  const { notify } = useNotify()
  const [guardando, setGuardando] = useState(false)

  const avisarErrorGuardado = useCallback(
    (mensaje: string, pasoInstrumento = false): ResultadoGuardadoActividad | undefined => {
      const evidenciasFaltantes = esErrorEvidenciasFaltantes(mensaje)
      const instrumentoInvalido = !evidenciasFaltantes && esErrorInstrumento(mensaje, pasoInstrumento)
      const irAlCampo = evidenciasFaltantes || instrumentoInvalido
      notify(
        mensaje,
        irAlCampo
          ? { variant: "error", action: { label: "Ir al campo", onClick: () => irAlCampoInvalido(formId) } }
          : { variant: "error" },
      )
      return irAlCampo ? { evidenciasFaltantes, instrumentoInvalido } : undefined
    },
    [notify, formId],
  )

  return { guardando, setGuardando, avisarErrorGuardado }
}

export interface RotulosGuardado {
  actividad: string
  unidad: string
}

/**
 * Resuelve los rótulos del referente vigente para los avisos de la alta, donde el grado se conoce al
 * enviar: la `ROTULO_EJECUCION` sale de la misma consulta (y caché) que usa el formulario.
 */
export function useResolverRotulosGuardado(): (gradoId: number | undefined, asignaturaId: number | undefined) => Promise<RotulosGuardado> {
  const queryClient = useQueryClient()
  const { data: tabs } = useUnidadesTabsQuery()
  return useCallback(
    async (gradoId, asignaturaId) => {
      const unidad = resolverRotuloUnidad(undefined, gradoId, tabs)
      if (gradoId == null) return { actividad: ROTULOS_POR_DEFECTO.actividad, unidad }
      try {
        const rotulo = await queryClient.fetchQuery({
          queryKey: planeadorKeys.rotuloActividad(gradoId, asignaturaId, undefined),
          queryFn: () => fetchRotuloActividad(gradoId, asignaturaId, undefined),
          staleTime: 1000 * 60,
        })
        return { actividad: rotulo.rotulo, unidad }
      } catch {
        return { actividad: ROTULOS_POR_DEFECTO.actividad, unidad }
      }
    },
    [queryClient, tabs],
  )
}
