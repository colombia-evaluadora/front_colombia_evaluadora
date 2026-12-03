import { createPortal } from "react-dom"
import { useMemo } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { PrinterIcon, XIcon } from "@/components/ui/icons"
import { LoadingLabel } from "@/components/offline/loading-label"
import { formatPersonShort } from "@/features/academic-management/commons/utils/persona"
import { ArchivoImage } from "@/features/files/components/archivo-image"
import { getErrorMessage } from "@/lib/api-client"
import { useUser } from "@/lib/auth"

import { useUnidadReporteQuery, type UnidadReporte } from "@/features/planeador/api/query/use-unidad-reporte-query"
import { useUnidadReferenteQuery } from "@/features/planeador/api/query/use-unidad-referente-query"
import { toUnidadTematica, type UnidadRealRow } from "@/features/planeador/api/query/use-unidades-query"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import { formatDate } from "@/features/academic-management/commons/utils/fechas"
import { formatoDecimal } from "@/features/academic-management/commons/utils/numeros"
import { deArticuloRotulo } from "@/features/academic-management/commons/utils/rotulos"

/** Estados derivados de la actividad (`fn_actividad_estado`): son cuatro fijos del dominio, no una lista editable. */
const ESTADOS: Record<string, string> = {
  FINALIZADA: "Finalizada",
  VENCIDA: "Vencida",
  EN_EVALUACION: "En evaluación",
  PENDIENTE_POR_EVALUAR: "Pendiente por evaluar",
}

interface ReporteNivel {
  valoracion: string
  indicador: string
  rangoMin?: number | null
  rangoMax?: number | null
}
interface ReporteCriterio {
  pk_tcriterio_unidad: number
  descripcion: string
  niveles: ReporteNivel[]
}
interface ReporteActividad {
  pk: number
  titulo: string
  tipo?: string | null
  instrumento?: string | null
  grupo?: string | null
  peso?: number | null
  puntaje?: number | null
  fechaInicio?: string | null
  fechaCierre?: string | null
  estado?: string | null
}
interface ReporteReferente {
  nombre?: string | null
  nivel_1_etiqueta?: string | null
  enunciados?: { pk: number; texto: string }[] | null
}

interface ReporteMembrete {
  establecimiento?: string | null
  establecimiento_dane?: string | null
  establecimiento_nit?: string | null
  sede?: string | null
  municipio?: string | null
  departamento?: string | null
  escudo_archivo?: number | string | null
}

/** Membrete (IMP.1): escudo, nombre del establecimiento y «DANE · NIT · Sede · Municipio»; lo que viene null se omite. */
function MembreteReporte({ membrete, generado, generadoPor }: { membrete: ReporteMembrete; generado: string; generadoPor: string }) {
  const escudo = membrete.escudo_archivo == null ? null : Number(membrete.escudo_archivo)
  const datos = [
    membrete.establecimiento_dane && `DANE ${membrete.establecimiento_dane}`,
    membrete.establecimiento_nit && `NIT ${membrete.establecimiento_nit}`,
    membrete.sede && `Sede ${membrete.sede}`,
    membrete.municipio,
  ].filter(Boolean)
  return (
    <div className="flex items-center gap-4 border-b pb-3">
      {escudo != null && Number.isFinite(escudo) && (
        <ArchivoImage archivoId={escudo} alt="Escudo del establecimiento" className="size-16 shrink-0" fallback={null} />
      )}
      <div className="flex-1">
        {membrete.establecimiento && <p className="text-base font-bold">{membrete.establecimiento}</p>}
        {datos.length > 0 && <p className="text-xs">{datos.join(" · ")}</p>}
      </div>
      <p className="text-right text-xs">{`Generado el ${generado}${generadoPor ? ` por ${generadoPor}` : ""}`}</p>
    </div>
  )
}

function diaMes(fecha: string | null | undefined): string {
  return fecha ? formatDate(fecha).slice(0, 5) : ""
}

/** «dd/mm/aaaa · hh:mm» a partir de `generadoEn` del backend (o la hora local si no viene). */
function formatoGenerado(valor: unknown, respaldo: Date): string {
  const fecha = typeof valor === "string" && !Number.isNaN(new Date(valor).getTime()) ? new Date(valor) : respaldo
  const dos = (n: number) => String(n).padStart(2, "0")
  return `${dos(fecha.getDate())}/${dos(fecha.getMonth() + 1)}/${fecha.getFullYear()} · ${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1">
      <h3 className="text-sm font-bold">{titulo}</h3>
      {children}
    </section>
  )
}

function Lista({ items }: { items: string[] }) {
  if (items.length === 0) return <p className="text-sm">—</p>
  return (
    <ul className="text-sm">
      {items.map((t, i) => (
        <li key={`${i}-${t}`}>· {t}</li>
      ))}
    </ul>
  )
}

interface UnidadReporteViewProps {
  unidadId: number
  /** Rótulo de la unidad («Unidad temática», «Proyecto pedagógico»). */
  rotuloUnidad: string
  /** Rótulo plural de la ejecución («Actividades», «Experiencias»). */
  rotuloEjecucionPlural: string
  onClose: () => void
}

/**
 * A.2.UNI.IMP: vista previa de impresión con los datos de `GET /:ID/reporte`. Hoja A4 de solo lectura a pantalla
 * completa; «Imprimir» llama a `window.print()` y el CSS de impresión deja solo la hoja.
 */
export function UnidadReporteView({ unidadId, rotuloUnidad, rotuloEjecucionPlural, onClose }: UnidadReporteViewProps) {
  const { data: reporte, isPending, isError, error } = useUnidadReporteQuery(unidadId)
  const { data: usuario } = useUser()
  const ahora = useMemo(() => new Date(), [])

  return createPortal(
    <div
      data-vista-impresion
      role="dialog"
      aria-modal="true"
      aria-label={`Vista previa de impresión · ${rotuloUnidad}`}
      tabIndex={-1}
      ref={(el) => el?.focus()}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      className="bg-muted fixed inset-0 z-50 overflow-auto outline-none"
    >
      <style>{`@media print {
        #root { display: none !important; }
        [data-vista-impresion] { position: static !important; overflow: visible !important; background: #fff !important; }
        [data-vista-impresion] .no-imprimir { display: none !important; }
        [data-vista-impresion] .hoja { box-shadow: none !important; margin: 0 !important; max-width: none !important; padding: 0 !important; }
        @page { size: A4 portrait; margin: 12mm; }
      }`}</style>
      <header className="no-imprimir bg-background sticky top-0 z-10 flex items-center justify-between gap-3 border-b px-6 py-3">
        <h2 className="text-lg font-bold">{`Vista previa de impresión · ${rotuloUnidad}`}</h2>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" color="neutral" size="sm" onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
          <Button type="button" color="primary" size="sm" disabled={!reporte} onClick={() => window.print()}>
            <PrinterIcon data-icon="inline-start" />
            Imprimir
          </Button>
        </div>
      </header>
      <div className="p-6 print:p-0">
        {isPending && (
          <p className="text-muted-foreground py-12 text-center text-sm">
            <LoadingLabel>Preparando el reporte…</LoadingLabel>
          </p>
        )}
        {isError && <p className="text-red py-12 text-center text-sm">{getErrorMessage(error)}</p>}
        {reporte && (
          <Hoja
            unidadId={unidadId}
            reporte={reporte}
            rotuloUnidad={rotuloUnidad}
            rotuloEjecucionPlural={rotuloEjecucionPlural}
            generadoPor={typeof reporte.generadoPor === "string" ? reporte.generadoPor : formatPersonShort(usuario?.name)}
            generado={formatoGenerado(reporte.generadoEn, ahora)}
          />
        )}
      </div>
    </div>,
    document.body,
  )
}

function Hoja({
  unidadId,
  reporte,
  rotuloUnidad,
  rotuloEjecucionPlural,
  generadoPor,
  generado,
}: {
  unidadId: number
  reporte: UnidadReporte
  rotuloUnidad: string
  rotuloEjecucionPlural: string
  generadoPor: string
  generado: string
}) {
  const unidad: UnidadTematica = toUnidadTematica(reporte.unidad as UnidadRealRow)
  const referente = (reporte.referente ?? {}) as ReporteReferente
  const criterios = (reporte.criterios ?? []) as ReporteCriterio[]
  const actividades = (reporte.actividades ?? []) as ReporteActividad[]
  const soloLoPropio = reporte.soloLoPropio === true
  const membrete = (reporte.membrete ?? {}) as ReporteMembrete
  const inicio = reporte.inicioPlaneacion as string | null | undefined
  const cierre = reporte.cierrePlaneacion as string | null | undefined
  // Misma fuente que el detalle y la ficha: el referente de la unidad.
  const { data: referenteUnidad } = useUnidadReferenteQuery(unidadId)
  const esFormativo = referenteUnidad?.esFormativo ?? false
  const muestraPeso = !esFormativo && actividades.some((a) => a.peso != null || a.puntaje != null)
  const nombresNiveles = criterios[0]?.niveles ?? []
  const propietario = unidad.docenteNombre ? formatPersonShort(unidad.docenteNombre) : ""
  const rotuloLower = rotuloUnidad.toLowerCase()

  return (
    <article className="hoja mx-auto flex max-w-[210mm] flex-col gap-5 bg-white p-8 text-black shadow">
      <MembreteReporte membrete={membrete} generado={generado} generadoPor={generadoPor} />
      <header className="border-b pb-3">
        <p className="text-xs tracking-wide uppercase">{rotuloUnidad}</p>
        <h1 className="text-xl font-bold">{unidad.nombre}</h1>
      </header>

      {soloLoPropio && (
        <Alert variant="info">
          <AlertDescription>
            {`${rotuloUnidad} de ${propietario}. Este reporte incluye solo lo que usted creó o vinculó: ${
              esFormativo ? "" : "los criterios que usan sus actividades, "
            }sus ${rotuloEjecucionPlural.toLowerCase()} y su ejecución.`}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-3">
        <p className="text-sm">
          {[
            unidad.nivelEnsenanza && `Nivel: ${unidad.nivelEnsenanza}`,
            propietario && `Propietario: ${propietario}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <p className="text-sm">
          {`Grado: ${unidad.grado} · ${unidad.rotuloArea ?? "Asignatura"}: ${unidad.asignatura}`}
        </p>
        <p className="text-sm">
          {`Inicio de la planeación: ${formatDate(inicio) || "—"} · Cierre de la planeación: ${formatDate(cierre) || "—"}`}
        </p>
        <Seccion titulo="Descripción">
          <p className="text-sm">{unidad.descripcion || "—"}</p>
        </Seccion>
        <Seccion titulo="Objetivos específicos">
          <Lista items={unidad.objetivos} />
        </Seccion>
        {unidad.contenidos.length > 0 && (
          <Seccion titulo={`Estructura ${deArticuloRotulo(rotuloUnidad)} ${rotuloLower}`}>
            <ul className="text-sm">
              {unidad.contenidos.map((c, i) => (
                <li key={`${i}-${c.titulo ?? ""}`}>
                  {c.titulo ? <strong>{`${c.titulo}: `}</strong> : null}
                  {c.descripcion}
                </li>
              ))}
            </ul>
          </Seccion>
        )}
        <Seccion titulo={referente.nivel_1_etiqueta ?? referente.nombre ?? "DBA"}>
          <Lista items={(referente.enunciados ?? []).map((e) => e.texto)} />
        </Seccion>
        {!esFormativo && (
          <Seccion titulo="Evaluación">
            <p className="text-sm">
              {`Forma de cálculo: ${unidad.calculoDefinitiva}`}
              {unidad.notaMaxima != null &&
                ` · Nota máxima en la asignatura: ${formatoDecimal(unidad.notaMaxima)}${
                  unidad.formatoMaximo != null ? ` de ${formatoDecimal(unidad.formatoMaximo)}` : ""
                }`}
            </p>
          </Seccion>
        )}
      </div>

      {!esFormativo && criterios.length > 0 && (
        <Seccion titulo={`Rúbricas ${deArticuloRotulo(rotuloUnidad)} ${rotuloLower}: criterios que usan sus actividades`}>
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                <th className="border p-1 text-left">Criterio</th>
                {nombresNiveles.map((n) => (
                  <th key={n.valoracion} className="border p-1 text-left">
                    {n.rangoMin != null && n.rangoMax != null
                      ? `${n.valoracion} · ${formatoDecimal(n.rangoMin)} – ${formatoDecimal(n.rangoMax)}`
                      : n.valoracion}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {criterios.map((c) => (
                <tr key={c.pk_tcriterio_unidad}>
                  <td className="border p-1 font-semibold">{c.descripcion}</td>
                  {c.niveles.map((n) => (
                    <td key={n.valoracion} className="border p-1">
                      {n.indicador}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs">Solo se imprimen los criterios asociados a sus actividades.</p>
        </Seccion>
      )}

      <Seccion titulo={soloLoPropio ? `${rotuloEjecucionPlural} planeadas (solo las suyas)` : `${rotuloEjecucionPlural} planeadas`}>
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              {["Nombre", "Tipo", ...(esFormativo ? [] : ["Instrumento"]), "Grupo", ...(muestraPeso ? ["Peso"] : []), "Fechas planeadas", "Estado"].map(
                (h) => (
                  <th key={h} className="border p-1 text-left">
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {actividades.map((a) => (
              <tr key={a.pk}>
                <td className="border p-1 font-semibold">{a.titulo}</td>
                <td className="border p-1">{a.tipo}</td>
                {!esFormativo && <td className="border p-1">{a.instrumento}</td>}
                <td className="border p-1">{a.grupo}</td>
                {muestraPeso && (
                  <td className="border p-1">
                    {a.peso != null ? `${formatoDecimal(a.peso)} %` : a.puntaje != null ? formatoDecimal(a.puntaje) : "—"}
                  </td>
                )}
                <td className="border p-1">{`${diaMes(a.fechaInicio)} – ${diaMes(a.fechaCierre)}`}</td>
                <td className="border p-1">{ESTADOS[a.estado ?? ""] ?? a.estado ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs">
          {`Planeación ${deArticuloRotulo(rotuloUnidad)} ${rotuloLower}: del ${formatDate(inicio) || "—"} al ${formatDate(cierre) || "—"}.`}
        </p>
      </Seccion>
    </article>
  )
}
