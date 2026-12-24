import { establishmentsRowsDb } from "@/mocks/db/establishments"

/**
 * Datos de la pestaña Herramientas externas (E.1.HER.1 a HER.3; sso V576.1, Regla 118).
 * - IE Central (el establecimiento del Rector y del Administrador demo): Documentos colaborativos y Sesiones de
 *   audio y video configuradas; Pizarra sin configurar.
 * - Colegio Santa Inés: solo Sesiones de audio y video.
 * - IE San José: ninguna configurada (E.1.HER.1b). Quitar las dos de IE Central también deja ese estado.
 */

/** Lista de Valores HERRAMIENTA_ESPACIO, en su orden. */
export const HERRAMIENTAS_ESPACIO_MOCK = [
  { pk: 9501, codigo: "DOCUMENTOS", nombre: "Documentos colaborativos" },
  { pk: 9502, codigo: "SESIONES", nombre: "Sesiones de audio y video" },
  { pk: 9503, codigo: "PIZARRA", nombre: "Pizarra" },
]

export interface ConfiguracionHerramientaMock {
  id: number
  establecimientoId: number
  herramientaId: number
  proveedor: string
  dominios: string[]
  urlCrear: string | null
  configuradaPor: string
  configuradoAt: string
  /** Quitar es baja lógica: la fila queda inactiva. */
  activo: boolean
}

const establecimientoPorNombre = (nombre: string, respaldo: number) =>
  establishmentsRowsDb.find((e) => e.name === nombre)?.id ?? establishmentsRowsDb[respaldo]?.id ?? 0

export const EE_HERRAMIENTAS_PROPIO = establecimientoPorNombre("IE Central", 0)
const EE_SANTA_INES = establecimientoPorNombre("Colegio Santa Inés", 2)

export const configuracionesHerramientasDb: ConfiguracionHerramientaMock[] = [
  {
    id: 301,
    establecimientoId: EE_HERRAMIENTAS_PROPIO,
    herramientaId: 9501,
    proveedor: "Google Docs",
    dominios: ["docs.google.com"],
    urlCrear: "https://docs.google.com/document/create",
    configuradaPor: "Rector Demo",
    configuradoAt: "2027-02-04T09:30:00",
    activo: true,
  },
  {
    id: 302,
    establecimientoId: EE_HERRAMIENTAS_PROPIO,
    herramientaId: 9502,
    proveedor: "Google Meet",
    dominios: ["meet.google.com"],
    urlCrear: "https://meet.google.com/new",
    configuradaPor: "Rector Demo",
    configuradoAt: "2027-02-04T09:45:00",
    activo: true,
  },
  {
    id: 303,
    establecimientoId: EE_SANTA_INES,
    herramientaId: 9502,
    proveedor: "Microsoft Teams",
    dominios: ["teams.microsoft.com", "teams.live.com"],
    urlCrear: null,
    configuradaPor: "Sandra Patricia Ruiz",
    configuradoAt: "2027-01-20T15:10:00",
    activo: true,
  },
]
