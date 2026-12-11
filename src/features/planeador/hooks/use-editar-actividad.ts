import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { queueNotice } from "@/components/notice/notice-context"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { useOfflineWritable, useOutboxOps } from "@/lib/offline/outbox/hooks"

import { avisoDeRespuesta } from "@/features/planeador/api/mutations/programacion-body"
import type { SetEstudiantesResult } from "@/features/planeador/api/mutations/set-estudiantes-actividad"
import { replicasDeRespuesta } from "@/features/planeador/api/mutations/update-actividad"
import type { useActividadDetalleQuery } from "@/features/planeador/api/query/use-actividad-detalle-query"
import { useCuestionarioQuery } from "@/features/planeador/api/query/use-cuestionario-query"
import { useInstrumentoActividadFormQuery } from "@/features/planeador/api/query/use-instrumento-actividad-form-query"
import { useUnidadesQuery } from "@/features/planeador/api/query/use-unidades-query"
import type { Actividad, ResultadoReplica } from "@/features/planeador/api/types/actividad"
import type { ResultadoGuardadoActividad } from "@/features/planeador/components/forms/form-editar-actividad"
import { useGuardarActividad } from "@/features/planeador/hooks/use-guardar-actividad"
import { cuestionarioPorGuardar, useGuardarCuestionarioActividad } from "@/features/planeador/hooks/use-guardar-cuestionario-actividad"
import { useGuardarAdaptacionesCuestionario } from "@/features/planeador/hooks/use-guardar-adaptaciones-cuestionario"
import { usePlaneadorSoloLectura } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { adaptacionesConCuestionario } from "@/features/planeador/lib/adaptacion-cuestionario"
import {
  borradorDesdeConfig,
  MENSAJE_CUESTIONARIO_CON_INTENTOS,
  NOMBRE_INSTRUMENTO_CUESTIONARIO,
} from "@/features/planeador/lib/cuestionario-validaciones"
import {
  MENSAJE_RESULTADOS_SIN_SINCRONIZAR,
  motivoNoEditable,
  resultadosSinSincronizar,
} from "@/features/planeador/lib/actividad-editable"
import {
  avisoRecursosOmitidos,
  combinarActividadConInstrumento,
  construirAvisoEstudiantes,
  esErrorQuitarEstudianteConAplicacion,
  mensajeActividadActualizada,
  mensajeDatosGuardadosConFallo,
  mensajeQuitarEstudianteConRegistro,
  mensajeSinPermisoEditar,
} from "@/features/planeador/lib/actividad-guardado"
import { ROTULOS_POR_DEFECTO, plural } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import { useRotuloUnidad } from "@/features/planeador/lib/unidad-instrumento-label"
import { buildEditarActividadSaga } from "@/features/planeador/offline/build-sagas"
import { runSaga } from "@/features/planeador/offline/run-saga"
import { SAGA_KINDS } from "@/features/planeador/offline/saga-handlers"
import {
  fallosDeSaga,
  mensajeErrorSaga,
  recursosOmitidosDe,
  SAGA_PARTIAL_QUEUED_MESSAGE,
  SAGA_QUEUED_MESSAGE,
} from "@/features/planeador/offline/saga-messages"

type ActividadDetalle = ReturnType<typeof useActividadDetalleQuery>["data"]

export interface UseEditarActividadResult {
  isDirty: boolean
  setIsDirty: (dirty: boolean) => void
  isLoadingPermiso: boolean
  puedeAbrir: boolean
  soloLectura: boolean
  isPendingCompleto: boolean
  /** Actividad con el instrumento guardado ya combinado, o `undefined` mientras carga. */
  actividadParaForm: Actividad | undefined
  bloqueoEdicion: string | undefined
  formSoloLectura: boolean
  mostrarValidacion: boolean
  mostrarGuardar: boolean
  guardando: boolean
  escritura: ReturnType<typeof useOfflineWritable>
  /** FRM.9: resultado por réplica tras guardar con «Aplicar también a las réplicas». */
  resultadoReplicas: ResultadoReplica[] | null
  cerrarResultadoReplicas: () => void
  /** FRM.7: motivo por el que no se pudo quitar a un estudiante con registro de aplicación. */
  errorQuitarEstudiante: string | null
  cerrarErrorQuitarEstudiante: () => void
  /** Aviso de solo lectura por falta de permiso, con el rótulo de la actividad. */
  mensajeSinPermiso: string
  handleSubmit: (values: Actividad) => Promise<ResultadoGuardadoActividad | undefined>
}

/**
 * Carga del instrumento, permisos, bloqueo (Regla 37) y guardado de la edición de actividad.
 * Saga (Fase 3 offline): unidad → PUT → materiales → instrumento → estudiantes → adaptaciones; para en el primer error,
 * sin red queda en outbox y al sincronizar verifica Regla 37 y cambios ajenos. Debe usarse bajo un `NoticeProvider`.
 */
export function useEditarActividad({
  actividad,
  isPending,
  formId,
  onClose,
}: {
  actividad: ActividadDetalle
  isPending: boolean
  formId: string
  onClose: () => void
}): UseEditarActividadResult {
  const [isDirty, setIsDirty] = useState(false)
  const { guardando, setGuardando, avisarErrorGuardado } = useGuardarActividad(formId)

  // Ver sin editar (o Coordinador sin rol docente) = solo lectura; sin ninguno redirige al listado.
  const navigate = useNavigate()
  const { puedeEditar, puedeVer, soloLectura, isLoading: isLoadingPermiso } = usePlaneadorSoloLectura()
  const puedeAbrir = puedeEditar || puedeVer
  useEffect(() => {
    if (!isLoadingPermiso && !puedeAbrir) {
      navigate({ to: paths.app.planeadorActividades.getHref(), replace: true })
    }
  }, [isLoadingPermiso, puedeAbrir, navigate])

  // Precargar el instrumento guardado antes de montar: useForm lee defaultValues una vez y setFieldValue lo ensuciaría.
  const esEvaluativa = actividad?.esEvaluativa ?? false
  const { data: instrumentoForm, isPending: isPendingInstrumento } = useInstrumentoActividadFormQuery(
    actividad?.id,
    esEvaluativa,
  )
  const esCuestionario = actividad?.instrumento === NOMBRE_INSTRUMENTO_CUESTIONARIO
  const { data: cuestionarioGuardado, isPending: isPendingCuestionario } = useCuestionarioQuery(
    esCuestionario ? actividad?.id : undefined,
  )
  const isPendingCompleto = isPending || (esEvaluativa && isPendingInstrumento) || (esCuestionario && isPendingCuestionario)
  const cuestionarioInicial = useMemo(
    () => (cuestionarioGuardado?.config ? borradorDesdeConfig(cuestionarioGuardado.config) : undefined),
    [cuestionarioGuardado],
  )
  const actividadCombinada = combinarActividadConInstrumento(actividad, instrumentoForm)
  const adaptacionesGuardadasCuestionario = useMemo(
    () => cuestionarioGuardado?.config?.adaptaciones ?? [],
    [cuestionarioGuardado],
  )
  const actividadParaForm = actividadCombinada && cuestionarioInicial
    ? {
        ...actividadCombinada,
        cuestionario: cuestionarioInicial,
        adaptaciones: adaptacionesConCuestionario(
          actividadCombinada.adaptaciones,
          actividadCombinada.estudiantesAsignados,
          adaptacionesGuardadasCuestionario,
        ),
      }
    : actividadCombinada
  const guardarCuestionario = useGuardarCuestionarioActividad()
  const guardarAdaptacionesCuestionario = useGuardarAdaptacionesCuestionario()

  const { data: unidadesResult } = useUnidadesQuery()
  const unidades = unidadesResult?.rows ?? []
  const [resultadoReplicas, setResultadoReplicas] = useState<ResultadoReplica[] | null>(null)
  const [errorQuitarEstudiante, setErrorQuitarEstudiante] = useState<string | null>(null)
  // Rótulos del referente vigente: la actividad lleva el suyo (`ROTULO_EJECUCION`); la unidad, su referente.
  const rotuloActividad = actividad?.rotuloEjecucion || ROTULOS_POR_DEFECTO.actividad
  const rotuloUnidad = useRotuloUnidad(
    actividad && actividad.unidad.id !== 0 ? { id: actividad.unidad.id, gradoId: actividad.gradoId } : undefined,
  )
  const rotulosGuardado = { actividad: rotuloActividad, unidad: rotuloUnidad }
  const escritura = useOfflineWritable(`Necesitas conexión para editar ${plural(rotuloActividad)} en este equipo.`)

  // Regla 37: con calificaciones/observaciones/No presentó/recuperación (incluso en outbox) no se guarda; backend daría 409.
  const ops = useOutboxOps()
  const bloqueoEdicion =
    motivoNoEditable(actividad) ??
    (cuestionarioGuardado?.config?.tieneIntentos ? MENSAJE_CUESTIONARIO_CON_INTENTOS : undefined) ??
    (actividad && resultadosSinSincronizar(ops, actividad.id) > 0 ? MENSAJE_RESULTADOS_SIN_SINCRONIZAR : undefined)

  async function handleSubmit(values: Actividad) {
    // Red de seguridad: el form ya está en solo lectura.
    if (bloqueoEdicion) return
    if (!actividad || guardando) return
    setGuardando(true)
    // `.finally` y no `try/finally`: React Compiler no optimiza un try sin catch.
    return guardar(values, actividad).finally(() => setGuardando(false))
  }

  async function guardar(values: Actividad, actividad: Actividad) {
    // FRM.7: se frena antes de guardar; el 23503 del back queda como respaldo más abajo.
    const bloqueoEstudiantes = mensajeQuitarEstudianteConRegistro(
      values,
      actividad.matriculasConRegistroAplicacion,
      rotuloActividad,
    )
    if (bloqueoEstudiantes) {
      setErrorQuitarEstudiante(bloqueoEstudiantes)
      return
    }
    let run: Awaited<ReturnType<typeof runSaga>>
    try {
      const saga = await buildEditarActividadSaga(values, {
        actividad,
        unidades,
        instrumentosPermitidos: actividad.camposDisponibles?.evaluacion.instrumentosPermitidos,
      })
      run = await runSaga(saga, { continueOnError: false })
    } catch (error) {
      return avisarErrorGuardado(mensajeErrorSaga(error))
    }

    if (run.queued) {
      queueNotice(run.queuedFrom === 0 ? SAGA_QUEUED_MESSAGE : SAGA_PARTIAL_QUEUED_MESSAGE)
      setIsDirty(false)
      onClose()
      return
    }

    const fallido = run.outcomes.find((o) => !o.ok)
    if (!fallido && cuestionarioPorGuardar(values, cuestionarioInicial)) {
      const motivo = await guardarCuestionario(actividad.id, values)
      if (motivo) {
        return avisarErrorGuardado(
          mensajeDatosGuardadosConFallo(`el cuestionario en línea (${motivo})`, rotuloActividad),
        )
      }
    }
    if (!fallido) {
      const motivo = await guardarAdaptacionesCuestionario(actividad.id, values, {
        iniciales: actividadParaForm?.adaptaciones ?? [],
        asignados: actividad.estudiantesAsignados,
        guardadas: adaptacionesGuardadasCuestionario,
      })
      if (motivo) {
        return avisarErrorGuardado(
          mensajeDatosGuardadosConFallo(`las adaptaciones del cuestionario (${motivo})`, rotuloActividad),
        )
      }
    }
    if (fallido?.kind === SAGA_KINDS.actividadEstudiantes) {
      const detalle = getErrorMessage(fallido.error)
      if (esErrorQuitarEstudianteConAplicacion(detalle)) {
        setErrorQuitarEstudiante(detalle)
        return
      }
    }
    if (fallido) {
      const datosGuardados = run.outcomes.some((o) => o.ok && o.kind === SAGA_KINDS.actividadEditar)
      return avisarErrorGuardado(
        datosGuardados
          ? mensajeDatosGuardadosConFallo(fallosDeSaga([fallido], rotulosGuardado)[0], rotuloActividad)
          : getErrorMessage(fallido.error),
        fallido.kind === SAGA_KINDS.actividadInstrumento,
      )
    }

    const estudiantes = run.outcomes.find((o) => o.kind === SAGA_KINDS.actividadEstudiantes)
    const avisoEstudiantes = estudiantes ? construirAvisoEstudiantes(estudiantes.result as SetEstudiantesResult, rotuloActividad) : ""
    const avisoRecursos = avisoRecursosOmitidos(recursosOmitidosDe(run.outcomes))
    const resultadoEditar = run.outcomes.find((o) => o.kind === SAGA_KINDS.actividadEditar)?.result
    // `aviso` del PUT (Regla 38): se suma al mensaje de éxito, que NoticeProvider muestra de a uno.
    queueNotice(
      mensajeActividadActualizada(avisoDeRespuesta(resultadoEditar), avisoEstudiantes, avisoRecursos, rotuloActividad),
    )
    setIsDirty(false)
    const replicas = replicasDeRespuesta(resultadoEditar)
    if (replicas.length > 0) {
      // FRM.9: se muestra qué réplicas recibieron el cambio antes de volver al listado.
      setResultadoReplicas(replicas)
      return
    }
    onClose()
  }

  const mostrarValidacion =
    !isPendingCompleto && !isLoadingPermiso && puedeAbrir && !!actividadParaForm && !!actividad?.requiereValidacion
  const formSoloLectura = soloLectura || !!bloqueoEdicion

  return {
    isDirty,
    setIsDirty,
    isLoadingPermiso,
    puedeAbrir,
    soloLectura,
    isPendingCompleto,
    actividadParaForm,
    bloqueoEdicion,
    formSoloLectura,
    mostrarValidacion,
    mostrarGuardar: isDirty && !formSoloLectura,
    guardando,
    escritura,
    resultadoReplicas,
    cerrarResultadoReplicas: () => {
      setResultadoReplicas(null)
      onClose()
    },
    errorQuitarEstudiante,
    cerrarErrorQuitarEstudiante: () => setErrorQuitarEstudiante(null),
    mensajeSinPermiso: mensajeSinPermisoEditar(rotuloActividad),
    handleSubmit,
  }
}
