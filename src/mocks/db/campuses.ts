import { ZONES } from "@/mocks/db/catalogs/establishment"

import type { Campus } from "@/features/establishment/campuses/api/types/campus"

const URBANA = ZONES.find((zone) => zone.code === "URBANA") ?? null
const RURAL = ZONES.find((zone) => zone.code === "RURAL") ?? null

/**
 * Sedes del prototipo (E.2.LIS.2, E.2.DET.1, E.2.PRI.2): las cuatro de IE Central
 * en el orden de su consecutivo y, al final, la principal de IE San José. El reparto
 * por establecimiento, consecutivo, jornadas y estado vive en `campus-details.ts`.
 */
export const campusesDb: Campus[] = [
  {
    id: 1,
    name: "IE Central",
    dane: "168001000123",
    zone: URBANA,
    neighborhood: "Centro",
    commune: "3",
    address: "Calle 5 # 2-10",
    phone: "6076012345",
  },
  {
    id: 2,
    name: "Sede 2",
    dane: "168001000231",
    zone: URBANA,
    neighborhood: "San Francisco",
    commune: "4",
    address: "Calle 10 # 4-20",
    phone: "6076345678",
  },
  {
    id: 3,
    name: "Sede Rural La Esperanza",
    dane: "268001000045",
    zone: RURAL,
    neighborhood: "Vereda La Esperanza",
    commune: "",
    address: "Kilómetro 8 vía a Matanza",
    phone: "6076451230",
  },
  {
    id: 4,
    name: "Sede Norte",
    dane: "168001000512",
    zone: URBANA,
    neighborhood: "Kennedy",
    commune: "1",
    address: "Carrera 9 # 32N-15",
    phone: "6076398812",
  },
  {
    id: 5,
    name: "IE San José",
    dane: "168001000412",
    zone: URBANA,
    neighborhood: "San Francisco",
    commune: "4",
    address: "Carrera 22 # 10-45",
    phone: "6076345678",
  },
]

export const campusesRowsDb: Campus[] = [...campusesDb]

// Autoincremental simulado, continúa después de las sembradas arriba. Lo
// consume el handler de `POST /establishments/campuses`, que es quien decide
// el id de una sede nueva — acá solo se persiste el `Campus` ya completo.
let nextCampusId = campusesDb.length + 1

export function takeNextCampusId(): number {
  return nextCampusId++
}

export function upsertCampusDetails(campus: Campus) {
  const detailsIndex = campusesDb.findIndex((item) => item.id === campus.id)
  const rowIndex = campusesRowsDb.findIndex((item) => item.id === campus.id)

  if (detailsIndex >= 0) {
    campusesDb[detailsIndex] = campus
  } else {
    campusesDb.unshift(campus)
  }

  if (rowIndex >= 0) {
    campusesRowsDb[rowIndex] = campus
  } else {
    campusesRowsDb.unshift(campus)
  }

  return campus
}

export function deleteCampusDetails(id: number) {
  const detailsIndex = campusesDb.findIndex((item) => item.id === id)
  const rowIndex = campusesRowsDb.findIndex((item) => item.id === id)

  if (detailsIndex >= 0) {
    campusesDb.splice(detailsIndex, 1)
  }

  if (rowIndex >= 0) {
    campusesRowsDb.splice(rowIndex, 1)
  }
}

export function deleteManyCampusDetails(ids: number[]) {
  const idSet = new Set(ids)

  for (let index = campusesDb.length - 1; index >= 0; index -= 1) {
    if (idSet.has(campusesDb[index].id)) {
      campusesDb.splice(index, 1)
    }
  }

  for (let index = campusesRowsDb.length - 1; index >= 0; index -= 1) {
    if (idSet.has(campusesRowsDb[index].id)) {
      campusesRowsDb.splice(index, 1)
    }
  }
}