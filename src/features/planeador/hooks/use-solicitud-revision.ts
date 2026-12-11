import { useParams } from "@tanstack/react-router"

import { isNotFoundError } from "@/lib/api-client"

import { useCalificacionesQuery } from "@/features/planeador/api/query/use-calificaciones-query"
import { useInstrumentoActividadQuery } from "@/features/planeador/api/query/use-instrumento-actividad-query"
import { useSolicitudAprobacionQuery } from "@/features/planeador/api/query/use-solicitud-aprobacion-query"
import { useSolicitudesPendientesQuery } from "@/features/planeador/api/query/use-solicitudes-pendientes-query"
import { columnasDeInstrumento } from "@/features/planeador/components/planilla/celdas-criterio"
import { contarAprobadas, chipRevision, tituloRevision } from "@/features/planeador/lib/aprobacion-textos"
import { porDecidir, textoModoCalculo, TIPO_REFUERZO } from "@/features/planeador/lib/aprobacion-recuperacion"
import { esRevisionCuestionario } from "@/features/planeador/lib/aprobacion-cuestionario"
import { NOMBRE_INSTRUMENTO_CUESTIONARIO } from "@/features/planeador/lib/cuestionario-validaciones"
import { esRecuperacion as esTipoRecuperacion, TIPO_CORRECCION_RESULTADO } from "@/features/planeador/lib/solicitudes-pendientes"

/** Datos de la solicitud de la ruta y todo lo que la pantalla deriva de ellos. */
export function useSolicitudRevision() {
  const { solicitudId } = useParams({ strict: false }) as { solicitudId?: string }
  const id = Number(solicitudId)
  const valido = Number.isInteger(id) && id > 0
  const { data: solicitud, isPending, isError, error } = useSolicitudAprobacionQuery(valido ? id : undefined)
  const recuperacion = solicitud != null && esTipoRecuperacion(solicitud.tipo)
  const cuestionario = esRevisionCuestionario(solicitud)
  const porLote = recuperacion || cuestionario
  const esResultado = solicitud?.tipo === TIPO_CORRECCION_RESULTADO && !cuestionario
  const pendientes = useSolicitudesPendientesQuery(porLote)
  const planilla = useCalificacionesQuery(esResultado ? solicitud.fkActividad : undefined)
  const instrumento = useInstrumentoActividadQuery(esResultado ? solicitud.fkActividad : undefined)

  const porResolver = solicitud ? porDecidir(solicitud.solicitudes) : []
  // El back da false si la solicitud abierta ya se decidió aunque queden otras del lote.
  const puedeResolver =
    solicitud != null &&
    (solicitud.puedeResolver ||
      (porLote && (pendientes.data ?? []).some((p) => p.lote === solicitud.lote && p.puedeResolver)))
  const esRefuerzo = solicitud?.tipo === TIPO_REFUERZO

  return {
    noEncontrada: !valido || isNotFoundError(error),
    isPending,
    error,
    fallo: isError || (!isPending && !solicitud),
    solicitud,
    recuperacion,
    cuestionario,
    porLote,
    esResultado,
    esRefuerzo,
    planilla: planilla.data,
    columnas: columnasDeInstrumento(instrumento.data),
    porResolver,
    puedeResolver,
    puedeDecidir: puedeResolver && porResolver.length > 0,
    aprobadas: solicitud ? contarAprobadas(solicitud.solicitudes) : 0,
    titulo: tituloRevision(solicitud, cuestionario ? NOMBRE_INSTRUMENTO_CUESTIONARIO : esResultado ? instrumento.data?.instrumentoNombre : null),
    chip: porLote ? null : chipRevision(solicitud),
    textoModo: solicitud && recuperacion ? textoModoCalculo(solicitud.modoCalculo, esRefuerzo) : null,
  }
}
