import { useTipoActividadCatalogQuery } from "@/features/planeador/api/query/catalogos-lista-valor"
import {
  instrumentoPermitidoLabel,
  useInstrumentoEvaluacionCatalogQuery,
} from "@/features/planeador/api/query/use-instrumento-evaluacion-catalog"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import { useAsistenteActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-asistente-actividad"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import type { useCamposEvaluacionEfectivos } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-formulario-actividad"

/** Conecta el asistente al formulario con los catálogos de tipo e instrumento acotados a lo permitido. */
export function useAsistenteFormulario({
  form,
  actividad,
  esNueva,
  readOnly,
  motivoSoloLectura,
  rotuloActividad,
  camposEfectivos,
  esFormativa,
}: {
  rotuloActividad?: string
  form: FormActividad
  actividad: Actividad
  esNueva: boolean
  readOnly: boolean
  motivoSoloLectura?: string
  camposEfectivos: ReturnType<typeof useCamposEvaluacionEfectivos>["camposEfectivos"]
  esFormativa: boolean
}): void {
  const { data: tiposActividad = [] } = useTipoActividadCatalogQuery()
  const { data: instrumentos = [] } = useInstrumentoEvaluacionCatalogQuery()
  const permitidos = camposEfectivos?.evaluacion.instrumentosPermitidos?.map(instrumentoPermitidoLabel)
  useAsistenteActividad({
    form,
    actividadId: esNueva ? null : actividad.id,
    readOnly,
    motivoSoloLectura,
    rotuloActividad,
    esFormativa,
    seccionVisible: (seccion) => camposEfectivos?.[seccion]?.visible !== false,
    tiposActividad,
    instrumentos:
      permitidos && permitidos.length > 0 ? instrumentos.filter((i) => permitidos.includes(i)) : instrumentos,
  })
}
