import { Link } from "@tanstack/react-router"
import * as React from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ColumnsIcon, InfoIcon, MagnifyingGlassIcon } from "@/components/ui/icons"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Pagination } from "@/components/pagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { toSelectItemsMap } from "@/lib/catalog-options"
import { cn } from "@/lib/utils"

import {
  porDiasDiarios,
  totalesEstudiante,
  useAsistenciaPorGrupoQuery,
  useGruposAlcanceQuery,
  usePeriodosGrupoQuery,
  useRotuloAsignaturaGrupo,
  type CeldaAsistencia,
  type EstudianteGrupo,
  type SesionGrupo,
  type TotalesEstudiante,
} from "@/features/academic-management/asistencia/api/query/use-asistencia-por-grupo-query"
import {
  useAsistenciaDiariaGruposQuery,
  useAsistenciaDiariaPorGrupoQuery,
} from "@/features/academic-management/asistencia/api/query/use-asistencia-diaria-query"
import {
  useAvisosAusenciaQuery,
  type AvisoAusencia,
} from "@/features/academic-management/asistencia/api/query/use-avisos-ausencia-query"
import { AvisosAusenciaBloque } from "@/features/academic-management/asistencia/components/avisos-ausencia-bloque"
import { etiquetaGrupo, totalesPorDia } from "@/features/academic-management/asistencia/utils/asistencia-diaria"
import { textoElijaGrupoYArea } from "@/features/academic-management/asistencia/utils/rotulo-asignatura"
import {
  armarReportePorGrupo,
  type ReportePorGrupo,
  type TotalPorGrupo,
} from "@/features/academic-management/asistencia/utils/reporte-por-grupo"

export const TODAS_ASIGNATURAS = "todas"

export interface FiltrosPorGrupo {
  grupo?: number
  asignatura?: number | typeof TODAS_ASIGNATURAS
  periodo?: number
}

export type { ReportePorGrupo }

type Total = TotalPorGrupo
const TOTALES: { id: Total; corto: string; largo: string; ayuda: string }[] = [
  { id: "fallas", corto: "Fallas", largo: "Fallas", ayuda: "Sesiones con No asistió" },
  {
    id: "justificadas",
    corto: "Justif.",
    largo: "Justificadas",
    ayuda: "Fallas o retrasos con excusa",
  },
  { id: "retrasos", corto: "Retra.", largo: "Retrasos", ayuda: "Sesiones con Llegó tarde" },
  {
    id: "porcentaje",
    corto: "% asist.",
    largo: "% asistencia",
    ayuda: "Asistió o Llegó tarde sobre las sesiones registradas",
  },
]

const porcentaje = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 })
const fechaCorta = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`
const textoTotal = (t: TotalesEstudiante, id: Total) =>
  id === "porcentaje"
    ? t.porcentaje == null
      ? "—"
      : `${porcentaje.format(t.porcentaje)} %`
    : String(t[id])

/** Letra de la planilla de papel: A, N, N·J, T, T·J; — si no estaba en el grupo. */
function letra(celda: CeldaAsistencia | undefined): string {
  if (!celda || !celda.enGrupo) return "—"
  if (celda.marca == null) return ""
  const base = celda.marca === "ASISTIO" ? "A" : celda.marca === "FALLA" ? "N" : "T"
  return celda.justificada && base !== "A" ? `${base}·J` : base
}

const NOMBRE_LETRA: Record<string, string> = {
  A: "Asistió",
  N: "No asistió",
  N·J: "No asistió, justificada",
  T: "Llegó tarde",
  T·J: "Llegó tarde, justificada",
  "—": "No estaba en el grupo en esa fecha",
}

const COLOR_LETRA: Record<string, string> = {
  A: "text-green",
  N: "text-red",
  N·J: "text-orange",
  T: "text-yellow",
  T·J: "text-yellow",
  "—": "text-muted-foreground/50",
}

interface AsistenciaPorGrupoTabProps {
  sede: number | null
  filtros: FiltrosPorGrupo
  onFiltros: (cambios: FiltrosPorGrupo) => void
  /** El docente sin dirección de grupo solo ve lo que dicta (Regla 76). */
  soloLasQueDicta: boolean
  /** El docente abre la planilla de una sesión desde su fecha. */
  puedeAbrirPlanilla: boolean
  onReporte: (reporte: ReportePorGrupo | null) => void
  /** La vista elegida es de consulta (grupo Diaria de otra persona o todas las asignaturas): la página rotula «Solo lectura». */
  onSoloLectura?: (soloLectura: boolean) => void
}

/** Pestaña "Asistencia por grupo" (Sección 7): un estudiante por fila; con una
 *  asignatura, una sesión por columna, y con todas, una columna por asignatura
 *  con sus fallas · retrasos. Los totales son del período de evaluación. */
export function AsistenciaPorGrupoTab({
  sede,
  filtros,
  onFiltros,
  soloLasQueDicta,
  puedeAbrirPlanilla,
  onReporte,
  onSoloLectura,
}: AsistenciaPorGrupoTabProps) {
  const [texto, setTexto] = React.useState("")
  const [pagina, setPagina] = React.useState(0)
  const [porPagina, setPorPagina] = React.useState(10)
  const [ocultos, setOcultos] = React.useState<Set<Total>>(new Set())

  // Sección 7: los grupos y las [Áreas] del alcance de quien consulta, aunque el mes no tenga clases.
  const { data: gruposAlcance = [] } = useGruposAlcanceQuery(sede)
  // Regla 115: el calendario por clase deja fuera los grupos Diaria; salen de /asistencias/diaria/grupos
  // (docente: solo sus asignaturas y sin registrar; Responsable de grupo o nivel <= 2: todas).
  const { data: diarios = [] } = useAsistenciaDiariaGruposQuery(sede)
  const grupos = new Map<number, string>()
  for (const g of gruposAlcance) grupos.set(g.fk_tgrupo, g.grado_grupo)
  for (const d of diarios) if (!grupos.has(d.fk_tgrupo)) grupos.set(d.fk_tgrupo, etiquetaGrupo(d))
  const grupoDiario = diarios.find((d) => d.fk_tgrupo === filtros.grupo)
  const esDiaria = grupoDiario != null
  // En un grupo Diaria quien no registra (el docente) ve solo su asignatura.
  const soloSuAsignatura = soloLasQueDicta || (esDiaria && !grupoDiario.puede_registrar)
  const opcionesGrupo = [...grupos]
    .map(([value, label]) => ({ value: String(value), label }))
    .sort((a, b) => a.label.localeCompare(b.label, "es", { numeric: true }))
  const asignaturas = new Map<number, string>()
  for (const a of gruposAlcance.find((g) => g.fk_tgrupo === filtros.grupo)?.asignaturas ?? [])
    asignaturas.set(a.fk_tasignatura, a.asignatura)
  for (const a of grupoDiario?.asignaturas ?? []) asignaturas.set(a.fk_tasignatura, a.asignatura)
  const rotuloAsignatura = useRotuloAsignaturaGrupo(filtros.grupo)
  const opcionesAsignatura = [
    ...(soloSuAsignatura ? [] : [{ value: TODAS_ASIGNATURAS, label: opcionTodas(rotuloAsignatura) }]),
    ...[...asignaturas]
      .map(([value, label]) => ({ value: String(value), label }))
      .sort((a, b) => a.label.localeCompare(b.label, "es")),
  ]

  const { data: periodos = [] } = usePeriodosGrupoQuery(filtros.grupo)
  const periodo = filtros.periodo ?? periodos.find((p) => p.enCurso)?.id ?? periodos.at(-1)?.id
  const opcionesPeriodo = periodos.map((p) => ({ value: String(p.id), label: p.nombre }))

  // El docente que solo ve lo que dicta arranca en su primera asignatura.
  const asignatura =
    filtros.asignatura != null
      ? String(filtros.asignatura)
      : soloSuAsignatura
        ? opcionesAsignatura[0]?.value
        : undefined
  const todas = asignatura === TODAS_ASIGNATURAS
  const listo = filtros.grupo != null && periodo != null && asignatura != null
  const { data: porClase, isPending, isError, error } = useAsistenciaPorGrupoQuery(
    listo
      ? {
          GRUPO: filtros.grupo!,
          PERIODO: periodo!,
          ASIGNATURA: todas ? undefined : Number(asignatura),
        }
      : null,
  )

  // El back devuelve vacío a quien no es Responsable de grupo: sin filas, el bloque no aparece.
  const { data: avisosData } = useAvisosAusenciaQuery(
    filtros.grupo != null ? { GRUPO: filtros.grupo } : null,
  )
  const avisos = avisosData?.avisos ?? []
  const [resaltado, setResaltado] = React.useState<AvisoAusencia | null>(null)

  // Grupo Diaria: el docente consulta en solo lectura; con todas las asignaturas, el día cuenta una vez.
  const lecturaDiaria = esDiaria && !grupoDiario.puede_registrar
  const { data: diasDiarios } = useAsistenciaDiariaPorGrupoQuery(
    listo && esDiaria && !lecturaDiaria ? { GRUPO: filtros.grupo!, PERIODO: periodo! } : null,
  )
  const totalesDiarios = diasDiarios && todas ? totalesPorDia(diasDiarios) : undefined
  // Sin horario cargado no hay sesiones por clase: las columnas son los días de la planilla diaria.
  const sinHorario = esDiaria && porClase?.sesiones.length === 0 && (diasDiarios?.length ?? 0) > 0
  const data = sinHorario ? porDiasDiarios(diasDiarios!) : porClase

  const filtro = texto.trim().toLocaleLowerCase("es")
  const estudiantes = (data?.estudiantes ?? []).filter(
    (e) =>
      !filtro || e.nombre.toLocaleLowerCase("es").includes(filtro) || e.documento.includes(filtro),
  )

  function verAviso(aviso: AvisoAusencia) {
    setResaltado(aviso)
    setTexto("")
    const indice = (data?.estudiantes ?? []).findIndex((e) => e.fkMatricula === aviso.matricula)
    if (indice >= 0) setPagina(Math.floor(indice / porPagina))
    // La celda de la ausencia solo existe en el período de su fecha y, por clase, en la asignatura del aviso.
    const delPeriodo = periodos
      .filter((p) => p.fechaInicio <= aviso.fecha)
      .sort((a, b) => b.fechaInicio.localeCompare(a.fechaInicio))[0]
    const nuevaAsignatura = aviso.asignaturaId != null && !soloSuAsignatura ? aviso.asignaturaId : filtros.asignatura
    if (nuevaAsignatura !== filtros.asignatura || (delPeriodo && delPeriodo.id !== periodo)) {
      onFiltros({ ...filtros, asignatura: nuevaAsignatura, periodo: delPeriodo?.id ?? filtros.periodo })
    }
  }
  const paginas = Math.max(1, Math.ceil(estudiantes.length / porPagina))
  const paginaActual = Math.min(pagina, paginas - 1)
  const visibles = estudiantes.slice(paginaActual * porPagina, (paginaActual + 1) * porPagina)
  const totales = TOTALES.filter((t) => !ocultos.has(t.id))

  const nombreGrupo = opcionesGrupo.find((o) => o.value === String(filtros.grupo))?.label
  const nombreAsignatura = opcionesAsignatura.find((o) => o.value === asignatura)?.label
  const nombrePeriodo = opcionesPeriodo.find((o) => o.value === String(periodo))?.label

  // Imprimir/Exportar: el servicio de reportes arma la tabla con los mismos filtros, búsqueda y totales visibles.
  const reporte =
    listo && !sinHorario && data && data.sesiones.length > 0 && estudiantes.length > 0
      ? armarReportePorGrupo({
          grupo: filtros.grupo!,
          periodo: periodo!,
          asignatura: todas ? undefined : Number(asignatura),
          busqueda: texto,
          ocultos,
          grupoNombre: nombreGrupo ?? "",
          areaNombre: nombreAsignatura ?? "",
          periodoNombre: nombrePeriodo ?? "",
        })
      : null
  const claveReporte = reporte ? JSON.stringify(reporte) : null
  React.useEffect(() => {
    onReporte(claveReporte ? (JSON.parse(claveReporte) as ReportePorGrupo) : null)
  }, [claveReporte, onReporte])

  // GRU.1a y GRU.2: el badge «Solo lectura» va junto al título de la página.
  const soloLectura = lecturaDiaria || todas
  React.useEffect(() => {
    onSoloLectura?.(soloLectura)
  }, [soloLectura, onSoloLectura])

  return (
    <div className="flex flex-col gap-4">
      {lecturaDiaria && (
        <Alert variant="info">
          <InfoIcon />
          <AlertDescription>
            <b>{nombreGrupo}</b> registra la asistencia por día (modo Diaria): la registra el Responsable de grupo.
            Usted la consulta en solo lectura, solo con su asignatura ({nombreAsignatura ?? rotuloAsignatura}), sin
            abrir la planilla.
          </AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-1.5">
        <div className="grid gap-4 sm:grid-cols-3">
          <Filtro
            etiqueta="Grado/Grupo"
            opciones={opcionesGrupo}
            valor={filtros.grupo != null ? String(filtros.grupo) : ""}
            disabled={sede == null}
            onChange={(v) => {
              setPagina(0)
              onFiltros({
                grupo: Number(v),
                asignatura: soloLasQueDicta ? undefined : TODAS_ASIGNATURAS,
                periodo: undefined,
              })
            }}
          />
          <Filtro
            etiqueta={rotuloAsignatura}
            opciones={opcionesAsignatura}
            valor={asignatura ?? ""}
            disabled={filtros.grupo == null}
            onChange={(v) => {
              setPagina(0)
              onFiltros({ ...filtros, asignatura: v === TODAS_ASIGNATURAS ? v : Number(v) })
            }}
          />
          <Filtro
            etiqueta="Período de evaluación"
            opciones={opcionesPeriodo}
            valor={periodo != null ? String(periodo) : ""}
            disabled={filtros.grupo == null}
            onChange={(v) => {
              setPagina(0)
              onFiltros({ ...filtros, periodo: Number(v) })
            }}
          />
        </div>
        <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
      </div>

      {avisos.length > 0 && (
        <AvisosAusenciaBloque avisos={avisos} total={avisosData?.total ?? avisos.length} onVerAviso={verAviso} />
      )}

      <div className="flex items-center gap-3">
        <label className="relative block min-w-0 flex-1">
          <span className="sr-only">Buscar estudiante</span>
          <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value)
              setPagina(0)
            }}
            placeholder="Buscar estudiante por nombre o documento"
            variant="outlined"
            aria-label="Buscar estudiante"
            className="pl-9"
          />
        </label>
        {/* Columnas visibles: a la derecha del buscador (los totales se pueden ocultar). */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="outline" color="neutral" size="icon" aria-label="Columnas visibles" title="Columnas visibles" />}
          >
            <ColumnsIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Columnas visibles</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {TOTALES.map((c) => (
                <DropdownMenuCheckboxItem
                  key={c.id}
                  checked={!ocultos.has(c.id)}
                  onCheckedChange={(checked) =>
                    setOcultos((prev) => {
                      const next = new Set(prev)
                      if (checked) next.delete(c.id)
                      else next.add(c.id)
                      return next
                    })
                  }
                >
                  {c.largo}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {!listo ? (
        <Vacio>{textoElijaGrupoYArea(rotuloAsignatura)}</Vacio>
      ) : isError ? (
        <Vacio className="text-red">{getErrorMessage(error)}</Vacio>
      ) : isPending || !data ? (
        <Skeleton className="h-80 w-full" />
      ) : data.sesiones.length === 0 ? (
        <Vacio>
          Aún no hay clases de {todas ? nombreGrupo : nombreAsignatura} en {nombrePeriodo}.
        </Vacio>
      ) : estudiantes.length === 0 ? (
        <Vacio>Ningún estudiante coincide con «{texto.trim()}».</Vacio>
      ) : (
        <>
          <div>
            {todas && !sinHorario ? (
              <MatrizAsignaturas
                sesiones={data.sesiones}
                estudiantes={visibles}
                totales={totales}
                totalesDiarios={totalesDiarios}
              />
            ) : (
              <MatrizSesiones
                sesiones={data.sesiones}
                estudiantes={visibles}
                totales={totales}
                avisos={avisos}
                resaltado={resaltado}
                planilla={
                  puedeAbrirPlanilla && sede != null && !lecturaDiaria
                    ? { sede, grupo: filtros.grupo!, periodo, diaria: esDiaria }
                    : null
                }
              />
            )}
          </div>
          <Leyenda todas={todas && !sinHorario} />
          <Pagination
            pageIndex={paginaActual}
            pageCount={paginas}
            canPrev={paginaActual > 0}
            canNext={paginaActual < paginas - 1}
            totalCount={estudiantes.length}
            pageSize={porPagina}
            onPageChange={setPagina}
            onPageSizeChange={(size) => {
              setPorPagina(size)
              setPagina(0)
            }}
            unidad="estudiantes"
          />
        </>
      )}
    </div>
  )
}

function Filtro({
  etiqueta,
  opciones,
  valor,
  disabled,
  onChange,
}: {
  etiqueta: string
  opciones: { value: string; label: string }[]
  valor: string
  disabled?: boolean
  onChange: (valor: string) => void
}) {
  const id = `por-grupo-${etiqueta.toLowerCase().replace(/[^a-z]+/g, "-")}`
  return (
    <Field orientation="vertical" variant="outlined" className="gap-2">
      <FieldLabel htmlFor={id}>{etiqueta}*</FieldLabel>
      <Select
        items={toSelectItemsMap(opciones)}
        value={valor}
        disabled={disabled}
        onValueChange={(v) => v && onChange(v)}
      >
        <SelectTrigger id={id} variant="outlined" className="w-full" aria-required>
          <SelectValue placeholder="Seleccione" />
        </SelectTrigger>
        <SelectContent>
          {opciones.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

function Vacio({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "rounded-lg border border-dashed border-border py-16 text-center text-sm text-muted-foreground",
        className,
      )}
    >
      {children}
    </p>
  )
}

// Encabezado fijo al hacer scroll vertical dentro de la tabla.
const TH = "sticky top-0 z-20 border-b border-border bg-card"
// Sesión sin registrar: fondo ámbar suave en toda su columna. El encabezado es fijo, así que el tinte
// (translúcido) va sobre el fondo de la tarjeta para que no se transparenten las filas al desplazar.
const SIN_REGISTRAR = "bg-yellow-22"
const SIN_REGISTRAR_ENCABEZADO =
  "bg-[linear-gradient(var(--color-yellow-22),var(--color-yellow-22)),linear-gradient(var(--color-card),var(--color-card))]"
const TD = "border-b border-border"
const ANCHO_TOTAL = 96
// Los totales quedan fijos a la derecha mientras se recorren las sesiones.
const fijoDerecha = (i: number, n: number) => ({
  right: (n - 1 - i) * ANCHO_TOTAL,
  width: ANCHO_TOTAL,
  minWidth: ANCHO_TOTAL,
})

function EncabezadoTotales({ totales }: { totales: typeof TOTALES }) {
  return totales.map((t, i) => (
    <TableHead
      key={t.id}
      scope="col"
      style={fijoDerecha(i, totales.length)}
      className={cn(TH, "z-30 text-center", i === 0 && "border-l")}
    >
      {/* Solo Justif., Retra. y % asist. llevan subrayado punteado y su ayuda; Fallas va como texto. */}
      {t.id === "fallas" ? (
        t.corto
      ) : (
        <Tooltip>
          <TooltipTrigger
            render={<span className="cursor-help underline decoration-dotted underline-offset-4" />}
          >
            {t.corto}
          </TooltipTrigger>
          <TooltipContent>{t.ayuda}</TooltipContent>
        </Tooltip>
      )}
    </TableHead>
  ))
}

function CeldasTotales({ t, totales }: { t: TotalesEstudiante; totales: typeof TOTALES }) {
  return totales.map((c, i) => (
    <TableCell
      key={c.id}
      style={fijoDerecha(i, totales.length)}
      className={cn(
        TD,
        "sticky z-10 bg-card text-center tabular-nums group-hover:bg-muted",
        i === 0 && "border-l",
        c.id === "fallas" && t.fallas > 0 && "font-semibold text-red",
      )}
    >
      {textoTotal(t, c.id)}
    </TableCell>
  ))
}

function NombreEstudiante({ estudiante }: { estudiante: EstudianteGrupo }) {
  return (
    <TableHead
      scope="row"
      className={cn(
        TD,
        "sticky left-0 z-10 min-w-52 bg-card text-left font-semibold text-foreground normal-case tracking-normal group-hover:bg-muted",
      )}
    >
      <span className="block truncate" title={estudiante.documento}>
        {estudiante.nombre}
      </span>
    </TableHead>
  )
}

/** La celda es la ausencia del aviso: mismo estudiante y día (y asignatura, salvo en un grupo Diaria). */
function avisoDeCelda(aviso: AvisoAusencia, e: EstudianteGrupo, s: SesionGrupo): boolean {
  return (
    aviso.matricula === e.fkMatricula &&
    aviso.fecha === s.fecha.slice(0, 10) &&
    (aviso.asignaturaId == null || aviso.asignaturaId === s.fkAsignatura)
  )
}

function llevarAVista(el: HTMLElement | null) {
  el?.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" })
}

function MatrizSesiones({
  sesiones,
  estudiantes,
  totales,
  avisos,
  resaltado,
  planilla,
}: {
  sesiones: SesionGrupo[]
  estudiantes: EstudianteGrupo[]
  totales: typeof TOTALES
  avisos: AvisoAusencia[]
  /** «Ver aviso»: la celda de esta ausencia se resalta y se lleva a la vista. */
  resaltado: AvisoAusencia | null
  /** `diaria`: el grupo registra por día y la fecha abre la planilla diaria (Regla 115). */
  planilla: { sede: number; grupo: number; periodo?: number; diaria?: boolean } | null
}) {
  // Una columna por día: el back ya junta los bloques (la cascada de Llegó tarde es un Retraso).
  return (
    <Table className="min-w-max border-separate border-spacing-0" containerClassName="max-h-[60vh] overflow-y-auto">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead scope="col" className={cn(TH, "left-0 z-30 text-left")}>
            Estudiante
          </TableHead>
          {sesiones.map((s) => {
            const etiqueta = (
              <span className="font-medium text-primary tabular-nums">
                {fechaCorta(s.fecha)}
              </span>
            )
            return (
              <TableHead
                key={s.id}
                scope="col"
                className={cn(TH, "w-[75px] px-2 text-center", !s.registrada && SIN_REGISTRAR_ENCABEZADO)}
              >
                {planilla ? (
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        planilla.diaria ? (
                          <Link
                            to={paths.app.asistenciaDiaria.getHref()}
                            search={{
                              fecha: s.fecha,
                              sede: planilla.sede,
                              grupo: planilla.grupo,
                              desde: "grupo",
                              periodo: planilla.periodo,
                            }}
                            className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                          />
                        ) : (
                          <Link
                            to={paths.app.asistenciaManual.getHref()}
                            search={{
                              fecha: s.fecha,
                              sede: planilla.sede,
                              grupo: planilla.grupo,
                              asignatura: s.fkAsignatura,
                              desde: "grupo",
                              periodo: planilla.periodo,
                            }}
                            className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                          />
                        )
                      }
                    >
                      {etiqueta}
                    </TooltipTrigger>
                    <TooltipContent>
                      {planilla.diaria ? "Abrir la planilla diaria" : "Abrir la planilla de esta sesión"}
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  etiqueta
                )}
                {!s.registrada && (
                  <Badge variant="soft" color="warning" className="mx-auto mt-1 w-fit">
                    Pendiente
                  </Badge>
                )}
              </TableHead>
            )
          })}
          <EncabezadoTotales totales={totales} />
        </TableRow>
      </TableHeader>
      <TableBody>
        {estudiantes.map((e) => (
          <TableRow key={e.fkMatricula} className="group">
            <NombreEstudiante estudiante={e} />
            {sesiones.map((s) => {
              const celda = e.celdas.get(s.id)
              const l = s.registrada ? letra(celda) : ""
              const conAviso = avisos.some((a) => avisoDeCelda(a, e, s))
              const esResaltada = resaltado != null && avisoDeCelda(resaltado, e, s)
              return (
                <TableCell
                  key={s.id}
                  ref={esResaltada ? llevarAVista : undefined}
                  className={cn(
                    TD,
                    "text-center font-semibold group-hover:bg-muted/60",
                    !s.registrada && SIN_REGISTRAR,
                    COLOR_LETRA[l],
                    esResaltada && "ring-2 ring-primary ring-inset",
                  )}
                  title={
                    // Bloque de llegada: solo con Llegó tarde sin excusa (lo manda el back).
                    l === "T" && celda?.bloqueLlegada != null
                      ? `${NOMBRE_LETRA[l]} · Bloque ${celda.bloqueLlegada + 1}`
                      : NOMBRE_LETRA[l]
                  }
                >
                  {l}
                  {conAviso && (
                    <span role="img" aria-label="Aviso por revisar" title="Aviso por revisar" className="ml-0.5 text-primary">
                      ●
                    </span>
                  )}
                </TableCell>
              )
            })}
            <CeldasTotales t={totalesEstudiante(e, sesiones)} totales={totales} />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function MatrizAsignaturas({
  sesiones,
  estudiantes,
  totales,
  totalesDiarios,
}: {
  sesiones: SesionGrupo[]
  estudiantes: EstudianteGrupo[]
  totales: typeof TOTALES
  /** Grupo Diaria: totales del estudiante por día (/asistencias/diaria/por-grupo). */
  totalesDiarios?: Map<number, TotalesEstudiante>
}) {
  const asignaturas = agruparPorAsignatura(sesiones)
  return (
    <Table className="min-w-max border-separate border-spacing-0" containerClassName="max-h-[60vh] overflow-y-auto">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead scope="col" className={cn(TH, "left-0 z-30 text-left")}>
            Estudiante
          </TableHead>
          {asignaturas.map((a) => (
            <TableHead key={a.id} scope="col" className={cn(TH, "px-4 text-center")}>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <span className="cursor-help underline decoration-dotted underline-offset-4" />
                  }
                >
                  {a.nombre}
                </TooltipTrigger>
                <TooltipContent>Fallas · retrasos en {a.nombre}</TooltipContent>
              </Tooltip>
            </TableHead>
          ))}
          <EncabezadoTotales totales={totales} />
        </TableRow>
      </TableHeader>
      <TableBody>
        {estudiantes.map((e) => (
          <TableRow key={e.fkMatricula} className="group">
            <NombreEstudiante estudiante={e} />
            {asignaturas.map((a) => {
              const t = totalesEstudiante(e, a.sesiones)
              return (
                <TableCell
                  key={a.id}
                  className={cn(TD, "text-center tabular-nums group-hover:bg-muted/60")}
                >
                  <span
                    className={cn(
                      t.fallas > 0 ? "font-semibold text-red" : "text-muted-foreground",
                    )}
                  >
                    {t.fallas}
                  </span>
                  <span className="mx-1 text-muted-foreground/60">·</span>
                  <span
                    className={cn(
                      t.retrasos > 0 ? "font-semibold text-yellow" : "text-muted-foreground",
                    )}
                  >
                    {t.retrasos}
                  </span>
                </TableCell>
              )
            })}
            <CeldasTotales
              t={totalesDiarios?.get(e.fkMatricula) ?? totalesEstudiante(e, sesiones)}
              totales={totales}
            />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function agruparPorAsignatura(sesiones: SesionGrupo[]) {
  const map = new Map<number, { id: number; nombre: string; sesiones: SesionGrupo[] }>()
  for (const s of sesiones) {
    const a = map.get(s.fkAsignatura) ?? { id: s.fkAsignatura, nombre: s.asignatura, sesiones: [] }
    a.sesiones.push(s)
    map.set(s.fkAsignatura, a)
  }
  return [...map.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
}

function Leyenda({ todas }: { todas: boolean }) {
  if (todas) {
    return (
      <p className="text-xs text-muted-foreground">
        Cada asignatura muestra fallas · retrasos del período.
      </p>
    )
  }
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {(["A", "N", "N·J", "T", "—"] as const).map((l) => (
        <li key={l}>
          <b className={COLOR_LETRA[l]}>{l}</b> {NOMBRE_LETRA[l].replace(" en esa fecha", "")}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span className={cn("inline-block h-3 w-4 rounded-sm ring-1 ring-yellow-stroke", SIN_REGISTRAR)} />{" "}
        Sesión sin registrar
      </li>
    </ul>
  )
}

/** "Asignatura" → "Todas las asignaturas", "Dimensión" → "Todas las dimensiones"
 *  (solo se pluraliza la primera palabra);
 *  un rótulo en -o se asume masculino ("Campo" → "Todos los campos"). */
function opcionTodas(rotulo: string): string {
  const [r = "", ...resto] = rotulo.trim().toLocaleLowerCase("es").split(" ")
  const plural = /[aeiouáéó]$/.test(r)
    ? `${r}s`
    : /ón$/.test(r)
      ? `${r.slice(0, -2)}ones`
      : `${r}es`
  return [/o$/.test(r) ? "Todos los" : "Todas las", plural, ...resto].join(" ")
}
