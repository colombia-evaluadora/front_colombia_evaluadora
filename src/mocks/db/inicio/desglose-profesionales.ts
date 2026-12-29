import type { DesgloseRow, OpcionesDesgloseRow } from "@/features/inicio/api/rows"
import type { AgrupacionDesglose, FilaTabla } from "@/features/inicio/api/types/inicio"
import type { TablaPrototipo } from "@/mocks/db/inicio/desgloses-prototipo"

/**
 * Estudiantes por profesional de orientación (H.1.IND.14 territorial e IND.22 del establecimiento): por defecto una
 * fila por profesional; con Agrupar por Establecimiento (o Sede y Jornada), por grupo con profesionales, estudiantes a
 * cargo, menor y mayor carga y estudiantes sin profesional a cargo. A la fecha de hoy.
 */
export const DESGLOSES_POR_PROFESIONAL = new Set(["IND.14", "IND.22"])

/** Estudiantes sin profesional a cargo de cada grupo (los de H.1.IND.12 y 20). */
const SIN_PROFESIONAL: Record<string, number> = { "IE Central": 3, "IE San José": 5, "IE Sur": 3, "Sede Norte · Tarde": 3 }

/** Columna con el grupo de cada profesional: Establecimiento en el territorial, Sede y Jornada en el establecimiento. */
const columnaGrupo = (t: TablaPrototipo) => t.columnas[1]
const columnaCarga = (t: TablaPrototipo) => t.columnas[t.columnas.length - 1]
const dimensionDe = (t: TablaPrototipo): AgrupacionDesglose =>
  columnaGrupo(t).rotulo === "Establecimiento" ? "ESTABLECIMIENTO" : "SEDE_JORNADA"
const gruposDe = (t: TablaPrototipo) => [...new Set(t.filas.map((f) => String(f[columnaGrupo(t).id])))]

export function opcionesPorProfesional(t: TablaPrototipo, titulo: string, territorial: boolean): OpcionesDesgloseRow {
  const dimension = dimensionDe(t)
  return {
    titulo,
    corte: "HOY",
    nivel: territorial ? "TERRITORIAL" : "ESTABLECIMIENTO",
    descripcion: t.nota,
    filtros: [{ id: dimension, rotulo: columnaGrupo(t).rotulo, opciones: gruposDe(t).map((nombre, i) => ({ id: i + 1, nombre })) }],
    agrupar_por: ["PROFESIONAL", dimension],
    agrupar_inicial: "PROFESIONAL",
    mostrar: false,
  }
}

export function desglosePorProfesional(
  t: TablaPrototipo,
  agruparPor: AgrupacionDesglose | null,
  filtros: Record<string, number[]>,
): DesgloseRow {
  const grupo = columnaGrupo(t)
  const carga = columnaCarga(t)
  const grupos = gruposDe(t)
  const elegidos = new Set((filtros[dimensionDe(t)] ?? []).map((id) => grupos[id - 1]))
  const filas = t.filas.filter((f) => elegidos.size === 0 || elegidos.has(String(f[grupo.id])))
  const suma = (fs: FilaTabla[]) => fs.reduce((a, f) => a + Number(f[carga.id] ?? 0), 0)

  if (agruparPor !== dimensionDe(t)) {
    const conClave = filas.map((f, i) => ({ ...f, clave: i + 1 }))
    const total: FilaTabla = { ...Object.fromEntries(t.columnas.map((c) => [c.id, ""])), grupo: "Total", [carga.id]: suma(filas) }
    return { columnas: t.columnas, filas: conClave, total, total_count: conClave.length }
  }

  const porGrupo = grupos
    .filter((g) => elegidos.size === 0 || elegidos.has(g))
    .map((g, i): FilaTabla => {
      const cargas = filas.filter((f) => f[grupo.id] === g).map((f) => Number(f[carga.id] ?? 0))
      return {
        clave: i + 1,
        grupo: g,
        profesionales: cargas.length,
        estudiantes: cargas.reduce((a, n) => a + n, 0),
        menor: Math.min(...cargas),
        mayor: Math.max(...cargas),
        sin_profesional: SIN_PROFESIONAL[g] ?? 0,
      }
    })
  const total: FilaTabla = {
    grupo: "Total",
    profesionales: porGrupo.reduce((a, f) => a + Number(f.profesionales), 0),
    estudiantes: porGrupo.reduce((a, f) => a + Number(f.estudiantes), 0),
    menor: Math.min(...porGrupo.map((f) => Number(f.menor))),
    mayor: Math.max(...porGrupo.map((f) => Number(f.mayor))),
    sin_profesional: porGrupo.reduce((a, f) => a + Number(f.sin_profesional), 0),
  }
  return {
    columnas: [
      { id: "grupo", rotulo: grupo.rotulo, tipo: "TEXTO" },
      { id: "profesionales", rotulo: "Profesionales", tipo: "CANTIDAD" },
      { id: "estudiantes", rotulo: "Estudiantes a cargo", tipo: "CANTIDAD" },
      { id: "menor", rotulo: "Menor carga", tipo: "CANTIDAD" },
      { id: "mayor", rotulo: "Mayor carga", tipo: "CANTIDAD" },
      { id: "sin_profesional", rotulo: "Estudiantes sin profesional a cargo", tipo: "CANTIDAD" },
    ],
    filas: porGrupo,
    total,
    total_count: porGrupo.length,
  }
}
