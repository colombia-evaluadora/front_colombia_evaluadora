import type { SelectOption } from "@/lib/catalog-options"
import { todayDateOnly } from "@/features/academic-management/commons/utils/fechas"
import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"
import type { ActividadStatus } from "@/features/planeador/api/types/actividad"
import { usePlaneadorPeriodosEvaluacionQuery } from "@/features/planeador/api/query/use-planeador-periodos-evaluacion-query"
import { CalendarioBarraHerramientas } from "@/features/planeador/components/calendario/calendario-barra-herramientas"
import { CalendarioContadores } from "@/features/planeador/components/calendario/calendario-contadores"
import { CalendarioMes } from "@/features/planeador/components/calendario/calendario-mes"
import { CalendarioSemana } from "@/features/planeador/components/calendario/calendario-semana"
import type { PlaneadorCalendarioDatos } from "@/features/planeador/hooks/use-planeador-calendario-datos"
import type { PlaneadorCalendarioVista } from "@/features/planeador/hooks/use-planeador-calendario-vista"
import { useCalendarioArrastre } from "@/features/planeador/hooks/use-calendario-arrastre"
import { clasesPorDia, diasConClase } from "@/features/planeador/lib/calendario-clases"
import { contenidoVisible } from "@/features/planeador/lib/calendario-contenido"
import { anclaParaPeriodo } from "@/features/planeador/lib/calendario-fechas"
import { primeraMayuscula, rotuloPorReferente } from "@/features/planeador/lib/calendario-niveles"

interface PlaneadorCalendarioProps {
  vista: PlaneadorCalendarioVista
  datos: PlaneadorCalendarioDatos
  /** Estado elegido en el filtro rápido (vive en `?estado=`). */
  estado: ActividadStatus | undefined
  onEstado: (estado: ActividadStatus | undefined) => void
  onAbrirActividad?: (id: number) => void
  onPrefetchActividad?: (id: number) => void
  onAbrirClase?: (clase: SesionCalendario) => void
  /** Crear con `fechaInicio = desde` y `fechaCierre = hasta` (un clic es un solo día); sin permiso, ausente. */
  onCrearRango?: (desde: string, hasta: string) => void
}

export function PlaneadorCalendario({
  vista,
  datos,
  estado,
  onEstado,
  onAbrirActividad,
  onPrefetchActividad,
  onAbrirClase,
  onCrearRango,
}: PlaneadorCalendarioProps) {
  const hoy = todayDateOnly()
  const { data: periodos = [] } = usePlaneadorPeriodosEvaluacionQuery()

  const { actividades, clases } = contenidoVisible({
    actividades: datos.actividades,
    clases: datos.clases,
    estado,
    soloAsistenciasPendientes: vista.soloAsistenciasPendientes,
    hoy,
  })
  const porDia = clasesPorDia(clases)
  const inhabiles = new Map(datos.diasInhabiles.map((d) => [d.fecha, d]))
  // Con un contador elegido el calendario oculta clases, pero un día con clase sigue siéndolo.
  const seleccionables = diasConClase(datos.clases, inhabiles)
  const arrastre = useCalendarioArrastre({ seleccionables, onCrear: onCrearRango })
  const todosLosNiveles = datos.hayVariosNiveles && datos.nivelId == null
  const tabsVisibles = datos.tabsVisibles

  const opcionesGrupo: SelectOption<number>[] = datos.grupos.map((g) => ({
    value: g.grupoId,
    label: `${g.gradoCodigo}-${g.grupoCodigo}`,
  }))
  const areas = new Map(tabsVisibles.flatMap((t) => t.asignaturas).map((a) => [a.id, a.nombre]))
  const opcionesArea: SelectOption<number>[] = [...areas].map(([value, label]) => ({ value, label }))
  const opcionesPeriodo: SelectOption<number>[] = periodos.map((p) => ({ value: p.id, label: p.nombre }))

  const vacio = actividades.length === 0 && clases.length === 0
  const etiquetaActividades = datos.rotulosPlural ? primeraMayuscula(datos.rotulosPlural) : "Actividades"
  const propsVista = {
    actividades,
    clasesPorDia: porDia,
    inhabiles,
    hoy,
    mostrarNivel: todosLosNiveles,
    rotuloPorReferente: rotuloPorReferente(datos.tabs),
    onAbrirActividad,
    onPrefetchActividad,
    onAbrirClase,
    seleccionables,
    arrastre: onCrearRango ? arrastre : undefined,
    onDia: onCrearRango && ((fecha: string) => onCrearRango(fecha, fecha)),
  }

  const cambiarFiltros: PlaneadorCalendarioVista["setFiltros"] = (filtros) => {
    vista.setFiltros(filtros)
    const periodo = periodos.find((p) => p.id === filtros.periodoId)
    if (periodo && filtros.periodoId !== vista.filtros.periodoId) {
      vista.setAncla(anclaParaPeriodo(periodo.startDate, periodo.endDate, hoy))
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <CalendarioContadores
        conteos={datos.conteos}
        estado={estado}
        soloAsistenciasPendientes={vista.soloAsistenciasPendientes}
        onEstado={(siguiente) => {
          if (siguiente && vista.soloAsistenciasPendientes) vista.alternarAsistenciasPendientes()
          onEstado(siguiente)
        }}
        onAsistenciasPendientes={() => {
          if (!vista.soloAsistenciasPendientes && estado) onEstado(undefined)
          vista.alternarAsistenciasPendientes()
        }}
      />
      <CalendarioBarraHerramientas
        estado={{ ...vista, setFiltros: cambiarFiltros }}
        opcionesGrupo={opcionesGrupo}
        opcionesArea={opcionesArea}
        opcionesPeriodo={opcionesPeriodo}
      />

      {vista.vista === "semana" ? (
        <CalendarioSemana ancla={vista.ancla} etiquetaActividades={etiquetaActividades} {...propsVista} />
      ) : (
        <CalendarioMes ancla={vista.ancla} {...propsVista} />
      )}

      {vacio && (
        <p className="text-muted-foreground text-center text-sm">
          No tiene {datos.rotulosPlural || "actividades"} ni clases en estas fechas.
        </p>
      )}
    </div>
  )
}
