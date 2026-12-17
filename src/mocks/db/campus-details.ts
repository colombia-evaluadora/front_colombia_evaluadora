import { campusesDb } from "@/mocks/db/campuses"
import { establishmentsRowsDb } from "@/mocks/db/establishments"

import type { CampusStatus } from "@/features/establishment/campuses/api/types/campus"
import type { InfluenceArea } from "@/features/establishment/campuses/lib/geo"

/**
 * Lo que el listado y el detalle de sedes necesitan además del `Campus` de
 * `campuses.ts` (que comparten otros mocks): establecimiento, consecutivo,
 * estado, jornadas y catálogo de especialidades. Mismo reparto de sedes entre
 * establecimientos que `/establecimientos/sedes/opciones`.
 */
export interface CampusMockDetail {
  establishmentId: number
  consecutive: string
  status: CampusStatus
  workScheduleIds: number[]
  /** "latitud,longitud" o null (pendiente). */
  location: string | null
  influenceArea: InfluenceArea | null
}

export interface CampusSpecialtyMock {
  id: number
  campusId: number
  specialtyId: number
  ownName: string | null
  status: CampusStatus
  description?: string | null
  activities?: string | null
}

/** Lista general de especialidades con su carácter (TESPECIALIDAD), sin "No aplica". */
export const SPECIALTY_CATALOG = [
  { id: 2, nombre: "Académico", fk_caracter: 51876, caracter_nombre: "Académico", es_otra: false },
  { id: 7, nombre: "Agropecuario", fk_caracter: 51854, caracter_nombre: "Técnico", es_otra: false },
  { id: 5, nombre: "Comercial", fk_caracter: 51854, caracter_nombre: "Técnico", es_otra: false },
  { id: 3, nombre: "Industrial", fk_caracter: 51854, caracter_nombre: "Técnico", es_otra: false },
  { id: 8, nombre: "Promoción social", fk_caracter: 51854, caracter_nombre: "Técnico", es_otra: false },
  { id: 4, nombre: "Otra", fk_caracter: 51854, caracter_nombre: "Técnico", es_otra: true },
  { id: 23, nombre: "Normalista", fk_caracter: 51911, caracter_nombre: "Normalista", es_otra: false },
]

/** Especialidades que "usan" asignaturas o matrículas en el mock: no se pueden eliminar. */
export const SPECIALTIES_IN_USE = new Set([5])

export const campusDetailsDb = new Map<number, CampusMockDetail>()
{
  const ieCentral = establishmentsRowsDb[0]?.id ?? 0
  const ieSanJose = establishmentsRowsDb[1]?.id ?? ieCentral
  // Jornadas (ids de `jornadasDb`): 1 Mañana, 2 Tarde, 5 Única. Ubicaciones en Bucaramanga; las
  // principales nacen sin ubicación (Regla 85, E.2.PRI.1).
  const detalles: [number, CampusMockDetail][] = [
    [1, { establishmentId: ieCentral, consecutive: "1", status: "A", workScheduleIds: [1, 2, 5], location: null, influenceArea: null }],
    [
      2,
      {
        establishmentId: ieCentral,
        consecutive: "2",
        status: "A",
        workScheduleIds: [1, 2],
        location: "7.122800,-73.126100",
        influenceArea: {
          type: "Polygon",
          coordinates: [[[-73.1285, 7.1215], [-73.1262, 7.1243], [-73.1232, 7.1240], [-73.1222, 7.1218], [-73.1244, 7.1206], [-73.1285, 7.1215]]],
        },
      },
    ],
    [3, { establishmentId: ieCentral, consecutive: "3", status: "I", workScheduleIds: [5], location: "7.205000,-73.110000", influenceArea: null }],
    [4, { establishmentId: ieCentral, consecutive: "4", status: "A", workScheduleIds: [1], location: "7.140200,-73.132400", influenceArea: null }],
    [5, { establishmentId: ieSanJose, consecutive: "1", status: "A", workScheduleIds: [1, 2], location: null, influenceArea: null }],
  ]
  for (const [campusId, detail] of detalles) {
    if (campusesDb.some((campus) => campus.id === campusId)) campusDetailsDb.set(campusId, detail)
  }
}

/**
 * Catálogo de especialidades del prototipo (E.2.PRI.2, E.2.DET.1): Académico, Comercial,
 * Otra «Turismo y hotelería» y Agropecuario inactiva en IE Central y Sede 2. Sede Norte
 * no tiene ninguna (E.2.AGR.4) y la rural solo la académica.
 */
function catalogoBase(campusId: number, base: number): CampusSpecialtyMock[] {
  return [
    { id: base + 1, campusId, specialtyId: 2, ownName: null, status: "A" },
    {
      id: base + 2,
      campusId,
      specialtyId: 5,
      ownName: null,
      status: "A",
      description: "Formación en contabilidad, gestión empresarial y emprendimiento.",
      activities: "Feria empresarial anual y visitas a empresas del municipio.",
    },
    {
      id: base + 3,
      campusId,
      specialtyId: 4,
      ownName: "Turismo y hotelería",
      status: "A",
      description: "Formación en servicios turísticos y hoteleros.",
      activities: "Recorridos por la ruta turística de Bucaramanga.",
    },
    { id: base + 4, campusId, specialtyId: 7, ownName: null, status: "I" },
  ]
}

export const campusSpecialtiesDb: CampusSpecialtyMock[] = [
  ...catalogoBase(1, 0),
  ...catalogoBase(2, 10),
  { id: 21, campusId: 3, specialtyId: 2, ownName: null, status: "A" },
  { id: 41, campusId: 5, specialtyId: 2, ownName: null, status: "A" },
]

let nextSpecialtyItemId = 100

export function takeNextSpecialtyItemId(): number {
  return nextSpecialtyItemId++
}
