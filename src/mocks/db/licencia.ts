import type { ConsultaCreacion, FinalidadEntorno, MotivoBloqueoCreacion } from "@/lib/cupo-licencia"
import type { Licencia, ModuloLicencia } from "@/features/administration/licencia/api/types"
import type { Establishment } from "@/features/establishment/institution/api/types/establishment"
import { CLAVE_ESCENARIO_LICENCIA } from "@/features/administration/licencia/lib/escenario-mock"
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
  // Entornos (Servicio de Licencias, Regla 23): la licencia es la vigente de producción.
  respaldo: {},
  prueba: {},
}

/** Etiquetas del selector «Licencia (solo datos de prueba)», con la pantalla del prototipo que reproduce cada una. */
export const ETIQUETAS_ESCENARIO: Record<keyof typeof ESCENARIOS_LICENCIA, string> = {
  vigente: "Vigente con cupo (E.1.EST.3a)",
  "cupo-completo": "Cupo completo (E.1.EST.4, 4e y E.2.MOV.2a)",
  vencida: "Licencia vencida (E.1.EST.4a)",
  suspendida: "Licencia suspendida (E.1.EST.4b)",
  "sin-conexion": "Sin conexión con el servicio (E.1.EST.4c)",
  "no-valida": "Licencia alterada (E.1.EST.4d)",
  respaldo: "Entorno de respaldo (E.1.EST.4f y 4g)",
  prueba: "Entorno de prueba (E.1.EST.4h)",
  programada: "Licencia programada (S.15.LIC.1e)",
  pendiente: "Pendiente de activación (S.15.LIC.1f)",
  "modulo-no-incluido": "Módulo no incluido (S.15.MOD.1)",
}

export function escenarioLicencia(): string {
  const e = typeof localStorage === "undefined" ? null : localStorage.getItem(CLAVE_ESCENARIO_LICENCIA)
  return e && e in ESCENARIOS_LICENCIA ? e : "vigente"
}

export function licenciaDb(): Licencia {
  return { ...base, ...ESCENARIOS_LICENCIA[escenarioLicencia()] }
}

export function entornoDb(): FinalidadEntorno {
  const e = escenarioLicencia()
  return e === "respaldo" ? "RESPALDO" : e === "prueba" ? "PRUEBA" : "PRODUCCION"
}

/** Consulta previa de crear o convertir: en prueba no se pide autorización; en respaldo se bloquea. */
export function consultaCreacionDb(): ConsultaCreacion {
  const l = licenciaDb()
  const entorno = entornoDb()
  const negar = (motivo: MotivoBloqueoCreacion | null): ConsultaCreacion => ({
    permitida: false,
    motivo,
    cupoContratado: l.cupoContratado,
    cupoUtilizado: l.cupoUtilizado,
    fechaFin: l.fechaFin,
  })
  if (entorno === "PRUEBA") return { ...negar(null), permitida: true }
  if (entorno === "RESPALDO") return negar("RESPALDO")
  if (!l.conectado) return negar("SIN_CONEXION")
  if (l.estado === "NO_VALIDA") return negar("NO_VALIDA")
  if (l.estado === "SUSPENDIDA") return negar("SUSPENDIDA")
  if (l.estado === "VENCIDA") return negar("VENCIDA")
  if (l.cupoUtilizado + l.cupoEnTramite >= l.cupoContratado) return negar("CUPO_COMPLETO")
  // Programada y pendiente no tienen mensaje en la Sección 8: el guardado (reserva) las rechaza.
  return { ...negar(null), permitida: true }
}

/** Solo existe en el entorno de prueba (E.1.EST.4h). */
export const establecimientosDePruebaDb: Establishment[] = [
  {
    id: 9001,
    dane: "168001000999",
    name: "IE Piloto",
    nit: "900999999-9",
    municipality: "Bucaramanga",
    department: "Santander",
    sector: "Oficial",
    rector: "Marta Gómez Ruiz",
    dePrueba: true,
  },
]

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
