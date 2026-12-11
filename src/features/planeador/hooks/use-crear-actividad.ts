import { useEffect } from "react"
import { useNavigate, useSearch } from "@tanstack/react-router"

import { queueNotice } from "@/components/notice/notice-context"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { useOfflineWritable } from "@/lib/offline/outbox/hooks"

import { useActividadesTabsQuery, type ActividadTab } from "@/features/planeador/api/query/use-actividades-tabs-query"
import { useUnidadesQuery } from "@/features/planeador/api/query/use-unidades-query"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import type { ResultadoGuardadoActividad } from "@/features/planeador/components/forms/form-editar-actividad"
import { useGuardarActividad, useResolverRotulosGuardado } from "@/features/planeador/hooks/use-guardar-actividad"
import { cuestionarioPorGuardar, useGuardarCuestionarioActividad } from "@/features/planeador/hooks/use-guardar-cuestionario-actividad"
import { usePlaneadorSoloLectura } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { falloRecursosOmitidos, mensajeCreada, mensajeCreadaConFallos } from "@/features/planeador/lib/actividad-guardado"
import { buildCrearActividadSaga } from "@/features/planeador/offline/build-sagas"
import { runSaga } from "@/features/planeador/offline/run-saga"
import {
  fallosDeSaga,
  mensajeErrorSaga,
  recursosOmitidosDe,
  SAGA_PARTIAL_QUEUED_MESSAGE,
  SAGA_QUEUED_MESSAGE,
} from "@/features/planeador/offline/saga-messages"

export interface UseCrearActividadResult {
  puedeCrear: boolean
  isLoadingPermiso: boolean
  /** Con `unidadId` se espera el listado: `defaultValues` se lee una sola vez al montar. */
  esperandoPreseleccion: boolean
  unidadPreseleccionada: UnidadTematica | undefined
  /** `yyyy-MM-dd`, desde el calendario mensual. */
  fechaInicio: string | undefined
  fechaCierre: string | undefined
  /** Pestaña de rótulo que acota Grado/Asignatura. */
  tab: ActividadTab | undefined
  guardando: boolean
  escritura: ReturnType<typeof useOfflineWritable>
  handleSubmit: (values: Actividad) => Promise<ResultadoGuardadoActividad | undefined>
}

/** Carga, permisos y guardado (saga offline) de la alta de actividad. Debe usarse bajo un `NoticeProvider`. */
export function useCrearActividad(formId: string): UseCrearActividadResult {
  const navigate = useNavigate()
  const { guardando, setGuardando, avisarErrorGuardado } = useGuardarActividad(formId)

  // El router solo gatea por sesión: sin "crear" (ya cargado) se redirige, cubre la entrada por URL directa.
  const { puedeCrear, puedeEditar, isLoading: isLoadingPermiso } = usePlaneadorSoloLectura()
  useEffect(() => {
    if (!isLoadingPermiso && !puedeCrear) {
      navigate({ to: paths.app.planeadorActividades.getHref(), replace: true })
    }
  }, [isLoadingPermiso, puedeCrear, navigate])

  // `unidadId` viene de "Agregar actividad" en una unidad; fechas, del calendario. `strict: false`: puede no haber search.
  const { unidadId, fechaInicio, fechaCierre, rotulo } = useSearch({ strict: false }) as {
    unidadId?: string
    fechaInicio?: string
    fechaCierre?: string
    rotulo?: string
  }
  // Pestaña de rótulo que acota Grado/Asignatura; con un solo rótulo se usa aunque falte `?rotulo=`.
  const { data: actividadTabs } = useActividadesTabsQuery()
  const tab: ActividadTab | undefined =
    actividadTabs?.find((t) => t.rotulo === rotulo) ?? (actividadTabs?.length === 1 ? actividadTabs[0] : undefined)
  // Resuelve los NOMBRES de grado/asignatura de la unidad preseleccionada (los ids casi nunca vienen del backend).
  const { data: unidadesResult, isPending: isPendingUnidades } = useUnidadesQuery()
  const unidadPreseleccionada = unidadId
    ? unidadesResult?.rows.find((u) => String(u.id) === unidadId)
    : undefined
  const esperandoPreseleccion = Boolean(unidadId) && isPendingUnidades

  const resolverRotulos = useResolverRotulosGuardado()
  const guardarCuestionario = useGuardarCuestionarioActividad()
  const escritura = useOfflineWritable("Necesitas conexión para guardar en este equipo.")

  // Saga offline con `Idempotency-Key` por paso; sin red lo pendiente queda en la outbox.
  // Fallos posteriores van por `queueNotice()`: `notify()` se pierde al navegar (bug de QA).
  async function handleSubmit(values: Actividad) {
    if (guardando) return
    setGuardando(true)
    // `.finally` y no `try/finally`: React Compiler no optimiza un try sin catch.
    return guardar(values).finally(() => setGuardando(false))
  }

  async function guardar(values: Actividad) {
    let run: Awaited<ReturnType<typeof runSaga>>
    try {
      run = await runSaga(await buildCrearActividadSaga(values), { continueOnError: true })
    } catch (error) {
      return avisarErrorGuardado(mensajeErrorSaga(error))
    }

    if (run.queued && run.queuedFrom === 0) {
      queueNotice(SAGA_QUEUED_MESSAGE)
      navigate({ to: paths.app.planeadorActividades.getHref() })
      return
    }
    const [creada] = run.outcomes
    if (!creada?.ok) {
      // El motivo del backend es accionable (qué instrumento o unidad lo impide).
      return avisarErrorGuardado(getErrorMessage(creada?.error))
    }
    const { id } = creada.result as { id: number }

    if (run.queued) {
      queueNotice(SAGA_PARTIAL_QUEUED_MESSAGE)
      navigate({ to: paths.app.planeadorActividades.getHref() })
      return
    }

    const rotulos = await resolverRotulos(values.gradoId, values.asignaturaId)
    const fallos = fallosDeSaga(run.outcomes, rotulos)
    const recursosOmitidos = recursosOmitidosDe(run.outcomes)
    if (recursosOmitidos.length > 0) fallos.push(falloRecursosOmitidos(recursosOmitidos))
    if (cuestionarioPorGuardar(values, undefined)) {
      const motivo = await guardarCuestionario(id, values)
      if (motivo) fallos.push(`el cuestionario en línea (${motivo})`)
    }

    // `queueNotice`: `navigate` desmonta este `NoticeProvider`.
    if (fallos.length > 0) {
      queueNotice(mensajeCreadaConFallos(fallos, rotulos.actividad), { variant: "error" })
      // A editar la recién creada: volver al alta la duplicaría.
      if (puedeEditar) {
        navigate({ to: paths.app.planeadorActividadEditar.getHref(String(id)) })
        return
      }
    } else {
      queueNotice(mensajeCreada(rotulos.actividad))
    }
    navigate({ to: paths.app.planeadorActividades.getHref() })
  }

  return {
    puedeCrear,
    isLoadingPermiso,
    esperandoPreseleccion,
    unidadPreseleccionada,
    fechaInicio,
    fechaCierre,
    tab,
    guardando,
    escritura,
    handleSubmit,
  }
}
