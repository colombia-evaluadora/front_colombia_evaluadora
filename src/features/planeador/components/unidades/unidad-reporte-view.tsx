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
import { deArticuloRotulo, terminacionRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { formaCalculoConRotulo } from "@/features/planeador/lib/metodo-calculo-info"
import {
  DetalleInstrumento,
  type DefinicionInstrumento,
} from "@/features/planeador/components/unidades/unidad-reporte-instrumento"
import {
  comillasCss,
  datosEncabezado,
  datosPie,
  ESTADOS_REPORTE as ESTADOS,
  type FormatoReporte,
} from "@/features/planeador/lib/unidad-reporte-formato"
import type {
  ReporteEjecucion,
  ReporteFicha,
  ReporteProposito,
  ReporteRotulos,
} from "@/features/planeador/api/query/use-unidad-reporte-query"
import {
  capitalizar,
  textoCriterio,
  textoItemsCumplidos,
  textoRegistrados,
  unirRotulosPlurales,
} from "@/features/planeador/components/unidades/unidad-reporte-utils"

/** Opción de Configuración de Reportes; sin `opciones` (mock) se muestra todo. */
type Ver = (codigo: string) => boolean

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
  registrados?: number | null
  ficha?: ReporteFicha | null
  ejecucion?: ReporteEjecucion | null
}
interface ReporteReferente {
  nombre?: string | null
  nivel_1_etiqueta?: string | null
  enunciados?: { pk: number; texto: string }[] | null
}

/** Encabezado y membrete configurados en Configuración de Reportes (Regla 11). */
function MembreteReporte({ formato, generado, generadoPor }: { formato: FormatoReporte; generado: string; generadoPor: string }) {
  const escudo = formato.escudo_archivo == null ? null : Number(formato.escudo_archivo)
  const membrete = formato.membrete_archivo == null ? null : Number(formato.membrete_archivo)
  const datos = datosEncabezado(formato)
  return (
    <div className="flex flex-col gap-2 border-b pb-3">
      {membrete != null && Number.isFinite(membrete) && (
        <ArchivoImage archivoId={membrete} alt="Membrete del establecimiento" className="w-full" fallback={null} />
      )}
      <div className="flex items-center gap-4">
        {escudo != null && Number.isFinite(escudo) && (
          <ArchivoImage archivoId={escudo} alt="Escudo del establecimiento" className="size-16 shrink-0" fallback={null} />
        )}
        <div className="flex-1">
          {formato.ee_nombre && <p className="text-base font-bold">{formato.ee_nombre}</p>}
          {datos.length > 0 && <p className="text-xs">{datos.join(" · ")}</p>}
          {formato.lema && <p className="text-xs italic">{formato.lema}</p>}
        </div>
        <p className="text-right text-xs">{`Generado el ${generado}${generadoPor ? ` por ${generadoPor}` : ""}`}</p>
      </div>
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

/** Línea «Etiqueta: valor»; se omite si no hay dato. */
function Linea({ etiqueta, valor }: { etiqueta: string; valor: React.ReactNode }) {
  if (valor == null || valor === "" || valor === false) return null
  return (
    <p className="text-sm">
      <strong>{`${etiqueta}: `}</strong>
      {valor}
    </p>
  )
}

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1 border-t pt-2">
      <h4 className="text-xs font-bold uppercase">{titulo}</h4>
      {children}
    </section>
  )
}

function Propositos({ items, rotuloNivel1, rotuloNivel2 }: { items: ReporteProposito[]; rotuloNivel1: string; rotuloNivel2: string }) {
  return (
    <ul className="text-sm">
      {items.map((p) => (
        <li key={p.pk}>
          <strong>{`${rotuloNivel1}: `}</strong>
          {p.texto}
          {(p.evidencias ?? []).map((e) => (
            <p key={e.pk} className="pl-4">{`${rotuloNivel2}: ${e.texto}`}</p>
          ))}
        </li>
      ))}
    </ul>
  )
}

function PaginaActividad({
  a,
  rotulos,
  esFormativo,
  ver,
}: {
  ver: Ver
  a: ReporteActividad
  rotulos: { ejecucion: string; nivel1: string; nivel2: string; area: string; unidad: string }
  esFormativo: boolean
}) {
  const f = a.ficha ?? {}
  const ctx = f.contexto ?? {}
  const ident = f.identificacion ?? {}
  const rec = f.recursos ?? {}
  const prog = f.programacion ?? {}
  const ev = f.evaluacion ?? {}
  const adaptaciones = f.adaptaciones ?? []
  const estudianteSingular = "estudiante"
  const apoyo = rec.materialesApoyo ?? []
  const rubrica = ev.rubrica ?? []
  return (
    <section className="flex flex-col gap-3 break-before-page" style={{ breakBefore: "page" }}>
      <h2 className="text-lg font-bold">{`${rotulos.ejecucion} planead${terminacionRotulo(rotulos.ejecucion)}: ${a.titulo}`}</h2>
      <Bloque titulo="Bloque 0 y 1 · Tipo y contexto">
        <Linea etiqueta="Tipo" valor={ident.tipo ?? a.tipo} />
        <Linea etiqueta="Grupo" valor={ctx.grupo} />
        <Linea etiqueta="Grado" valor={ctx.grado} />
        <Linea etiqueta={rotulos.area} valor={ctx.area} />
        <Linea etiqueta={rotulos.unidad} valor={ctx.unidad} />
        <Linea etiqueta="Estudiantes del grupo" valor={ctx.estudiantesGrupo} />
      </Bloque>
      <Bloque titulo="Bloque 2 · Identificación">
        <Linea etiqueta="Descripción" valor={ident.descripcion} />
        {(ident.propositos ?? []).length > 0 && (
          <Propositos items={ident.propositos ?? []} rotuloNivel1={rotulos.nivel1} rotuloNivel2={rotulos.nivel2} />
        )}
      </Bloque>
      {ver("RECURSOS_MATERIALES") && (
      <Bloque titulo="Bloque 3 · Recursos y materiales">
        <Linea etiqueta="Material requerido" valor={rec.materialRequerido} />
        {apoyo.map((m, i) => (
          <p key={`${i}-${m.descripcion ?? ""}`} className="text-sm">
            {`· ${[m.tipo, m.descripcion, m.archivo, m.url].filter(Boolean).join(" · ")}`}
          </p>
        ))}
      </Bloque>
      )}
      <Bloque titulo="Bloque 4 · Programación">
        <Linea etiqueta="Inicio" valor={formatDate(prog.fechaInicio)} />
        <Linea etiqueta="Cierre" valor={formatDate(prog.fechaCierre)} />
        <Linea etiqueta="Duración estimada" valor={prog.duracionEstimada} />
        <Linea etiqueta="Semana" valor={prog.semana} />
        <Linea etiqueta="Modalidad" valor={prog.modalidad} />
      </Bloque>
      {esFormativo ? (
        <Bloque titulo="Bloque 5 · Registro narrativo">
          <p className="text-sm">{`Por cada ${estudianteSingular}: observación pedagógica, momento del registro (Inicio, Proceso o Cierre) y evidencia asociada (archivo, enlace u observación directa).`}</p>
          <Linea etiqueta="Descripción" valor={ev.observacionesDocente} />
          <Linea etiqueta="Tipo de evidencia" valor={ev.tipoEvidencia} />
          <Linea etiqueta="Requiere archivo" valor={ev.requiereArchivo ? "Sí" : null} />
          <Linea etiqueta="Requiere texto" valor={ev.requiereTexto ? "Sí" : null} />
        </Bloque>
      ) : (
        <Bloque titulo="Bloque 5 · Evaluación">
          <Linea etiqueta="Instrumento" valor={ev.instrumento} />
          <Linea etiqueta="Descripción del instrumento" valor={ev.descripcionInstrumento} />
          <Linea etiqueta="Peso" valor={ev.peso != null ? `${formatoDecimal(ev.peso)} %` : null} />
          <Linea etiqueta="Puntaje" valor={ev.puntaje != null ? formatoDecimal(ev.puntaje) : null} />
          {rubrica.map((c, i) => (
            <div key={`${i}-${c.nombre ?? ""}`} className="text-sm">
              <strong>{c.nombre}</strong>
              {c.descripcion ? `: ${c.descripcion}` : ""}
              {(c.niveles ?? []).map((n, j) => (
                <p key={`${j}-${n.etiqueta ?? ""}`} className="pl-4 text-xs">
                  {`${n.etiqueta ?? ""}${n.ponderacion != null ? ` (${formatoDecimal(n.ponderacion)} %)` : ""}${n.descripcion ? `: ${n.descripcion}` : ""}`}
                </p>
              ))}
            </div>
          ))}
          <DetalleInstrumento definicion={(ev as { definicion?: DefinicionInstrumento }).definicion} />
        </Bloque>
      )}
      {ver("ADAPTACIONES") && (
      <Bloque titulo="Bloque 6 · Adaptaciones">
        {adaptaciones.length === 0 ? (
          <p className="text-sm">Sin adaptaciones.</p>
        ) : (
          adaptaciones.map((ad, i) => (
            <p key={`${i}-${ad.tipo ?? ""}`} className="text-sm">
              {`· ${[ad.tipo, ad.descripcion, ad.aplicaA && `Aplica a: ${ad.aplicaA}`, ad.nombrePlantilla, ad.url].filter(Boolean).join(" · ")}`}
            </p>
          ))
        )}
      </Bloque>
      )}
    </section>
  )
}

/** Nota homologada (con su formato) y, solo como respaldo, la nota en %. */
function textoNota(e: { nota?: number | null; notaHomologada?: number | string | null; formato?: string | null }): string {
  if (e.notaHomologada != null && e.notaHomologada !== "") {
    const n = typeof e.notaHomologada === "number" ? formatoDecimal(e.notaHomologada) : e.notaHomologada
    return String(n)
  }
  return e.nota != null ? `${formatoDecimal(e.nota)} %` : "—"
}

/** «90 % · 9,0»: el porcentaje del instrumento y su nota homologada. */
function textoTotal(e: Parameters<typeof textoNota>[0]): string {
  const nota = textoNota(e)
  if (e.nota == null || e.notaHomologada == null || e.notaHomologada === "") return nota
  return `${formatoDecimal(e.nota)} % · ${nota}`
}

function PaginaEjecucion({
  a,
  esFormativo,
  estudiantesRotulo,
  ver,
}: {
  a: ReporteActividad
  esFormativo: boolean
  estudiantesRotulo: string
  ver: Ver
}) {
  const ej = a.ejecucion ?? {}
  const estudiantes = ej.estudiantes ?? []
  const estado = ej.estado ?? a.estado ?? ""
  const cotejo = estudiantes.some((e) => e.itemsTotal != null)
  // El back manda todos los criterios a cada estudiante con captura: basta el primero para las columnas.
  const criterios = estudiantes.find((e) => e.criteriosRubrica?.length)?.criteriosRubrica ?? []
  const conInstrumento = cotejo || criterios.length > 0
  const columnas = [
    ...criterios.map((c) => ({ clave: String(c.pk), titulo: c.criterio ?? "" })),
    ...(cotejo ? [{ clave: "items", titulo: "Ítems cumplidos" }] : []),
    { clave: "nota", titulo: conInstrumento ? "Total" : "Nota" },
  ]
  return (
    <section className="flex flex-col gap-2 break-before-page" style={{ breakBefore: "page" }}>
      <h2 className="text-lg font-bold">{`Ejecución · ${a.titulo}`}</h2>
      <p className="text-sm">
        {[
          ESTADOS[estado] ?? estado,
          textoRegistrados(ej.registrados ?? a.registrados, ej.totalGrupo),
          a.fechaInicio && `Inicio: ${formatDate(a.fechaInicio)}`,
          a.fechaCierre && `Cierre: ${formatDate(a.fechaCierre)}`,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {!ver(esFormativo ? "REGISTRO_NARRATIVO" : "RESULTADOS_ESTUDIANTE") ? null : estudiantes.length === 0 ? (
        <p className="text-sm">{`Sin ${estudiantesRotulo} registrados.`}</p>
      ) : esFormativo ? (
        <ul className="flex flex-col gap-2 text-sm">
          {estudiantes.map((e, i) => (
            <li key={e.pkTmatricula ?? i}>
              <strong>{e.estudiante}</strong>
              {e.momento && <p>{`Momento: ${e.momento}`}</p>}
              {e.observacion && <p>{e.observacion}</p>}
              <AdaptacionesAplicadas estudiante={e} />
              <Evidencias evidencias={e.evidencias} />
              {e.enlace && <p>{`Enlace: ${e.enlace}`}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              {[
                { clave: "estudiante", titulo: capitalizar(estudiantesRotulo) },
                ...columnas,
                { clave: "valoracion", titulo: "Valoración" },
                { clave: "observaciones", titulo: "Observaciones" },
              ].map((c) => (
                <th key={c.clave} className="border p-1 text-left">
                  {c.titulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {estudiantes.map((e, i) => (
              <tr key={e.pkTmatricula ?? i}>
                <td className="border p-1">{e.estudiante}</td>
                {criterios.map((c) => (
                  <td key={c.pk} className="border p-1">
                    {textoCriterio(e.criteriosRubrica?.find((x) => x.pk === c.pk))}
                  </td>
                ))}
                {cotejo && <td className="border p-1">{textoItemsCumplidos(e.itemsCumplidos, e.itemsTotal)}</td>}
                <td className="border p-1">
                  {e.estadoResultado === "NO_PRESENTO" ? "No presentó" : conInstrumento ? textoTotal(e) : textoNota(e)}
                </td>
                <td className="border p-1">{e.valoracion ?? "—"}</td>
                <td className="border p-1">
                  {e.observacion}
                  <AdaptacionesAplicadas estudiante={e} />
                  <Evidencias evidencias={e.evidencias} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

function AdaptacionesAplicadas({ estudiante }: { estudiante: unknown }) {
  const lista = (estudiante as { adaptacionesAplicadas?: { tipo?: string | null; aplicacion?: string | null; observacion?: string | null }[] })
    .adaptacionesAplicadas
  return (lista ?? []).map((a, i) => (
    <p key={i}>{`Adaptación: ${[a.tipo, a.aplicacion, a.observacion].filter(Boolean).join(" · ")}`}</p>
  ))
}

/** Evidencias con miniatura; lo que no sea imagen queda con su nombre. */
function Evidencias({ evidencias }: { evidencias?: { fkTarchivo?: number | null; nombre?: string | null }[] | null }) {
  if (!evidencias?.length) return null
  return (
    <div className="flex flex-wrap gap-2">
      {evidencias.map((v, i) => (
        <figure key={v.fkTarchivo ?? i} className="flex w-24 flex-col gap-1">
          {v.fkTarchivo != null && /\.(png|jpe?g|gif|webp)$/i.test(v.nombre ?? "") && (
            <ArchivoImage archivoId={v.fkTarchivo} alt={v.nombre ?? "Evidencia"} className="w-24" fallback={null} />
          )}
          <figcaption className="text-xs break-all">{v.nombre}</figcaption>
        </figure>
      ))}
    </div>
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
export function UnidadReporteView({ unidadId, rotuloUnidad: rotuloProp, rotuloEjecucionPlural, onClose }: UnidadReporteViewProps) {
  const { data: reporte, isPending, isError, error } = useUnidadReporteQuery(unidadId)
  const rotuloApi = (reporte?.rotulos as ReporteRotulos | undefined)?.unidad
  const rotuloUnidad = rotuloApi || rotuloProp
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
  const formato = (reporte.formato ?? {}) as FormatoReporte
  const opciones = reporte.opciones as Record<string, boolean> | undefined
  const ver: Ver = (codigo) => opciones == null || opciones[codigo] === true
  const pie = datosPie(formato)
  const inicio = reporte.inicioPlaneacion as string | null | undefined
  const cierre = reporte.cierrePlaneacion as string | null | undefined
  // Misma fuente que el detalle y la ficha: el referente de la unidad.
  const { data: referenteUnidad } = useUnidadReferenteQuery(unidadId)
  const enfoque = typeof reporte.enfoque === "string" ? reporte.enfoque : null
  const esFormativo = enfoque ? enfoque === "Formativo" : (referenteUnidad?.esFormativo ?? false)
  const rotulosApi = (reporte.rotulos ?? {}) as ReporteRotulos
  const nivel1 = rotulosApi.nivel1 ?? referente.nivel_1_etiqueta ?? "Propósito"
  const nivel2 = rotulosApi.nivel2 ?? "Evidencia"
  const rotulosFicha = {
    ejecucion: rotulosApi.ejecucion ?? rotuloEjecucionPlural.replace(/s$/, ""),
    nivel1,
    nivel2,
    area: rotulosApi.area ?? unidad.rotuloArea ?? "Área",
    unidad: rotulosApi.unidad ?? rotuloUnidad,
  }
  const propositos = (reporte.propositos ?? []) as ReporteProposito[]
  const estudiantesRotulo = "estudiantes"
  const muestraPeso = !esFormativo && actividades.some((a) => a.peso != null || a.puntaje != null)
  const nombresNiveles = criterios[0]?.niveles ?? []
  const propietario = unidad.docenteNombre ? formatPersonShort(unidad.docenteNombre) : ""
  const rotuloLower = rotuloUnidad.toLowerCase()

  return (
    <article className="hoja mx-auto flex max-w-[210mm] flex-col gap-5 bg-white p-8 text-black shadow">
      {/* Regla 113: cada hoja lleva establecimiento, secuencia y «Página n de N». */}
      <style>{`@media print { @page {
        @top-left { content: ${comillasCss(formato.ee_nombre ?? "")}; font-size: 9px; }
        @top-right { content: ${comillasCss(unidad.nombre)}; font-size: 9px; }
        @bottom-left { content: ${comillasCss(pie.join(" · "))}; font-size: 9px; }
        @bottom-right { content: "Página " counter(page) " de " counter(pages); font-size: 9px; }
      } }`}</style>
      <MembreteReporte formato={formato} generado={generado} generadoPor={generadoPor} />
      <header className="border-b pb-3">
        <p className="text-xs tracking-wide uppercase">{rotuloUnidad}</p>
        <h1 className="text-xl font-bold">{unidad.nombre}</h1>
      </header>

      {soloLoPropio && (
        <Alert variant="info">
          <AlertDescription>
            {`${rotuloUnidad} de ${propietario}. Este reporte incluye solo lo que usted creó o vinculó: ${
              esFormativo ? "" : `los criterios que usan sus ${rotuloEjecucionPlural.toLowerCase()}, `
            }sus ${rotuloEjecucionPlural.toLowerCase()} y su ejecución.`}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-3">
        <p className="text-sm">
          {[
            unidad.nivelEnsenanza && `Nivel: ${unidad.nivelEnsenanza}`,
            enfoque && `Enfoque: ${enfoque}`,
            propietario && `Propietario: ${propietario}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <p className="text-sm">
          {`Grado: ${unidad.grado} · ${rotulosFicha.area}: ${unidad.asignatura}`}
        </p>
        {ver("FECHAS_PLANEACION") && (
        <p className="text-sm">
          {`Inicio de la planeación: ${formatDate(inicio) || "—"} · Cierre de la planeación: ${formatDate(cierre) || "—"}`}
        </p>
        )}
        <Seccion titulo="Descripción">
          <p className="text-sm">{unidad.descripcion || "—"}</p>
        </Seccion>
        {ver("OBJETIVOS_ESPECIFICOS") && (
          <Seccion titulo="Objetivos específicos">
            <Lista items={unidad.objetivos} />
          </Seccion>
        )}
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
        {ver("DBA_PROPOSITOS") && (
        <Seccion titulo={unirRotulosPlurales(nivel1, nivel2)}>
          {propositos.length > 0 ? (
            <Propositos items={propositos} rotuloNivel1={nivel1} rotuloNivel2={nivel2} />
          ) : (
            <Lista items={(referente.enunciados ?? []).map((e) => e.texto)} />
          )}
        </Seccion>
        )}
        {!esFormativo && ver("FORMA_CALCULO_NOTA_MAXIMA") && (
          <Seccion titulo="Evaluación">
            <p className="text-sm">
              {`Forma de cálculo: ${formaCalculoConRotulo(unidad.calculoDefinitiva, rotulosFicha.ejecucion)}`}
              {unidad.notaMaxima != null &&
                ` · Nota máxima en la asignatura: ${formatoDecimal(unidad.notaMaxima)}${
                  unidad.formatoMaximo != null ? ` de ${formatoDecimal(unidad.formatoMaximo)}` : ""
                }`}
            </p>
          </Seccion>
        )}
      </div>

      {!esFormativo && criterios.length > 0 && (
        <Seccion titulo={`Rúbricas ${deArticuloRotulo(rotuloUnidad)} ${rotuloLower}: criterios que usan sus ${rotuloEjecucionPlural.toLowerCase()}`}>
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
          <p className="text-xs">{`Solo se imprimen los criterios asociados a sus ${rotuloEjecucionPlural.toLowerCase()}.`}</p>
        </Seccion>
      )}

      {ver("TABLA_ACTIVIDADES") && (
      <Seccion
        titulo={`${rotuloEjecucionPlural} planead${terminacionRotulo(rotulosFicha.ejecucion)}s${
          soloLoPropio ? ` (solo ${terminacionRotulo(rotulosFicha.ejecucion) === "o" ? "los suyos" : "las suyas"})` : ""
        }`}
      >
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              {["Nombre", "Tipo", ...(esFormativo ? [] : ["Instrumento"]), "Grupo", ...(muestraPeso ? ["Peso"] : []), "Fechas planeadas", "Estado", "Registrados"].map(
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
                <td className="border p-1">
                  {`${a.ejecucion?.registrados ?? a.registrados ?? 0}${a.ejecucion?.totalGrupo != null ? ` de ${a.ejecucion.totalGrupo}` : ""}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs">
          {`Planeación ${deArticuloRotulo(rotuloUnidad)} ${rotuloLower}: del ${formatDate(inicio) || "—"} al ${formatDate(cierre) || "—"}.`}
        </p>
      </Seccion>
      )}

      {ver("FICHA_PLANEACION") &&
        actividades.map((a) => (
          <PaginaActividad key={`f-${a.pk}`} a={a} rotulos={rotulosFicha} esFormativo={esFormativo} ver={ver} />
        ))}
      {actividades.map((a) => (
        <PaginaEjecucion key={`e-${a.pk}`} a={a} esFormativo={esFormativo} estudiantesRotulo={estudiantesRotulo} ver={ver} />
      ))}
      {pie.length > 0 && <footer className="border-t pt-2 text-center text-xs print:hidden">{pie.join(" · ")}</footer>}
    </article>
  )
}
