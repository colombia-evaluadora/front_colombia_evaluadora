import type { Licencia, ModuloLicencia } from "@/features/administration/licencia/api/types"
import { navigationMenu } from "@/mocks/db/navigation"

// Van con toda instalación: no se contratan.
const NO_LICENCIABLES = /administraci|inicio|bit[aá]cora|establecimiento/i

function modulosDelMenu(): ModuloLicencia[] {
  return navigationMenu
    .filter((m) => m.idParent == null && !NO_LICENCIABLES.test(m.name))
    .map((m) => ({
      codigo: String(m.id),
      nombre: m.name,
      submodulos: navigationMenu
        .filter((s) => s.idParent === m.id && s.path)
        .map((s) => ({ codigo: String(s.id), nombre: s.name })),
    }))
    .filter((m) => m.submodulos.length > 0)
}

const esNoIncluido = (m: ModuloLicencia) => /comunicaciones/i.test(m.nombre)

const hace = (horas: number) => new Date(Date.now() - horas * 3_600_000).toISOString()

const base: Licencia = {
  estado: "VIGENTE",
  cliente: "Secretaría de Educación de Santander",
  modalidad: "INFRAESTRUCTURA_CLIENTE",
  fechaInicio: "2026-06-01",
  fechaFin: "2027-05-31",
  zonaHoraria: "hora de Colombia",
  cupoContratado: 30,
  cupoUtilizado: 27,
  cupoEnTramite: 0,
  ultimaComunicacion: hace(1),
  conectado: true,
  version: 3,
  modulos: modulosDelMenu(),
}

/** Variantes del prototipo (S.15.LIC.1b–1h); se elige con localStorage `licencia-mock-escenario`. */
export const ESCENARIOS_LICENCIA: Record<string, Partial<Licencia>> = {
  vigente: {},
  "sin-conexion": { conectado: false, ultimaComunicacion: hace(40) },
  vencida: { estado: "VENCIDA", fechaInicio: "2025-12-01", fechaFin: "2026-11-16" },
  suspendida: { estado: "SUSPENDIDA" },
  programada: { estado: "PROGRAMADA", fechaInicio: "2027-12-01", fechaFin: "2028-11-30", cupoUtilizado: 0 },
  pendiente: {
    estado: "PENDIENTE_ACTIVACION",
    cliente: null,
    modalidad: null,
    fechaInicio: null,
    fechaFin: null,
    cupoContratado: 0,
    cupoUtilizado: 0,
    ultimaComunicacion: null,
    version: 0,
    modulos: [],
  },
  "cupo-completo": { cupoUtilizado: 30 },
  "no-valida": { estado: "NO_VALIDA" },
  "modulo-no-incluido": { modulos: base.modulos.filter((m) => !esNoIncluido(m)) },
}

export function escenarioLicencia(): string {
  const e = typeof localStorage === "undefined" ? null : localStorage.getItem("licencia-mock-escenario")
  return e && e in ESCENARIOS_LICENCIA ? e : "vigente"
}

export function licenciaDb(): Licencia {
  return { ...base, ...ESCENARIOS_LICENCIA[escenarioLicencia()] }
}

/** Menús de los módulos que la licencia no trae: no salen en el lateral ni se abren por dirección. */
export function menusNoIncluidos(): Set<number> {
  const { estado, modulos } = licenciaDb()
  if (estado === "PENDIENTE_ACTIVACION") return new Set()
  const incluidos = new Set(modulos.map((m) => m.codigo))
  const fuera = base.modulos.filter((m) => !incluidos.has(m.codigo)).map((m) => Number(m.codigo))
  return new Set(navigationMenu.filter((m) => fuera.includes(m.idParent ?? m.id)).map((m) => m.id))
}

export function rutasNoIncluidas(): { path: string }[] {
  const fuera = menusNoIncluidos()
  return navigationMenu.flatMap((m) => (fuera.has(m.id) && m.path ? [{ path: m.path }] : []))
}

export const solicitudesAmpliacionDb: { cupoAdicional: number; motivo: string; fecha: string }[] = []
