import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

import type { SolicitudEstudiante } from "@/features/planeador/api/types/aprobacion"
import type { CalificacionEstudiante } from "@/features/planeador/api/types/calificacion"
import type { ColumnaCriterio } from "@/features/planeador/components/planilla/celdas-criterio"
import { etiquetaEstadoResultado } from "@/features/planeador/components/planilla/resultado-estudiante"
import { compararCriterios, etiquetaTotal, etiquetaTotalPropuesto, totalCambia } from "@/features/planeador/lib/aprobacion-correccion"

export const CAMBIADA = "border border-orange-stroke bg-orange-22"

interface FilaPlanilla {
  clave: string
  estudiante: string
  planilla: CalificacionEstudiante | null
  solicitud: SolicitudEstudiante | null
}

function estadoResultado(e: CalificacionEstudiante | null): string {
  const estado = e?.estadoResultado
  return estado === "NO_PRESENTO" || estado === "NO_ASISTIO_JUSTIFICADA" || estado === "NO_ASISTIO_NO_JUSTIFICADA"
    ? etiquetaEstadoResultado(estado)
    : "—"
}

/** Quitar o poner No presentó / No asistido viaja como captura ESTADO: esa es la novedad que se aprueba. */
function CeldaEstado({ planilla, solicitud }: { planilla: CalificacionEstudiante | null; solicitud: SolicitudEstudiante | null }) {
  const vigente = estadoResultado(planilla)
  const captura = solicitud?.propuesto?.capturas?.findLast((c) => c.operacion === "ESTADO")
  const nuevo = captura
    ? estadoResultado({ estadoResultado: captura.estado } as CalificacionEstudiante)
    : vigente
  const cambia = nuevo !== vigente
  return (
    <td className={cn("px-3 py-2 align-top", cambia && CAMBIADA)}>
      <Cambio nuevo={nuevo} anterior={vigente} cambio={cambia} />
    </td>
  )
}

function valorVigente(columna: ColumnaCriterio, e: CalificacionEstudiante | null): string {
  const nota = e?.notas.find((n) => n.criterioId === columna.criterioId)
  return nota ? columna.etiquetaValor(nota) : "—"
}

function totalVigente(e: CalificacionEstudiante | null): string {
  return e?.calificacion != null ? etiquetaTotal({ porcentaje: e.calificacion, nota: e.notaHomologada ?? null, valoracion: null }) : "—"
}

function Cambio({ nuevo, anterior, cambio, alinear }: { nuevo: string; anterior: string; cambio: boolean; alinear?: "right" }) {
  if (!cambio) return <>{nuevo}</>
  return (
    <span className={cn("block", alinear === "right" && "text-right")}>
      <span className="block font-bold">{nuevo}</span>
      <span className="block text-xs text-muted-foreground line-through">{anterior}</span>
    </span>
  )
}

interface TablaCorreccionResultadoProps {
  solicitudes: SolicitudEstudiante[]
  planilla: CalificacionEstudiante[] | undefined
  columnas: ColumnaCriterio[]
}

/** A.2.APR.1: la planilla del grupo con la corrección resaltada; los valores del corregido salen de la solicitud. */
export function TablaCorreccionResultado({ solicitudes, planilla, columnas }: TablaCorreccionResultadoProps) {
  const porActividadEstudiante = new Map(solicitudes.map((s) => [s.pkActividadEstudiante, s]))
  const filas: FilaPlanilla[] =
    planilla && planilla.length > 0
      ? planilla.map((e) => ({
          clave: String(e.id),
          estudiante: `${e.nombres} ${e.apellidos}`.trim(),
          planilla: e,
          solicitud: porActividadEstudiante.get(e.id) ?? null,
        }))
      : solicitudes.map((s) => ({ clave: String(s.pkSolicitud), estudiante: s.estudiante, planilla: null, solicitud: s }))
  const conPlanilla = planilla != null && planilla.length > 0
  const criterios = conPlanilla ? columnas : []

  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted text-left">
          <tr>
            <th className="px-3 py-2 font-semibold">Estudiante</th>
            {criterios.map((c) => (
              <th key={c.id} className="px-3 py-2 font-semibold">
                {c.titulo}
              </th>
            ))}
            <th className="px-3 py-2 text-right font-semibold">Total</th>
            {conPlanilla && <th className="px-3 py-2 font-semibold">Estado del resultado</th>}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => {
            const s = f.solicitud
            const celdas = s ? compararCriterios(columnas, s.anterior, s.propuesto) : null
            const cambiaTotal = s ? totalCambia(s) : false
            return (
              <FilaCorreccion key={f.clave} fila={f} cuantasColumnas={criterios.length + (conPlanilla ? 3 : 2)}>
                {criterios.map((c) => {
                  const celda = celdas?.find((x) => x.criterioId === c.criterioId)
                  return (
                    <td key={c.id} className={cn("px-3 py-2 align-top", celda?.cambio && CAMBIADA)}>
                      {celda ? <Cambio nuevo={celda.nuevo} anterior={celda.anterior} cambio={celda.cambio} /> : valorVigente(c, f.planilla)}
                    </td>
                  )
                })}
                <td className={cn("px-3 py-2 text-right align-top", cambiaTotal && CAMBIADA)}>
                  {s ? (
                    <Cambio
                      nuevo={etiquetaTotalPropuesto(s.propuesto)}
                      anterior={etiquetaTotal(s.anterior)}
                      cambio={cambiaTotal}
                      alinear="right"
                    />
                  ) : (
                    totalVigente(f.planilla)
                  )}
                </td>
                {conPlanilla && <CeldaEstado planilla={f.planilla} solicitud={s} />}
              </FilaCorreccion>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function FilaCorreccion({
  fila,
  cuantasColumnas,
  children,
}: {
  fila: FilaPlanilla
  cuantasColumnas: number
  children: ReactNode
}) {
  return (
    <>
      <tr className="border-t border-border">
        <td className="px-3 py-2 align-top font-semibold">{fila.estudiante}</td>
        {children}
      </tr>
      {fila.solicitud?.motivo && (
        <tr className="bg-muted/40">
          <td colSpan={cuantasColumnas} className="px-3 py-2 text-sm">
            <span className="font-semibold">Motivo de la corrección:</span> {fila.solicitud.motivo}
          </td>
        </tr>
      )}
    </>
  )
}
