import * as React from "react"

import { TableScreen, TableScreenActions, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { AccionBarra, AccionesSecundarias } from "@/components/layout/acciones-secundarias"
import { ExportDialog } from "@/components/export-dialog"
import { NoticeOutlet, NoticeProvider, useNotify } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { InfoIcon, PrinterIcon } from "@/components/ui/icons"
import {
  useAsistenciaDiariaCalendarioQuery,
  useAsistenciaDiariaGruposQuery,
} from "@/features/academic-management/asistencia/api/query/use-asistencia-diaria-query"
import type { EntradaDiaria } from "@/features/academic-management/asistencia/utils/asistencia-diaria"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { asistenciaRoute } from "@/router"
import { useAsistenciaAccess } from "@/features/academic-management/asistencia/hooks/use-es-docente"
import { useSedesOpcionesQuery } from "@/features/academic-management/asistencia/api/query/use-sedes-opciones-query"
import { useAsistenciaCalendarioQuery } from "@/features/academic-management/asistencia/api/query/use-asistencia-calendario-query"
import { useAsistenciaDiasInhabilesQuery, type DiaInhabil } from "@/features/academic-management/asistencia/api/query/use-asistencia-dias-inhabiles-query"
import { useAsistenciaResumenHorasQuery } from "@/features/academic-management/asistencia/api/query/use-asistencia-resumen-horas-query"
import { AsistenciaCambiosPendientesBanner } from "@/features/academic-management/asistencia/components/asistencia-cambios-pendientes-banner"
import { DialogRegistrarSesion } from "@/features/academic-management/asistencia/components/dialogs/dialog-registrar-sesion"
import { BotonParametrosAsistencia } from "@/features/academic-management/asistencia/components/dialogs/dialog-parametros-asistencia"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { AsistenciaSedeSelector } from "@/features/academic-management/asistencia/components/asistencia-sede-selector"
import { AsistenciaMonthDayPicker } from "@/features/academic-management/asistencia/components/asistencia-month-day-picker"
import {
  AsistenciaMonthGrid,
  type AsistenciaDayEntry,
} from "@/features/academic-management/asistencia/components/asistencia-month-grid"
import { agruparPorBloquesContinuos, compararPorHora } from "@/features/academic-management/asistencia/api/ui-mappings"
import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"
import {
  AsistenciaPorGrupoTab,
  type FiltrosPorGrupo,
  type ReportePorGrupo,
} from "@/features/academic-management/asistencia/components/asistencia-por-grupo-tab"
import { DatosDelBadge } from "@/components/offline/datos-del-badge"
import { useExportarPorGrupo } from "@/features/academic-management/asistencia/api/mutations/export"
import { TTL_OFFLINE } from "@/lib/offline/query-meta"
import { fechaResumen, toIsoDate } from "@/features/academic-management/asistencia/lib/fechas"


function fromIsoDate(fecha: string | undefined): Date {
  if (!fecha) return new Date()
  const [anio, mes, dia] = fecha.split("-").map(Number)
  const date = new Date(anio, mes - 1, dia)
  return Number.isNaN(date.getTime()) ? new Date() : date
}


export function AsistenciaPage() {
  return (
    <NoticeProvider>
      <AsistenciaPageContent />
    </NoticeProvider>
  )
}

function AsistenciaPageContent() {
  const { isDocente, isDirectorGrupo, puedeRegistrar, puedeAprobar } = useAsistenciaAccess()
  const { data: sedes } = useSedesOpcionesQuery()
  // A.4.PAR.1: Parámetros (Regla 122) con el menú oculto PARAM_AUSENTISMO; editar lo decide el back.
  const verParametros = useMenuPermission("PARAM_AUSENTISMO").puedeVer
  const navigate = asistenciaRoute.useNavigate()
  const search = asistenciaRoute.useSearch()
  const [sedeId, setSedeIdState] = React.useState<number | null>(search.sede ?? null)
  const [selectedDay, setSelectedDayState] = React.useState(() => fromIsoDate(search.fecha))
  const vista = search.vista ?? "calendario"
  const [reporte, setReporte] = React.useState<ReportePorGrupo | null>(null)
  // Asistencia por grupo en consulta (grupo Diaria de otra persona o Todas las asignaturas): lo avisa la pestaña.
  const [grupoSoloLectura, setGrupoSoloLectura] = React.useState(false)
  const { notify } = useNotify()
  const { mutate: exportarReporte, mutateAsync: exportarAsync, isPending: exportando } = useExportarPorGrupo()
  // Imprimir = reporte estructurado en PDF; Exportar = la tabla en PDF o Excel. Ambos quedan en la Bitácora.
  const exportar = (accion: "IMPRIMIR" | "EXPORTAR", format: "pdf" | "excel") => {
    if (!reporte) return
    exportarReporte(
      { reporte, accion, format },
      {
        onSuccess: (r) => notify(r.message, { variant: r.status === "ok" ? "success" : "error" }),
      },
    )
  }

  function setVista(next: "calendario" | "grupo") {
    navigate({ search: (prev) => ({ ...prev, vista: next }), replace: true })
  }

  function setFiltrosGrupo(next: FiltrosPorGrupo) {
    navigate({ search: (prev) => ({ ...prev, ...next }), replace: true })
  }

  function setSelectedDay(next: Date) {
    setSelectedDayState(next)
    navigate({
      search: (prev) => ({ ...prev, fecha: toIsoDate(next) }),
      replace: true,
    })
  }

  function setSedeId(next: number) {
    setSedeIdState(next)
    navigate({
      search: (prev) => ({ ...prev, sede: next }),
      replace: true,
    })
  }

  // Default a la primera sede del catálogo SOLO si la URL no trajo ninguna.
  React.useEffect(() => {
    if (sedeId === null && sedes && sedes.length > 0) {
      setSedeId(sedes[0].pk_sede)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sedeId, sedes])

  const anio = selectedDay.getFullYear()
  const mes = selectedDay.getMonth() + 1

  // Sin MIAS: el back ya acota lo visible por el alcance del usuario en la sede
  // y jornada de cada grupo (V542/V136); los roles del token no lo saben.
  const { data: sesiones, dataUpdatedAt: sesionesUpdatedAt } = useAsistenciaCalendarioQuery(
    { SEDE: sedeId ?? 0, ANIO: anio, MES: mes },
    sedeId !== null,
  )
  const { data: resumen } = useAsistenciaResumenHorasQuery(
    { SEDE: sedeId ?? 0, FECHA: fechaResumen(selectedDay) },
    sedeId !== null,
  )

  // Regla 76: lo que se ve no es lo que se marca. Un director de grupo ve todas
  // las asignaturas de su grupo y un coordinador toda su sede, pero solo el
  // docente marca las clases que dicta: esas ("mías", MIAS=true) se piden aparte
  // para no ofrecer la acción de escritura sobre lo ajeno.
  const { data: misSesiones } = useAsistenciaCalendarioQuery(
    { SEDE: sedeId ?? 0, ANIO: anio, MES: mes, MIAS: true },
    sedeId !== null && isDocente,
  )
  const clavesPropias = (() => {
    if (!isDocente) return null
    const set = new Set<string>()
    for (const s of misSesiones ?? []) {
      set.add(s.es_formativa ? `${s.fk_grupo}-act-${s.fk_tactividad}` : `${s.fk_grupo}-asig-${s.fk_asignatura}`)
    }
    return set
  })()

  function puedeEditarSesion(s: { fkGrupo: number; fkAsignatura: number; fkActividad: number | null; esFormativa: boolean }): boolean {
    if (!isDocente) return false
    const clave = s.esFormativa ? `${s.fkGrupo}-act-${s.fkActividad}` : `${s.fkGrupo}-asig-${s.fkAsignatura}`
    return clavesPropias?.has(clave) ?? false
  }

  // Regla 115: los grupos en modo Diaria del Responsable de grupo, una entrada por día hábil.
  const { data: diariasMes } = useAsistenciaDiariaCalendarioQuery(
    { SEDE: sedeId ?? 0, ANIO: anio, MES: mes },
    sedeId != null && puedeRegistrar,
  )
  const diarias = (() => {
    const map = new Map<number, EntradaDiaria[]>()
    for (const d of diariasMes ?? []) {
      const day = Number(d.fecha.split("-")[2])
      map.set(day, [...(map.get(day) ?? []), d])
    }
    return map
  })()
  const gruposDiarios = [...new Set((diariasMes ?? []).map((d) => d.etiqueta))]
  // Regla 76: sin clases propias que marcar ni planilla diaria que registrar, el calendario es solo consulta.
  const soloLecturaCalendario =
    !puedeRegistrar || (!isDocente && diariasMes !== undefined && gruposDiarios.length === 0)
  const tituloSoloLectura = vista === "grupo" ? !puedeRegistrar || grupoSoloLectura : soloLecturaCalendario
  // A.4.GRU.1a: con un grupo Diaria elegido en Asistencia por grupo no hay «Registrar sesión».
  const { data: gruposModoDiaria } = useAsistenciaDiariaGruposQuery(vista === "grupo" ? sedeId : null)
  const grupoDiarioElegido =
    vista === "grupo" && search.grupo != null && (gruposModoDiaria ?? []).some((g) => g.fk_tgrupo === search.grupo)

  const { data: diasInhabiles } = useAsistenciaDiasInhabilesQuery(
    { SEDE: sedeId ?? 0, ANIO: anio, MES: mes },
    sedeId != null,
  )
  const inhabiles = (() => {
    const map = new Map<number, DiaInhabil[]>()
    for (const d of diasInhabiles ?? []) {
      const day = Number(d.fecha.split("-")[2])
      map.set(day, [...(map.get(day) ?? []), d])
    }
    return map
  })()

  const events = (() => {
    const map = new Map<number, AsistenciaDayEntry[]>()
    const porDia = new Map<number, SesionCalendario[]>()

    for (const sesion of sesiones ?? []) {
      const day = Number(sesion.fecha.split("-")[2])
      if (Number.isNaN(day)) continue
      const lista = porDia.get(day) ?? []
      lista.push(sesion)
      porDia.set(day, lista)
    }

    for (const [day, lista] of porDia) {
      map.set(
        day,
        // Mismo orden que "Asistencia manual": cronológico por hora de
        // inicio, no el orden de agrupación por asignatura/actividad que
        // devuelve `agruparPorBloquesContinuos`.
        agruparPorBloquesContinuos(lista)
          .sort(compararPorHora)
          .map((b) => ({
            id: b.esFormativa
              ? `${b.fkGrupo}-actividad-${b.fkActividad}-${b.fecha}`
              : `${b.fkGrupo}-${b.fkAsignatura}-${b.fecha}-${b.bloque}`,
            fecha: b.fecha,
            bloque: b.bloque,
            bloques: b.bloques,
            fkGrupo: b.fkGrupo,
            grupo: b.grupo,
            grado: b.grado,
            jornada: b.jornada,
            fkAsignatura: b.fkAsignatura,
            asignatura: b.asignatura,
            horaInicio: b.horaInicio,
            horaFin: b.horaFin,
            estado: b.estado,
            esFormativa: b.esFormativa,
            fkActividad: b.fkActividad,
            actividad: b.actividad,
            puedeEditar: puedeEditarSesion(b),
          })),
      )
    }
    return map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  })()

  return (
    <TableScreen>
      <TableScreenHeader>
        {/* Las acciones van en la línea bajo las pestañas, no en el título (CLAUDE.md §13). */}
        <TableScreenTitle>
          <span className="flex items-center gap-2">
            Asistencias
            {tituloSoloLectura && (
              <Badge variant="soft" color="neutral">
                Solo lectura
              </Badge>
            )}
          </span>
        </TableScreenTitle>
        <DatosDelBadge updatedAt={sesionesUpdatedAt} ttl={TTL_OFFLINE.grupo} className="mx-(--screen-spacing) mt-2" />
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody>
        <Tabs value={vista} onValueChange={(v) => setVista(v as "calendario" | "grupo")}>
          <TabsList>
            <TabsTrigger value="calendario">
              Calendario
            </TabsTrigger>
            <TabsTrigger value="grupo">
              Asistencia por grupo
            </TabsTrigger>
          </TabsList>
          {/* Línea de acciones bajo las pestañas: la sede a la izquierda; a la derecha las secundarias (en celular,
              en el ⋮ «Más acciones» si hay varias) y «Registrar sesión» al final. */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
            <div className="min-w-0 flex-1">
              <AsistenciaSedeSelector
                sedeId={sedeId}
                onChange={(next) => {
                  setSedeId(next)
                  setFiltrosGrupo({ grupo: undefined, asignatura: undefined, periodo: undefined })
                }}
              />
            </div>
            <TableScreenActions>
              {verParametros && sedeId != null && <BotonParametrosAsistencia sede={sedeId} />}
              {vista === "grupo" && (
                <AccionesSecundarias>
                  <AccionBarra
                    icono={<PrinterIcon />}
                    texto="Imprimir"
                    disabled={!reporte || exportando}
                    onClick={() => exportar("IMPRIMIR", "pdf")}
                  />
                  <ExportDialog
                    label="Exportar asistencia del grupo"
                    description="Exporta la tabla de asistencia del grupo elegido."
                    texto="Exportar"
                    disabled={!reporte || exportando}
                    // Deshabilitado sin reporte: aquí siempre lo hay.
                    onExport={(format) => exportarAsync({ reporte: reporte!, accion: "EXPORTAR", format })}
                  />
                </AccionesSecundarias>
              )}
              {/* Regla 76: «Registrar sesión» es solo del Responsable de enseñanza y solo en Asistencia por grupo. */}
              {isDocente && vista === "grupo" && sedeId != null && !grupoDiarioElegido && (
                <DialogRegistrarSesion
                  sede={sedeId}
                  grupoInicial={search.grupo}
                  asignaturaInicial={typeof search.asignatura === "number" ? search.asignatura : undefined}
                />
              )}
            </TableScreenActions>
          </div>
          <TabsContent value="grupo">
            <AsistenciaPorGrupoTab
              sede={sedeId}
              filtros={{ grupo: search.grupo, asignatura: search.asignatura, periodo: search.periodo }}
              onFiltros={setFiltrosGrupo}
              soloLasQueDicta={isDocente && !isDirectorGrupo}
              puedeAbrirPlanilla={puedeRegistrar}
              onReporte={setReporte}
              onSoloLectura={setGrupoSoloLectura}
            />
          </TabsContent>
          <TabsContent value="calendario">
        {/* A.4.CAL.1: Hoy, el mes y el contador de pendientes, con la ayuda debajo (sin tarjetas de resumen). */}
        <div className="mb-2 flex flex-wrap items-center gap-3">
          <Button variant="outline" color="neutral" size="sm" onClick={() => setSelectedDay(new Date())}>
            Hoy
          </Button>
          <AsistenciaMonthDayPicker selected={selectedDay} onSelect={setSelectedDay} />
          {/* Regla 108: los días inhábiles no generan Pendiente. El back lo cuenta por mes (pendientes_mes). */}
          <span className="ml-auto text-sm text-muted-foreground">
            Asistencias pendientes: <b className="text-foreground">{resumen?.pendientes_mes ?? 0}</b>
          </span>
        </div>
        <Alert variant="info" className="mb-4">
          <InfoIcon />
          <AlertDescription>
            {soloLecturaCalendario
              ? "Elija un día con clases, hasta hoy, para consultar su asistencia en solo lectura."
              : "Elija un día con clases, hasta hoy, para registrar o corregir su asistencia. En un período No calificable, la corrección y el registro de una sesión pendiente se envían a aprobación."}
          </AlertDescription>
        </Alert>

        {puedeAprobar && <AsistenciaCambiosPendientesBanner />}

        {gruposDiarios.length > 0 && (
          <Alert variant="info" className="mb-4">
            <InfoIcon />
            <AlertDescription>
              {isDirectorGrupo ? (gruposDiarios.length === 1 ? "Su grupo " : "Sus grupos ") : gruposDiarios.length === 1 ? "El grupo " : "Los grupos "}
              <b>{gruposDiarios.join(", ")}</b>
              {gruposDiarios.length === 1 ? " registra" : " registran"} la asistencia una vez por día, para todo el grupo
              (modo Diaria). Elija un día hábil, hasta hoy, para registrar o corregir su planilla; los grupos en modo
              Por clase siguen mostrando sus clases por asignatura.
            </AlertDescription>
          </Alert>
        )}

        <AsistenciaMonthGrid
          month={new Date(selectedDay.getFullYear(), selectedDay.getMonth(), 1)}
          events={events}
          inhabiles={inhabiles}
          manualSede={sedeId ?? 0}
          restrictedView={!puedeRegistrar}
          diarias={diarias}
          cargando={sesiones === undefined}
        />
        {/* Leyenda de A.4.CAL.1 (y la de la planilla diaria, A.4.CAL.1a, si hay grupos en modo Diaria). */}
        <ul className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <Badge variant="soft" color="success" className="px-1.5 py-0 text-[11px]">Registrada</Badge>{" "}
              {gruposDiarios.length > 0 ? "sesión o planilla del día guardada" : "sesión guardada"}
            </li>
            <li className="flex items-center gap-1.5">
              <Badge variant="soft" color="warning" className="px-1.5 py-0 text-[11px]">Pendiente</Badge>{" "}
              {gruposDiarios.length > 0
                ? "clase dictada sin sesión de asistencia o día hábil sin planilla"
                : "clase dictada sin sesión de asistencia"}
            </li>
            <li className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-4 rounded-sm bg-muted ring-1 ring-border" /> Día inhábil, sin clases o
              futuro: no se puede elegir
            </li>
        </ul>
          </TabsContent>
        </Tabs>
      </TableScreenBody>
    </TableScreen>
  )
}
