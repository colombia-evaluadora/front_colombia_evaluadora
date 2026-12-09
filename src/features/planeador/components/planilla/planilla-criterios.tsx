"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTable } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { Badge } from "@/components/ui/badge"
import { AccessibilityIcon, ChatTextIcon, CheckIcon, LockIcon, TrashIcon } from "@/components/ui/icons"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"

import { useCalificarCeldaMutation } from "@/features/planeador/api/mutations/use-calificar-celda"
import { useEstadoResultadoMutation } from "@/features/planeador/api/mutations/use-estado-resultado"
import { useInstrumentoActividadQuery } from "@/features/planeador/api/query/use-instrumento-actividad-query"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import type { CalificacionEstudiante, NotaCriterio } from "@/features/planeador/api/types/calificacion"
import { bloqueoCalificar, tieneResultadoReal } from "@/features/planeador/api/types/calificacion"
import { buildCalificarCeldaInput } from "@/features/planeador/components/planilla/celda-nota-popover"
import { BotonAdaptacion } from "@/features/planeador/components/planilla/dialog-adaptacion-estudiante"
import {
  APROBACION,
  describirCambioCriterio,
  etiquetaEstadoResultado,
  valorActualEstudiante,
} from "@/features/planeador/components/planilla/resultado-estudiante"
import { abreviarEstadoMatricula } from "@/features/planeador/lib/estado-matricula"
import { formatoNotaUnDecimal } from "@/features/planeador/lib/formato-resultados"
import { CeldaEstadoResultado, type EstadoEscribible } from "@/features/planeador/components/planilla/celda-estado-resultado"
import { columnasDeInstrumento } from "@/features/planeador/components/planilla/celdas-criterio"
import { DialogCorregirResultado } from "@/features/planeador/components/planilla/dialog-corregir-resultado"
import { instrumentoCompletitud, resolverInstrumentoEfectivo } from "@/features/planeador/components/planilla/instrumento-grading"

interface PlanillaCriteriosProps {
  actividad: Actividad
  estudiantes: CalificacionEstudiante[]
  periodoCerrado: boolean
  esRecuperacion: boolean
  periodoNombre: string | null
  tieneEspacio: boolean
  onEliminar: (estudiante: CalificacionEstudiante) => void
  onVerAdaptacion: (estudiante: CalificacionEstudiante) => void
  onVerParticipaciones: (estudiante: CalificacionEstudiante) => void
  onGuardado: () => void
}

type Correccion =
  | { tipo: "nota"; estudianteId: number; notas: NotaCriterio[] }
  | { tipo: "estado"; estudianteId: number; estado: EstadoEscribible }

const MOTIVO_SIN_CONFIGURAR = "El instrumento de esta actividad no está configurado."
const nombreDe = (e: CalificacionEstudiante) => `${e.nombres} ${e.apellidos}`.trim()
const esSoloLectura = (e: CalificacionEstudiante) => e.cursando === false || e.homologada === true || e.pendienteNivelacion === true

export function PlanillaCriterios(props: PlanillaCriteriosProps) {
  return (
    <TablePaginationProvider defaultPageSize={30}>
      <Planilla {...props} />
    </TablePaginationProvider>
  )
}

function Planilla({
  actividad,
  estudiantes,
  periodoCerrado,
  esRecuperacion,
  periodoNombre,
  tieneEspacio,
  onEliminar,
  onVerAdaptacion,
  onVerParticipaciones,
  onGuardado,
}: PlanillaCriteriosProps) {
  const { notify } = useNotify()
  const enLinea = useOnlineOnly()
  const filtros = useTablePagination()
  const { data: instrumento } = useInstrumentoActividadQuery(actividad.id)
  const columnasInstrumento = columnasDeInstrumento(instrumento)
  const esCotejo = resolverInstrumentoEfectivo(instrumento).tipo === "LISTA_COTEJO"
  const [borradores, setBorradores] = useState<Record<number, { base: string; notas: NotaCriterio[] }>>({})
  const sinConfigurar = instrumento?.instrumento != null && instrumento.instrumento !== "OTRO" && !instrumento.definicion
  const [correccion, setCorreccion] = useState<Correccion | null>(null)
  const [guardado, setGuardado] = useState(false)

  const pagina = estudiantes.slice(filtros.pageIndex * filtros.pageSize, (filtros.pageIndex + 1) * filtros.pageSize)

  const calificar = useCalificarCeldaMutation({
    mutationConfig: {
      onSuccess: () => {
        setGuardado(true)
        setCorreccion(null)
        onGuardado()
      },
      onError: (error, vars) => {
        setCorreccion(null)
        setBorradores((prev) => {
          const resto = { ...prev }
          delete resto[vars.pkTactividadEstudiante]
          return resto
        })
        notify(getErrorMessage(error), { variant: "error" })
      },
    },
  })
  const estado = useEstadoResultadoMutation({
    mutationConfig: {
      onSuccess: () => {
        setGuardado(true)
        setCorreccion(null)
      },
      onError: (error) => {
        setCorreccion(null)
        notify(getErrorMessage(error), { variant: "error" })
      },
    },
  })

  const ocupado = calificar.isPending || estado.isPending
  const porId = (id: number) => estudiantes.find((e) => e.id === id)
  const requiereMotivo = (e: CalificacionEstudiante) =>
    e.registrado === true &&
    (periodoCerrado || (esRecuperacion && (e.estadoAprobacion === "APROBADO" || e.estadoAprobacion === "RECHAZADO")))

  function enviarNota(e: CalificacionEstudiante, notas: NotaCriterio[], motivo?: string) {
    if (!instrumento) return
    const fecha = e.fechaAsistencia ?? actividad.fechaInicio
    // Desmarcar todo en una lista de cotejo es una captura válida (0 %).
    const input = esCotejo
      ? ({ pkTactividadEstudiante: e.id, fecha, tipo: "LISTA_COTEJO", itemsMarcados: notas.map((n) => n.criterioId) } as const)
      : buildCalificarCeldaInput(instrumento, notas, e.id, fecha)
    if (input) calificar.mutate({ ...input, actividadId: actividad.id, motivo })
  }

  function cambiarNotas(e: CalificacionEstudiante, notas: NotaCriterio[]) {
    setGuardado(false)
    setBorradores((prev) => ({ ...prev, [e.id]: { base: JSON.stringify(e.notas), notas } }))
    if (!esCotejo && !instrumentoCompletitud(instrumento, notas).completo) return
    if (requiereMotivo(e)) setCorreccion({ tipo: "nota", estudianteId: e.id, notas })
    else enviarNota(e, notas)
  }

  function cambiarEstado(e: CalificacionEstudiante, nuevo: EstadoEscribible, motivo?: string) {
    setGuardado(false)
    estado.mutate({ actividadId: actividad.id, pkTactividadEstudiante: e.id, estado: nuevo, motivo })
  }

  function pedirEstado(e: CalificacionEstudiante, nuevo: EstadoEscribible) {
    if (requiereMotivo(e)) setCorreccion({ tipo: "estado", estudianteId: e.id, estado: nuevo })
    else cambiarEstado(e, nuevo)
  }

  const columnas: ColumnDef<CalificacionEstudiante>[] = [
    {
      id: "estudiante",
      accessorFn: nombreDe,
      header: "Estudiante",
      meta: { label: "Estudiante" },
      cell: ({ row }) => (
        <CeldaNombre estudiante={row.original} actividad={actividad.nombre} onVerAdaptacion={onVerAdaptacion} />
      ),
    },
    ...(esRecuperacion
      ? [
          {
            id: "nota-original",
            accessorFn: (e: CalificacionEstudiante) => e.notaOriginal ?? "",
            header: "N. orig.",
            meta: { label: "Nota original" },
            cell: ({ row }: { row: { original: CalificacionEstudiante } }) => (
              <span className="block text-center tabular-nums">
                {row.original.notaOriginal != null ? `${row.original.notaOriginal} %` : "—"}
              </span>
            ),
          } satisfies ColumnDef<CalificacionEstudiante>,
        ]
      : []),
    ...columnasInstrumento.map(
      (c, indice): ColumnDef<CalificacionEstudiante> => ({
        id: c.id,
        accessorFn: () => "",
        meta: { label: c.titulo },
        header: () => (
          <span className="flex flex-col">
            <span>{c.titulo}</span>
            {c.maximo && <span className="text-muted-foreground text-xs font-normal">máx. {c.maximo}</span>}
          </span>
        ),
        cell: ({ row }) => {
          const e = row.original
          if (e.homologada || e.pendienteNivelacion) {
            return indice === 0 ? <ResultadoNoCapturable estudiante={e} /> : null
          }
          const motivo = sinConfigurar
            ? MOTIVO_SIN_CONFIGURAR
            : e.cursando === false
              ? "El estudiante ya no está Cursando."
              : (bloqueoCalificar(e) ?? enLinea.tooltip)
          const borrador = borradores[e.id]
          const notas = borrador && borrador.base === JSON.stringify(e.notas) ? borrador.notas : e.notas
          if (e.estadoResultado === "NO_PRESENTO" || e.estadoResultado?.startsWith("NO_ASISTIO")) {
            return <span className="text-muted-foreground block text-center">—</span>
          }
          return (
            <span className="block" title={motivo ?? undefined}>
              {c.render(notas, (next) => cambiarNotas(e, next), motivo != null || enLinea.disabled || ocupado)}
            </span>
          )
        },
      }),
    ),
    {
      id: "total",
      accessorFn: valor,
      header: "Total",
      meta: { label: "Total" },
      cell: ({ row }) => {
        const e = row.original
        if (e.homologada || e.pendienteNivelacion) return null
        const texto = valorActualEstudiante(e, actividad)
        return (
          <span className="flex items-center justify-end gap-1.5">
            {texto ? <span className="font-semibold whitespace-nowrap">{texto}</span> : e.estadoResultado === "PENDIENTE" || !e.registrado ? (
              <Badge variant="soft" color="warning">
                Pendiente de calificar
              </Badge>
            ) : (
              "—"
            )}
            {e.topeRecuperacion && (
              <Badge variant="soft" color="info">
                Tope de recuperación
              </Badge>
            )}
            {(e.puedeEliminar || e.esOrigenRefuerzo) && !esSoloLectura(e) && (
              <AccionesFila
                etiqueta={`Eliminar resultado de ${nombreDe(e)}`}
                acciones={[
                  {
                    id: "eliminar-total",
                    label: "Eliminar resultado",
                    icon: <TrashIcon />,
                    destructiva: true,
                    disabled: enLinea.disabled || ocupado,
                    motivo: enLinea.tooltip,
                    onSelect: () => onEliminar(e),
                  },
                ]}
              />
            )}
          </span>
        )
      },
    },
    {
      id: "estado-resultado",
      accessorFn: (e) => e.estadoResultado ?? "",
      header: "Estado del resultado",
      meta: { label: "Estado del resultado" },
      cell: ({ row }) => {
        const e = row.original
        if (e.homologada || e.pendienteNivelacion) return null
        const conNota = tieneResultadoReal(e)
        return (
          <CeldaEstadoResultado
            estado={e.estadoResultado}
            disabled={e.cursando === false || conNota || enLinea.disabled || ocupado}
            motivoBloqueo={conNota ? "Ya tiene resultado: elimínelo para marcar un estado." : null}
            onCambiar={(nuevo) => pedirEstado(e, nuevo)}
          />
        )
      },
    },
    ...(esRecuperacion
      ? [
          {
            id: "aprobacion",
            accessorFn: (e: CalificacionEstudiante) => e.estadoAprobacion ?? "",
            header: "Aprobación",
            meta: { label: "Aprobación" },
            cell: ({ row }: { row: { original: CalificacionEstudiante } }) => <CeldaAprobacion estudiante={row.original} />,
          } satisfies ColumnDef<CalificacionEstudiante>,
        ]
      : []),
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => {
        const e = row.original
        const habilitada = (e.puedeEliminar === true || e.esOrigenRefuerzo === true) && !esSoloLectura(e)
        return (
          <AccionesFila
            etiqueta={`Acciones de ${nombreDe(e)}`}
            acciones={[
              ...(tieneEspacio
                ? [
                    {
                      id: "participaciones",
                      label: "Ver participaciones",
                      icon: <ChatTextIcon />,
                      onSelect: () => onVerParticipaciones(e),
                    },
                  ]
                : []),
              {
                id: "eliminar",
                label: "Eliminar resultado",
                icon: <TrashIcon />,
                destructiva: true,
                disabled: !habilitada || enLinea.disabled || ocupado,
                motivo: !habilitada ? "No tiene resultado para eliminar." : enLinea.tooltip,
                onSelect: () => onEliminar(e),
              },
            ]}
          />
        )
      },
    },
  ]

  const { table } = useDataTable({
    columns: columnas,
    data: pagina,
    pageCount: Math.max(1, Math.ceil(estudiantes.length / filtros.pageSize)),
    getRowId: (e) => String(e.id),
    ...filtros,
  })

  const objetivo = correccion ? porId(correccion.estudianteId) : undefined
  const hayAdaptaciones = estudiantes.some((e) => e.tieneAdaptacion)

  function descripcionCorreccion(): string {
    if (!correccion || !objetivo) return ""
    if (correccion.tipo === "estado") {
      return `en el estado del resultado (${etiquetaEstadoResultado(objetivo.estadoResultado)} → ${etiquetaEstadoResultado(correccion.estado)})`
    }
    const cambio = describirCambioCriterio(columnasInstrumento, objetivo.notas, correccion.notas)
    return cambio ? `en ${cambio.criterio} (${cambio.anterior} → ${cambio.nuevo})` : ""
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="text-muted-foreground flex items-center justify-end gap-3 text-xs">
        {sinConfigurar && <span className="text-destructive">{MOTIVO_SIN_CONFIGURAR}</span>}
        <span>Cada celda se guarda al salir de ella.</span>
        <span className="flex items-center gap-1">
          {(calificar.isPending || estado.isPending) ? (
            "Guardando…"
          ) : guardado ? (
            <>
              <CheckIcon className="text-green size-3.5" />
              Guardado
            </>
          ) : null}
        </span>
      </div>
      <DataTable
        table={table}
        isPending={false}
        isError={false}
        onRetry={() => {}}
        isRowMuted={(row) => row.original.cursando === false}
      />
      <Pagination
        pageIndex={filtros.pageIndex}
        pageCount={table.getPageCount()}
        canPrev={filtros.pageIndex > 0}
        canNext={filtros.pageIndex + 1 < table.getPageCount()}
        totalCount={estudiantes.length}
        pageSize={filtros.pageSize}
        onPageChange={filtros.goToPage}
        onPageSizeChange={filtros.setPageSize}
      />
      <p className="text-muted-foreground text-xs">{estudiantes.length} estudiantes</p>
      {hayAdaptaciones && (
        <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <AccessibilityIcon className="text-primary size-4" />
          Adaptación activa: el estudiante tiene una versión modificada del instrumento.
        </p>
      )}
      <DialogCorregirResultado
        open={correccion != null}
        enviando={calificar.isPending || estado.isPending}
        descripcion={
          <p>
            El {periodoNombre ?? "periodo"} ya está No calificable. La corrección de {objetivo ? nombreDe(objetivo) : ""}{" "}
            {descripcionCorreccion()} necesita la aprobación del Supervisor de sede. Mientras tanto, sigue vigente el valor
            anterior.
          </p>
        }
        onEnviar={(motivo) => {
          if (!correccion || !objetivo) return
          if (correccion.tipo === "nota") enviarNota(objetivo, correccion.notas, motivo)
          else cambiarEstado(objetivo, correccion.estado, motivo)
        }}
        onCancelar={() => {
          if (correccion?.tipo === "nota") {
            setBorradores((prev) => {
              const resto = { ...prev }
              delete resto[correccion.estudianteId]
              return resto
            })
          }
          setCorreccion(null)
        }}
      />
    </div>
  )
}

function valor(e: CalificacionEstudiante): number {
  return e.calificacion ?? -1
}

interface CeldaNombreProps {
  estudiante: CalificacionEstudiante
  actividad: string
  onVerAdaptacion: (estudiante: CalificacionEstudiante) => void
}

function CeldaNombre({ estudiante, actividad, onVerAdaptacion }: CeldaNombreProps) {
  const cursando = estudiante.cursando !== false
  const abreviatura = abreviarEstadoMatricula(estudiante.estadoMatricula)
  const textoEstado = estudiante.estadoMatricula ? `${estudiante.estadoMatricula}: solo lectura` : "Solo lectura"
  return (
    <div className="flex flex-wrap items-center gap-1.5 whitespace-normal">
      <span className={cursando ? "font-medium" : "text-muted-foreground font-medium"}>{nombreDe(estudiante)}</span>
      {estudiante.tieneAdaptacion && (
        <BotonAdaptacion estudiante={nombreDe(estudiante)} actividad={actividad} onClick={() => onVerAdaptacion(estudiante)} />
      )}
      {!cursando && (
        <>
          {abreviatura && (
            <Badge variant="soft" color="neutral" title={estudiante.estadoMatricula ?? undefined} aria-label={estudiante.estadoMatricula ?? undefined}>
              {abreviatura}
            </Badge>
          )}
          <span title={textoEstado} className="inline-flex">
            <LockIcon className="text-muted-foreground size-4" aria-label={textoEstado} />
          </span>
        </>
      )}
    </div>
  )
}

/** REG.10: la fila no se captura; ocupa las celdas de criterio con la marca y el dato que explica por qué. */
function ResultadoNoCapturable({ estudiante }: { estudiante: CalificacionEstudiante }) {
  const detalle = estudiante.homologadaDetalle
  return (
    <div className="relative h-6">
      <div className="absolute inset-y-0 left-0 flex items-center gap-2 whitespace-nowrap">
        {estudiante.homologada ? (
          <>
            <Badge variant="soft" color="info">
              Homologada
            </Badge>
            {detalle && (
              <span className="text-muted-foreground text-sm">
                grupo {detalle.grupo ?? "—"} · definitiva del {detalle.periodo ?? "periodo"}:{" "}
                {detalle.nota != null ? formatoNotaUnDecimal(detalle.nota) : "—"}
              </span>
            )}
            <LockIcon className="text-muted-foreground size-4" aria-label="Solo lectura" />
          </>
        ) : (
          <Badge variant="soft" color="warning">
            Pendiente por nivelación{estudiante.periodoNombre ? ` — ${estudiante.periodoNombre}` : ""}
          </Badge>
        )}
      </div>
    </div>
  )
}

/** Estado de la nota de recuperación; — mientras no haya nota que enviar. */
function CeldaAprobacion({ estudiante }: { estudiante: CalificacionEstudiante }) {
  const estado = estudiante.estadoAprobacion
  const conNota = estudiante.estadoResultado === "CALIFICADO" && estudiante.registrado === true
  if (!estado || !conNota) return <span className="text-muted-foreground">—</span>
  const aprobacion = APROBACION[estado]
  return (
    <div className="flex flex-col items-start gap-1 whitespace-normal">
      <Badge variant="soft" color={aprobacion.color}>
        {aprobacion.etiqueta}
      </Badge>
      {estado === "RECHAZADO" && estudiante.motivoRechazo && (
        <span className="text-muted-foreground text-xs [overflow-wrap:anywhere]">Motivo: {estudiante.motivoRechazo}</span>
      )}
    </div>
  )
}
