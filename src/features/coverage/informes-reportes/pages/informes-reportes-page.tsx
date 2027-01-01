import { Suspense, useState, type ReactNode } from "react"
import { lazyRouteComponent } from "@tanstack/react-router"

import { BotonExportar } from "@/components/boton-exportar"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { NoticeProvider, useNotify } from "@/components/notice/notice-context"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu"
import { Field, FieldLabel } from "@/components/ui/field"
import { Skeleton } from "@/components/ui/skeleton"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { api } from "@/lib/api-client"
import { AUDIT_API_PREFIX } from "@/lib/api-routes"
import { downloadReport, type ReportKey } from "@/lib/report-client"
import { columnasExport } from "@/lib/columnas-export"
import { coberturaInformesReportesRoute } from "@/router"

import { filtrosMatriculados } from "@/features/coverage/informes-reportes/api/informes"
import { etiquetaInforme, INFORMES, type InformeId, type InformesSearch } from "@/features/coverage/informes-reportes/api/schema"
import { filtrosBase, filtrosInformeMatricula } from "@/features/coverage/informes-reportes/api/resumenes"
import { filtrosCobertura } from "@/features/coverage/informes-reportes/api/cobertura"
import { filtrosEdades } from "@/features/coverage/informes-reportes/api/edades"
import { filtrosFuera } from "@/features/coverage/informes-reportes/api/fuera-matricula"
import { filtrosCalidad } from "@/features/coverage/informes-reportes/api/calidad"
import { FiltrosInforme } from "@/features/coverage/informes-reportes/components/filtros-informe"
import { ConsultaMatriculados } from "@/features/coverage/informes-reportes/components/consulta-matriculados"
import { filtrosGraduacion } from "@/features/coverage/informes-reportes/api/graduacion"
import { filtrosCulminacion } from "@/features/coverage/informes-reportes/api/culminacion"

// Cada informe va en su chunk: la página solo baja el que se abre.
const importarInformesCobertura = () => import("@/features/coverage/informes-reportes/components/informes-cobertura")
const InformeCupos = lazyRouteComponent(importarInformesCobertura, "InformeCupos")
const InformeDemanda = lazyRouteComponent(importarInformesCobertura, "InformeDemanda")
const InformeInscripciones = lazyRouteComponent(importarInformesCobertura, "InformeInscripciones")
const InformeListaCobertura = lazyRouteComponent(importarInformesCobertura, "InformeListaCobertura")
const InformeListaSorteo = lazyRouteComponent(importarInformesCobertura, "InformeListaSorteo")
const importarEstadisticaEdades = () => import("@/features/coverage/informes-reportes/components/estadistica-edades")
const EstadisticaEdades = lazyRouteComponent(importarEstadisticaEdades, "EstadisticaEdades")
const FiltrosEdades = lazyRouteComponent(importarEstadisticaEdades, "FiltrosEdades")
const importarFueraMatricula = () => import("@/features/coverage/informes-reportes/components/fuera-matricula")
const FiltrosFuera = lazyRouteComponent(importarFueraMatricula, "FiltrosFuera")
const FueraMatriculaInforme = lazyRouteComponent(importarFueraMatricula, "FueraMatriculaInforme")
const importarCalidad = () => import("@/features/coverage/informes-reportes/components/calidad")
const CalidadInforme = lazyRouteComponent(importarCalidad, "CalidadInforme")
const FiltrosCalidad = lazyRouteComponent(importarCalidad, "FiltrosCalidad")
const GenerarCalidad = lazyRouteComponent(importarCalidad, "GenerarCalidad")
const importarInformesMatricula = () => import("@/features/coverage/informes-reportes/components/informes-matricula")
const InformeMatricula = lazyRouteComponent(importarInformesMatricula, "InformeMatricula")
const InformeNivelaciones = lazyRouteComponent(importarInformesMatricula, "InformeNivelaciones")
const importarLibroRegistro = () => import("@/features/coverage/informes-reportes/components/libro-registro")
const ControlesLibro = lazyRouteComponent(importarLibroRegistro, "ControlesLibro")
const LibroRegistroInforme = lazyRouteComponent(importarLibroRegistro, "LibroRegistroInforme")
const importarGraduacion = () => import("@/features/coverage/informes-reportes/components/graduacion")
const FiltrosGraduacion = lazyRouteComponent(importarGraduacion, "FiltrosGraduacion")
const GraduacionInforme = lazyRouteComponent(importarGraduacion, "GraduacionInforme")
const importarCulminacion = () => import("@/features/coverage/informes-reportes/components/culminacion")
const CulminacionInforme = lazyRouteComponent(importarCulminacion, "CulminacionInforme")
const FiltrosCulminacion = lazyRouteComponent(importarCulminacion, "FiltrosCulminacion")
const importarReportesExternos = () => import("@/features/coverage/informes-reportes/components/reportes-externos")
const FiltrosSimat = lazyRouteComponent(importarReportesExternos, "FiltrosSimat")
const GenerarReporteExterno = lazyRouteComponent(importarReportesExternos, "GenerarReporteExterno")
const ReportesExternosInforme = lazyRouteComponent(importarReportesExternos, "ReportesExternosInforme")
const importarHojaC600 = () => import("@/features/coverage/informes-reportes/components/hoja-c600")
const GenerarHojaC600 = lazyRouteComponent(importarHojaC600, "GenerarHojaC600")
const HojaApoyoC600 = lazyRouteComponent(importarHojaC600, "HojaApoyoC600")
const importarActasGraduacion = () => import("@/features/coverage/informes-reportes/components/actas-graduacion")
const ActasGraduacionInforme = lazyRouteComponent(importarActasGraduacion, "ActasGraduacionInforme")
const FiltrosActasGraduacion = lazyRouteComponent(importarActasGraduacion, "FiltrosActasGraduacion")
const GenerarLibroActas = lazyRouteComponent(importarActasGraduacion, "GenerarLibroActas")

const ITEMS = Object.fromEntries(INFORMES.flatMap((g) => g.opciones.map((o) => [o.value, o.label])))

/** Vista Informes y reportes (C.4.GEN.1; Cobertura 3.9, Regla 55). */
export function InformesReportesPage() {
  return (
    <NoticeProvider>
      <Contenido />
    </NoticeProvider>
  )
}

/** Selector agrupado del informe; cambiar de informe limpia los filtros. */
function SelectorInforme({ value }: { value: InformeId }) {
  const navigate = coberturaInformesReportesRoute.useNavigate()
  return (
    <Field variant="outlined" className="w-full gap-1.5">
      <FieldLabel htmlFor="informe-selector">
        Informe<span data-required-mark="">*</span>
      </FieldLabel>
      <Select
        items={ITEMS}
        value={value}
        onValueChange={(v) => v && navigate({ search: { informe: v === "matriculados" ? undefined : (v as InformeId) } })}
      >
        <SelectTrigger id="informe-selector" variant="outlined">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {INFORMES.map((g) => (
            <SelectGroup key={g.grupo}>
              <SelectLabel>{g.grupo}</SelectLabel>
              {g.opciones.map((o) => (
                <SelectItem key={o.value} value={o.value} className="pl-6">
                  {o.label}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

/** Cada informe disponible: su vista, su reporte y los filtros que exporta (Regla 57). */
interface Disponible {
  reporte: ReportKey
  filtros: (s: InformesSearch) => Record<string, unknown>
  /** Más de un archivo: cada uno con su nombre en el menú. */
  opciones?: { label: string; reporte: ReportKey }[]
  /** La plantilla solo existe en PDF (Lista del sorteo: va a cartelera o al acta). */
  soloPdf?: boolean
}

const DISPONIBLES: Partial<Record<InformeId, Disponible>> = {
  matriculados: { reporte: "informes-matriculados", filtros: filtrosMatriculados },
  "informe-matricula": { reporte: "informes-matricula", filtros: filtrosInformeMatricula },
  nivelaciones: { reporte: "informes-nivelaciones", filtros: filtrosBase },
  "cupos-reservas": { reporte: "informes-cupos", filtros: filtrosCobertura.cupos },
  "reservas-confirmar": { reporte: "informes-reservas-confirmar", filtros: filtrosCobertura["reservas-confirmar"] },
  traslados: { reporte: "informes-traslados", filtros: filtrosCobertura.traslados },
  inscripciones: { reporte: "informes-inscripciones", filtros: filtrosCobertura.inscripciones },
  "demanda-no-atendida": { reporte: "informes-demanda", filtros: filtrosCobertura.demanda },
  // Lista publicable del sorteo (C.4.COB.5): la misma plantilla que Inscripciones › Generar lista del sorteo.
  "lista-sorteo": {
    reporte: "inscripcion-lista-sorteo",
    soloPdf: true,
    filtros: (s) => ({ FK_TGRUPO_ADMISION: s.grupoAdmision ?? null, GRADO: s.grado != null ? String(s.grado) : null, JORNADA: s.jornada || null }),
  },
  edades: {
    reporte: "informes-edades-tabla",
    filtros: filtrosEdades,
    opciones: [
      { label: "Tabla de edades", reporte: "informes-edades-tabla" },
      { label: "Estudiantes", reporte: "informes-edades" },
    ],
  },
  "fuera-matricula": { reporte: "informes-fuera-matricula", filtros: filtrosFuera },
  calidad: { reporte: "informes-calidad", filtros: filtrosCalidad },
  graduacion: { reporte: "informes-graduacion", filtros: filtrosGraduacion },
  culminacion: { reporte: "informes-culminacion", filtros: filtrosCulminacion },
}

/** Exportar el informe abierto en Excel o PDF con sus filtros. */
function Exportar({ informe }: { informe: InformeId }) {
  const search = coberturaInformesReportesRoute.useSearch()
  const { notify } = useNotify()
  const [pendiente, setPendiente] = useState(false)
  const base = DISPONIBLES[informe]
  if (!base) return null
  // La agrupación por Establecimiento exporta su propio reporte (C.4.FUE.1e).
  const config: typeof base =
    informe === "fuera-matricula" && search.agruparFuera
      ? { ...base, reporte: "informes-fuera-matricula-establecimientos" }
      : base

  async function exportar(format: "excel" | "pdf", reporte: ReportKey = config!.reporte) {
    if (informe === "lista-sorteo" && !(search.grupoAdmision && search.grado != null && search.jornada)) {
      notify("Elija la jornada, el grado y el grupo de admisión para exportar la lista del sorteo.", { variant: "error" })
      return
    }
    setPendiente(true)
    const filters = config!.filtros(search)
    // Solo las columnas visibles de la tabla del informe, en su orden (las publica la tabla al pintarse).
    const r = await downloadReport(reporte, { format, filters, columns: columnasExport(reporte) })
    // Bitácora (Regla 47): usuario, filtros y filas; un fallo del registro no tumba la descarga.
    if (r.status === "ok") {
      await api
        .post(`${AUDIT_API_PREFIX}/bitacora/exportaciones`, {
          MODULO: "COBERTURA",
          FORMATO: format === "excel" ? "EXCEL" : "PDF",
          FILTROS: JSON.stringify({ reporte, ...filters }),
          FILAS: String(r.filas ?? 0),
        })
        .catch(() => undefined)
    }
    setPendiente(false)
    notify(r.message, { variant: r.status === "error" ? "error" : "success" })
  }

  return (
    <DropdownMenu>
      <BotonExportar menu cargando={pendiente} />
      <DropdownMenuContent align="end">
        {config.opciones ? (
          config.opciones.map((o) => (
            <DropdownMenuGroup key={o.reporte}>
              <DropdownMenuLabel>{o.label}</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => void exportar("excel", o.reporte)}>Excel</DropdownMenuItem>
              <DropdownMenuItem onClick={() => void exportar("pdf", o.reporte)}>PDF</DropdownMenuItem>
            </DropdownMenuGroup>
          ))
        ) : (
          <>
            {config.soloPdf ? null : <DropdownMenuItem onClick={() => void exportar("excel")}>Excel</DropdownMenuItem>}
            <DropdownMenuItem onClick={() => void exportar("pdf")}>PDF</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Los que hay que elegir para ver o generar el informe. */
const OBLIGATORIOS: typeof CAMPOS = {
  "libro-calificaciones": ["periodo", "grado"],
  "lista-sorteo": ["jornada", "grado", "grupoAdmision"],
}

/** Parámetros de cada informe de resumen, en la fila del selector (C.4.MAT). */
const CAMPOS: Partial<Record<InformeId, Parameters<typeof FiltrosInforme>[0]["campos"]>> = {
  "informe-matricula": ["sede", "jornada", "periodo", "grado", "tipo", "edad", "metodologia", "nuevo"],
  nivelaciones: ["sede", "jornada", "periodo", "grado"],
  "cupos-reservas": ["sede", "jornada", "periodo", "grado"],
  "reservas-confirmar": ["sede", "jornada", "periodo", "grado"],
  traslados: ["periodo", "direccion", "estadoTraslado", "grado"],
  inscripciones: ["sede", "jornada", "grupoAdmision", "grado", "edad"],
  "lista-sorteo": ["jornada", "grado", "grupoAdmision"],
  "demanda-no-atendida": ["periodo", "grado", "modalidad", "municipio", "origen"],
  "fuera-matricula": ["grado"],
  calidad: ["sede", "jornada", "periodo", "grado"],
  "libro-calificaciones": ["sede", "jornada", "periodo", "grado"],
  graduacion: ["sede", "jornada", "periodo"],
  culminacion: ["sede", "jornada", "periodo"],
}

function Contenido() {
  const { informe = "matriculados" } = coberturaInformesReportesRoute.useSearch()
  const campos = CAMPOS[informe]

  // El buscador de un informe (Consulta de matriculados) va en la rejilla, junto al selector de informe.
  const armarEncabezado = (buscador?: ReactNode) => (
    <>
      <TableScreenTitle>Informes y reportes</TableScreenTitle>
      <TableScreenToolbar>
        <div className="grid w-full min-w-0 grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SelectorInforme value={informe} />
          {buscador ? <div className="min-w-0 lg:col-span-2">{buscador}</div> : null}
          <Suspense fallback={null}>
            {informe === "fuera-matricula" ? <FiltrosFuera /> : null}
            {informe === "edades" ? <FiltrosEdades /> : null}
            {campos ? <FiltrosInforme campos={campos} soloCerrados={informe === "libro-calificaciones"} obligatorios={OBLIGATORIOS[informe]} /> : null}
            {informe === "libro-calificaciones" ? <ControlesLibro /> : null}
            {informe === "graduacion" ? <FiltrosGraduacion /> : null}
            {informe === "actas-graduacion" ? <FiltrosActasGraduacion /> : null}
            {informe === "culminacion" ? <FiltrosCulminacion /> : null}
            {informe === "calidad" ? <FiltrosCalidad /> : null}
            {informe === "simat" ? <FiltrosSimat /> : null}
          </Suspense>
          {/* Última celda de la rejilla: los selects llegan al borde y las acciones quedan en la última fila, a la derecha. */}
          <TableScreenActions className="items-end sm:-col-end-1">
            <Exportar informe={informe} />
            <Suspense fallback={null}>
              {informe === "calidad" ? <GenerarCalidad /> : null}
              {informe === "actas-graduacion" ? <GenerarLibroActas /> : null}
              {informe === "simat" ? <GenerarReporteExterno /> : null}
              {informe === "c600" ? <GenerarHojaC600 /> : null}
            </Suspense>
          </TableScreenActions>
        </div>
      </TableScreenToolbar>
    </>
  )
  const encabezado = armarEncabezado()

  return (
    <Suspense
      fallback={
        <TableScreen>
          <TableScreenHeader>{encabezado}</TableScreenHeader>
          <TableScreenBody>
            <Skeleton className="h-48 w-full" />
          </TableScreenBody>
        </TableScreen>
      }
    >
      <VistaInforme informe={informe} encabezado={encabezado} armarEncabezado={armarEncabezado} />
    </Suspense>
  )
}

function VistaInforme({
  informe,
  encabezado,
  armarEncabezado,
}: {
  informe: InformeId
  encabezado: ReactNode
  armarEncabezado: (buscador?: ReactNode) => ReactNode
}) {
  if (informe === "matriculados") return <ConsultaMatriculados encabezado={armarEncabezado} />
  if (informe === "informe-matricula") return <InformeMatricula encabezado={encabezado} />
  if (informe === "nivelaciones") return <InformeNivelaciones encabezado={encabezado} />
  if (informe === "cupos-reservas") return <InformeCupos encabezado={encabezado} />
  if (informe === "reservas-confirmar" || informe === "traslados")
    return <InformeListaCobertura encabezado={encabezado} informe={informe} />
  if (informe === "inscripciones") return <InformeInscripciones encabezado={encabezado} />
  if (informe === "lista-sorteo") return <InformeListaSorteo encabezado={encabezado} />
  if (informe === "demanda-no-atendida") return <InformeDemanda encabezado={encabezado} />
  if (informe === "edades") return <EstadisticaEdades encabezado={encabezado} />
  if (informe === "fuera-matricula") return <FueraMatriculaInforme encabezado={encabezado} />
  if (informe === "calidad") return <CalidadInforme encabezado={encabezado} />
  if (informe === "libro-calificaciones") return <LibroRegistroInforme encabezado={encabezado} />
  if (informe === "graduacion") return <GraduacionInforme encabezado={encabezado} />
  if (informe === "actas-graduacion") return <ActasGraduacionInforme encabezado={encabezado} />
  if (informe === "culminacion") return <CulminacionInforme encabezado={encabezado} />
  if (informe === "simat") return <ReportesExternosInforme encabezado={encabezado} />
  if (informe === "c600") return <HojaApoyoC600 encabezado={encabezado} />

  return (
    <TableScreen>
      <TableScreenHeader>{encabezado}</TableScreenHeader>
      <TableScreenBody>
        <p className="p-10 text-center text-sm text-muted-foreground">
          {etiquetaInforme(informe)} todavía no está disponible.
        </p>
      </TableScreenBody>
    </TableScreen>
  )
}
