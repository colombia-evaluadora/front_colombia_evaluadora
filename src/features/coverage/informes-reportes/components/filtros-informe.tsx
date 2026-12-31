import { useQuery } from "@tanstack/react-query"

import { coberturaInformesReportesRoute } from "@/router"
import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { fetchGrados } from "@/features/coverage/matricula/api/query/use-matricula-dependent-catalogs-query"
import { useMatriculaCatalogQuery } from "@/features/coverage/matricula/api/query/use-matricula-catalog-select"
import { useListaFiltroQuery } from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"
import { useAlcanceInforme } from "@/features/coverage/informes-reportes/api/alcance"
import { informesKeys, usePeriodosInformeQuery } from "@/features/coverage/informes-reportes/api/informes"
import { useGruposAdmisionQuery } from "@/features/coverage/informes-reportes/api/cobertura"
import { useGradosCatalogQuery } from "@/features/establishment/academic-period/api/query/catalogos-lista-valor"
import type { InformesSearch } from "@/features/coverage/informes-reportes/api/schema"

type Campo = "sede" | "jornada" | "periodo" | "grado" | "tipo" | "edad" | "metodologia" | "nuevo" | "grupoAdmision" | "direccion" | "estadoTraslado" | "modalidad" | "municipio" | "origen"
const CASCADA = ["sede", "jornada", "periodo", "grado"] as const

const TIPOS = [
  { value: "PRINCIPAL", label: "Principal" },
  { value: "COMPLEMENTARIA", label: "Complementaria" },
]
const DIRECCIONES = [
  { value: "ENTRANTE", label: "Entrante" },
  { value: "SALIENTE", label: "Saliente" },
]
const NUEVO = [
  { value: "S", label: "Sí" },
  { value: "N", label: "No" },
]

const unicos = (vs: string[]) => [...new Set(vs.filter(Boolean))].map((v) => ({ value: v, label: v }))

/**
 * Parámetros de un informe de resumen en una fila de selectores (C.4.MAT.1):
 * Sede, Jornada, Período (Abiertos y Cerrados, con su estado) y Grado, más los
 * campos extra que pida el informe. Cambiar uno limpia los que dependen de él.
 */
export function FiltrosInforme({
  campos,
  soloCerrados = false,
  obligatorios = [],
}: {
  campos: Campo[]
  soloCerrados?: boolean
  /** Hay que elegir uno: sin la opción «Todos». */
  obligatorios?: Campo[]
}) {
  const todos = (campo: Campo, texto = "Todos") => (obligatorios.includes(campo) ? "" : texto)
  const search = coberturaInformesReportesRoute.useSearch()
  const navigate = coberturaInformesReportesRoute.useNavigate()
  const { data: periodos = [], isSuccess } = usePeriodosInformeQuery()
  const { data: grados = [] } = useQuery({
    queryKey: [...informesKeys.all, "grados", search.periodo ?? "none"] as const,
    queryFn: () => fetchGrados(search.periodo ?? 0),
    enabled: Boolean(search.periodo),
  })
  // Sin selector de período (Inscripciones, Lista del sorteo) el grado sale de la lista GRADOS.
  const conPeriodo = campos.includes("periodo")
  const { data: catalogoGrados = [] } = useGradosCatalogQuery()
  const { data: grupos = [] } = useGruposAdmisionQuery()
  const { data: metodologias = [] } = useMatriculaCatalogQuery("metodologia")
  // Listas ESTADO_TRASLADO_RESERVA y SITUACION_EDAD: el valor es el código que filtra el back.
  const aOpciones = (filas: [string, string][]) => filas.map(([value, label]) => ({ value, label }))
  const { data: estadosTraslado = [] } = useListaFiltroQuery("ESTADO_TRASLADO_RESERVA", "codigo")
  const { data: edades = [] } = useListaFiltroQuery("SITUACION_EDAD", "codigo")
  const { data: modalidades = [] } = useListaFiltroQuery("MODALIDAD_MATRICULA", "pk")
  // C.4.COB.6a: quien solo ve su establecimiento no filtra por municipio ni por origen.
  const alcance = useAlcanceInforme(campos.includes("municipio") || campos.includes("origen"))
  const opcionesGrado = conPeriodo
    ? grados.map((g) => ({ value: String(g.valor), label: g.nombre }))
    : catalogoGrados.map((g) => ({ value: String(g.valor), label: g.nombre }))

  // El libro de registro solo se genera de períodos Cerrados (C.4.LIB.1).
  const enSede = periodos.filter((p) => (!search.sede || p.sede === search.sede) && (!soloCerrados || p.estado === "CERRADO"))
  const enJornada = enSede.filter((p) => !search.jornada || p.jornada === search.jornada)

  function set(campo: Campo, valor: string) {
    const numerico = ["periodo", "grado", "grupoAdmision", "metodologia", "modalidad", "municipio", "origen"].includes(campo)
    const clave = campo === "origen" ? "establecimiento" : campo
    const i = CASCADA.indexOf(campo as (typeof CASCADA)[number])
    const limpiar = i >= 0 ? Object.fromEntries(CASCADA.slice(i + 1).map((k) => [k, undefined])) : {}
    navigate({
      search: (prev: InformesSearch) => ({ ...prev, ...limpiar, [clave]: valor === "" ? undefined : numerico ? Number(valor) : valor, page: 0 }),
      replace: true,
    })
  }

  return (
    <>
      {campos.includes("sede") && (
        <ComboOpciones id="inf-f-sede" label="Sede" todos="Todas" size="sm" value={search.sede ?? ""} options={unicos(periodos.map((p) => p.sede))} onChange={(v) => set("sede", v)} />
      )}
      {campos.includes("jornada") && (
        <ComboOpciones id="inf-f-jornada" label="Jornada" todos={todos("jornada", "Todas")} size="sm" value={search.jornada ?? ""} options={unicos(enSede.map((p) => p.jornada))} onChange={(v) => set("jornada", v)} />
      )}
      {campos.includes("periodo") && (
        <ComboOpciones
          id="inf-f-periodo"
          label="Período"
          todos={todos("periodo")}
          size="sm"
          value={search.periodo ? String(search.periodo) : ""}
          options={enJornada.map((p) => ({
            value: String(p.id),
            label: `${[p.anio, p.nombre].filter(Boolean).join(" · ")} (${p.estado === "CERRADO" ? "Cerrado" : "Abierto"})`,
          }))}
          onChange={(v) => set("periodo", v)}
          disabled={isSuccess && soloCerrados && !enJornada.length}
          placeholder={isSuccess && soloCerrados && !enJornada.length ? "No hay períodos cerrados" : undefined}
        />
      )}
      {campos.includes("grado") && (
        <ComboOpciones
          id="inf-f-grado"
          label="Grado"
          todos={todos("grado")}
          size="sm"
          value={search.grado != null ? String(search.grado) : ""}
          options={opcionesGrado}
          onChange={(v) => set("grado", v)}
          disabled={conPeriodo && !search.periodo}
          placeholder={conPeriodo && !search.periodo ? "Elija el período primero" : undefined}
        />
      )}
      {campos.includes("grupoAdmision") && (
        <ComboOpciones
          id="inf-f-grupo-admision"
          label="Grupo de admisión"
          todos={todos("grupoAdmision")}
          size="sm"
          value={search.grupoAdmision ? String(search.grupoAdmision) : ""}
          options={grupos.map((g) => ({ value: String(g.id), label: g.nombre }))}
          onChange={(v) => set("grupoAdmision", v)}
        />
      )}
      {campos.includes("direccion") && (
        <ComboOpciones id="inf-f-direccion" label="Dirección" size="sm" value={search.direccion ?? ""} options={DIRECCIONES} onChange={(v) => set("direccion", v)} />
      )}
      {campos.includes("estadoTraslado") && (
        <ComboOpciones id="inf-f-estado-traslado" label="Estado del traslado" size="sm" value={search.estadoTraslado ?? ""} options={aOpciones(estadosTraslado)} onChange={(v) => set("estadoTraslado", v)} />
      )}
      {campos.includes("modalidad") && (
        <ComboOpciones id="inf-f-modalidad" label="Modalidad" todos="Todas" size="sm" value={search.modalidad != null ? String(search.modalidad) : ""} options={aOpciones(modalidades)} onChange={(v) => set("modalidad", v)} />
      )}
      {alcance.veVarios && campos.includes("municipio") && (
        <ComboOpciones id="inf-f-municipio" label="Municipio" todos="Todos" size="sm" value={search.municipio ? String(search.municipio) : ""} options={alcance.municipios} onChange={(v) => set("municipio", v)} />
      )}
      {alcance.veVarios && campos.includes("origen") && (
        <ComboOpciones
          id="inf-f-origen"
          label="Establecimiento de origen"
          todos="Todos"
          size="sm"
          value={search.establecimiento ? String(search.establecimiento) : ""}
          options={alcance.establecimientos}
          onChange={(v) => set("origen", v)}
        />
      )}
      {campos.includes("tipo") && (
        <ComboOpciones id="inf-f-tipo" label="Tipo de matrícula" todos="Todas" size="sm" value={search.tipo ?? ""} options={TIPOS} onChange={(v) => set("tipo", v)} />
      )}
      {campos.includes("edad") && (
        <ComboOpciones id="inf-f-edad" label="Situación de edad" todos="Todas" size="sm" value={search.edad ?? ""} options={aOpciones(edades)} onChange={(v) => set("edad", v)} />
      )}
      {campos.includes("metodologia") && (
        <ComboOpciones
          id="inf-f-metodologia"
          label="Metodología"
          todos="Todas"
          size="sm"
          value={search.metodologia != null ? String(search.metodologia) : ""}
          options={metodologias.map((m) => ({ value: String(m.id), label: m.nombre }))}
          onChange={(v) => set("metodologia", v)}
        />
      )}
      {campos.includes("nuevo") && (
        <ComboOpciones id="inf-f-nuevo" label="Nuevo" todos="Todos" size="sm" value={search.nuevo ?? ""} options={NUEVO} onChange={(v) => set("nuevo", v)} />
      )}
    </>
  )
}
