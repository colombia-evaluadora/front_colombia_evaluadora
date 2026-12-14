import * as React from "react"
import { useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon } from "@/components/ui/icons"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { PlaneadorCalendario } from "@/features/planeador/components/calendario/planeador-calendario"
import {
  usePlaneadorCalendarioVista,
  type PlaneadorCalendarioVista,
} from "@/features/planeador/hooks/use-planeador-calendario-vista"
import type { ActividadStatus } from "@/features/planeador/api/types/actividad"
import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"
import { seguimientoEnsenanzaAgendaRoute } from "@/router"

import { useSeguimientoOpcionesQuery } from "@/features/academic-management/seguimiento-ensenanza/api/query/use-seguimiento-opciones-query"
import { useSeguimientoAgendaDatos } from "@/features/academic-management/seguimiento-ensenanza/hooks/use-seguimiento-agenda-datos"
import { periodosDeSede } from "@/features/academic-management/seguimiento-ensenanza/lib/opciones-panel"
import {
  etiquetaFilaAgenda,
  vacioAgenda,
} from "@/features/academic-management/seguimiento-ensenanza/lib/rotulos-seguimiento"

/** A.3.AGE.1: agenda de un Responsable de enseñanza, solo lectura: sin crear; abre el detalle de la actividad y la planilla de la clase. */
export function SeguimientoAgendaPage() {
  const { funcionarioId } = seguimientoEnsenanzaAgendaRoute.useParams()
  const { docente, sede, periodo } = seguimientoEnsenanzaAgendaRoute.useSearch()
  const navigate = useNavigate()
  const navigateAgenda = seguimientoEnsenanzaAgendaRoute.useNavigate()
  const router = useRouter()
  const canGoBack = useCanGoBack()
  const vistaLocal = usePlaneadorCalendarioVista()
  const opciones = useSeguimientoOpcionesQuery()
  const [estado, setEstado] = React.useState<ActividadStatus | undefined>()

  // El período vive en la URL: sobrevive a abrir una actividad o una clase y volver.
  // Las opciones de Grado/Grupo y Área salen de lo visible: al cambiar de ventana o de período se quitan.
  const soltarGrupoYArea = () => vistaLocal.setFiltros({ ...vistaLocal.filtros, grupoId: undefined, asignaturaId: undefined })
  const vista: PlaneadorCalendarioVista = {
    ...vistaLocal,
    filtros: { ...vistaLocal.filtros, periodoId: periodo },
    setVista: (v) => {
      soltarGrupoYArea()
      vistaLocal.setVista(v)
    },
    irHoy: () => {
      soltarGrupoYArea()
      vistaLocal.irHoy()
    },
    mover: (sentido) => {
      soltarGrupoYArea()
      vistaLocal.mover(sentido)
    },
    setFiltros: (filtros) => {
      if (filtros.periodoId === periodo) return vistaLocal.setFiltros(filtros)
      vistaLocal.setFiltros({ periodoId: filtros.periodoId })
      navigateAgenda({ search: (prev) => ({ ...prev, periodo: filtros.periodoId }), replace: true })
    },
  }
  const periodos = periodosDeSede(opciones.data?.periodos ?? [], sede)
  const datos = useSeguimientoAgendaDatos(Number(funcionarioId), vista)
  const error = datos.errores.find((e) => e != null)
  const plural = datos.rotulosPlural || undefined

  const abrirActividad = (id: number) =>
    navigate({
      to: paths.app.planeadorActividades.getHref(),
      search: { pestana: "ejecuciones", actividad: String(id), docente: Number(funcionarioId), sede },
    } as never)
  const abrirClase = (clase: SesionCalendario) =>
    navigate({
      to: paths.app.asistenciaManual.getHref(),
      search: { fecha: clase.fecha, sede, grupo: clase.fk_grupo, asignatura: clase.fk_asignatura, desde: "seguimiento" },
    } as never)

  // Vuelve al listado tal como se dejó (filtros y página); con enlace directo, al listado sin filtros.
  const volver = () => (canGoBack ? router.history.back() : navigate({ to: paths.app.seguimientoEnsenanza.getHref() }))

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Seguimiento de la enseñanza"
          action={
            <Button variant="outline" color="neutral" onClick={volver}>
              <ArrowLeftIcon data-icon="inline-start" />
              Volver
            </Button>
          }
        >
          <span className="inline-flex flex-wrap items-center gap-2">
            {docente || "Responsable de enseñanza"}
            <Badge variant="soft" color="neutral">
              Solo lectura
            </Badge>
          </span>
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody>
        {error != null && (
          <p role="alert" className="text-destructive mb-4 text-sm">
            {getErrorMessage(error)}
          </p>
        )}
        <PlaneadorCalendario
          vista={vista}
          datos={datos}
          periodos={periodos}
          estado={estado}
          onEstado={setEstado}
          etiquetaActividades={etiquetaFilaAgenda(plural)}
          textoVacio={vacioAgenda(plural)}
          ayuda="Pulse una barra para ver su detalle y una clase para ver su asistencia. Los días sin clase o inhábiles se ven atenuados."
          onAbrirActividad={abrirActividad}
          // La planilla exige la sede; una URL sin ella (enlace directo) deja la clase sin acción.
          onAbrirClase={sede == null ? undefined : abrirClase}
        />
      </TableScreenBody>
    </TableScreen>
  )
}
