import * as React from "react"
import { useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon } from "@/components/ui/icons"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { PlaneadorSelectorNivel } from "@/features/planeador/components/planeador-selector-nivel"
import { PlaneadorCalendario } from "@/features/planeador/components/calendario/planeador-calendario"
import {
  usePlaneadorCalendarioVista,
  type PlaneadorCalendarioVista,
} from "@/features/planeador/hooks/use-planeador-calendario-vista"
import { todayDateOnly } from "@/features/academic-management/commons/utils/fechas"
import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"
import { seguimientoEnsenanzaAgendaRoute } from "@/router"

import { useSeguimientoOpcionesQuery } from "@/features/academic-management/seguimiento-ensenanza/api/query/use-seguimiento-opciones-query"
import { useSeguimientoAgendaDatos } from "@/features/academic-management/seguimiento-ensenanza/hooks/use-seguimiento-agenda-datos"
import { periodosDeSede } from "@/features/academic-management/seguimiento-ensenanza/lib/opciones-panel"
import {
  etiquetaFilaAgenda,
  vacioAgenda,
} from "@/features/academic-management/seguimiento-ensenanza/lib/rotulos-seguimiento"

// Las tarjetas de la agenda no filtran: no hay estado elegido ni quien lo cambie.
const sinFiltroDeEstado = () => undefined

/** A.3.AGE.1: agenda de un Responsable de enseñanza, solo lectura: sin crear; abre el detalle de la actividad y la planilla de la clase. */
export function SeguimientoAgendaPage() {
  const { funcionarioId } = seguimientoEnsenanzaAgendaRoute.useParams()
  const { sede, periodo, fecha, vista: vistaUrl } = seguimientoEnsenanzaAgendaRoute.useSearch()
  const navigate = useNavigate()
  const navigateAgenda = seguimientoEnsenanzaAgendaRoute.useNavigate()
  const router = useRouter()
  const canGoBack = useCanGoBack()
  // Período, semana o mes y vista siembran el estado desde la URL; el efecto de abajo los devuelve a ella.
  const vistaLocal = usePlaneadorCalendarioVista({ vista: vistaUrl, ancla: fecha, filtros: { periodoId: periodo } })
  const opciones = useSeguimientoOpcionesQuery()

  const { ancla, vista: vistaActual } = vistaLocal
  const periodoActual = vistaLocal.filtros.periodoId
  // Sobreviven a abrir una actividad o una clase y volver (`replace`: no llenan el historial). Una URL sin `fecha` es la semana de hoy.
  React.useEffect(() => {
    const enUrl = (fecha ?? todayDateOnly()) === ancla && (vistaUrl ?? "semana") === vistaActual && periodo === periodoActual
    if (enUrl) return
    navigateAgenda({ search: (prev) => ({ ...prev, fecha: ancla, vista: vistaActual, periodo: periodoActual }), replace: true })
  }, [ancla, vistaActual, periodoActual, fecha, vistaUrl, periodo, navigateAgenda])

  // Las opciones de Grado/Grupo y Área salen de lo visible: al cambiar de ventana o de período se quitan.
  const soltarGrupoYArea = () => vistaLocal.setFiltros({ ...vistaLocal.filtros, grupoId: undefined, asignaturaId: undefined })
  const vista: PlaneadorCalendarioVista = {
    ...vistaLocal,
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
    setFiltros: (filtros) =>
      vistaLocal.setFiltros(filtros.periodoId === periodoActual ? filtros : { periodoId: filtros.periodoId }),
  }
  const periodos = periodosDeSede(opciones.data?.periodos ?? [], sede)
  const [nivelElegido, setNivelElegido] = React.useState<number | undefined>(undefined)
  const datos = useSeguimientoAgendaDatos(Number(funcionarioId), vista, nivelElegido)
  const plural = datos.rotulosPlural || undefined
  const etiquetaActividades = etiquetaFilaAgenda(plural)
  const errores = [
    { consulta: etiquetaActividades, error: datos.errores[0] },
    { consulta: "Clases", error: datos.errores[1] },
    { consulta: "Contadores", error: datos.errores[2] },
  ].filter((e) => e.error != null)

  const abrirActividad = (id: number) =>
    navigate({
      to: paths.app.planeadorActividades.getHref(),
      search: { pestana: "ejecuciones", actividad: String(id), docente: Number(funcionarioId), sede },
    } as never)
  // La planilla exige la sede de la clase (un Responsable puede dictar en varias); la de la URL solo cubre un backend que no la mande.
  const abrirClase = (clase: SesionCalendario) => {
    const sedeClase = clase.fk_tsede ?? sede
    if (sedeClase == null) return
    navigate({
      to: paths.app.asistenciaManual.getHref(),
      search: { fecha: clase.fecha, sede: sedeClase, grupo: clase.fk_grupo, asignatura: clase.fk_asignatura, desde: "seguimiento" },
    } as never)
  }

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
            {datos.docenteNombre || "Responsable de enseñanza"}
            <Badge variant="soft" color="neutral">
              Solo lectura
            </Badge>
          </span>
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody>
        {errores.map(({ consulta, error }) => (
          <p key={consulta} role="alert" className="text-destructive mb-4 text-sm">
            {consulta}: {getErrorMessage(error)}
          </p>
        ))}
        {datos.hayVariosNiveles && (
          <div className="mb-4">
            <PlaneadorSelectorNivel niveles={datos.niveles} nivelId={datos.nivelId} onNivel={setNivelElegido} />
          </div>
        )}
        <PlaneadorCalendario
          vista={vista}
          datos={datos}
          periodos={periodos}
          estado={undefined}
          onEstado={sinFiltroDeEstado}
          contadoresInformativos
          periodoEfectivo={datos.periodoNombre}
          cargando={datos.cargando}
          horaSinCero
          etiquetaActividades={etiquetaActividades}
          textoVacio={vacioAgenda(plural)}
          ayuda="Pulse una barra para ver su detalle y una clase para ver su asistencia. Los días sin clase o inhábiles se ven atenuados."
          onAbrirActividad={abrirActividad}
          onAbrirClase={abrirClase}
        />
      </TableScreenBody>
    </TableScreen>
  )
}
