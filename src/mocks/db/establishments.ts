import type {
  Establishment,
  EstablishmentDetails,
} from "@/features/establishment/institution/api/types/establishment"
import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog"
import type { Municipality } from "@/features/establishment/institution/api/types/location"
import type { Person } from "@/features/establishment/employees/api/types/person"
import { CALENDARS, DISABILITIES, IDIOMAS, LEGAL_TYPES, MODALIDADES_PRESTACION, ZONES } from "@/mocks/db/catalogs/establishment"
import { DOCUMENT_TYPES } from "@/mocks/db/catalogs/document-types"
import { GENDERS } from "@/mocks/db/catalogs/genders"
import { MUNICIPALITIES } from "@/mocks/db/catalogs/municipalities"

/**
 * Datos del prototipo (E.1.LIS.1b, E.1.EST.2): IE Central es el primero del
 * listado y el que se abre por defecto; IE San José es la otra fila que muestra
 * el listado. Fijos, sin faker, para que las pantallas coincidan con el prototipo.
 */

// Autoincremental simulado: la base real asigna el id al crear.
let nextEstablishmentId = 1

/** Toma el ítem del catálogo por su `code` (conserva el `id` real que resuelven los `<Select>`). */
function catalogItem(items: CatalogItem[], code: string): CatalogItem {
  const item = items.find((entry) => entry.code === code) ?? items[0]
  return { id: item.id, code: item.code, name: item.name }
}

/** Texto libre de barrio, comuna o localidad (el formulario solo usa `name`). */
function freeText(name: string): CatalogItem {
  return { id: 0, code: name, name }
}

function municipality(code: string): Municipality {
  const item = MUNICIPALITIES.find((entry) => entry.code === code) ?? MUNICIPALITIES[0]
  return {
    id: item.id,
    code: item.code,
    name: item.name,
    department: {
      id: item.department.id,
      code: String(item.department.id),
      name: item.department.name,
    },
  }
}

// Cédula de ciudadanía (id 2 en TIPO_DOCUMENTO).
const CC: CatalogItem = DOCUMENT_TYPES[1]
const MASCULINO = catalogItem(GENDERS, "M")
const FEMENINO = catalogItem(GENDERS, "F")

let nextPersonId = 1

function person(data: Omit<Person, "id" | "documentType">): Person {
  return { id: nextPersonId++, documentType: CC, ...data }
}

function seedEstablishment(data: {
  name: string
  dane: string
  nit: string
  neighborhood: string
  commune: string
  address: string
  email: string
  website: string
  phone: string
  approvalResolution: string
  licenseDate: string
  principal: Person
  secretary: Person
  /** Por defecto Oficial, Bucaramanga y oferente de cupo contratado (los dos del prototipo). */
  nonOfficial?: boolean
  municipalityCode?: string
}): EstablishmentDetails {
  return {
    id: nextEstablishmentId++,
    basicInfo: {
      name: data.name,
      dane: data.dane,
      nit: data.nit,
      ownershipType: catalogItem(LEGAL_TYPES, data.nonOfficial ? "PRIVATE" : "OFFICIAL"),
      serviceModality: catalogItem(MODALIDADES_PRESTACION, "PRESTACION_DIRECTA"),
      contractedQuotaProvider: !data.nonOfficial,
    },
    address: {
      municipality: municipality(data.municipalityCode ?? "68001"),
      zone: catalogItem(ZONES, "URBANA"),
      district: freeText(data.neighborhood),
      commune: freeText(data.commune),
      locality: null,
      address: data.address,
    },
    contact: {
      email: data.email,
      website: data.website,
      phone: data.phone,
      fax: "",
    },
    additionalInfo: {
      approvalResolution: data.approvalResolution,
      teachingLanguage: catalogItem(IDIOMAS, "ES"),
      calendar: catalogItem(CALENDARS, "A"),
      costRegime: null,
      populationGender: null,
      tuitionRange: null,
      disabilityType: catalogItem(DISABILITIES, "NA"),
      operatingLicense: true,
      licenseStatus: "Vigente",
      licenseDate: data.licenseDate,
      ethnicAttention: false,
      giftedAttention: false,
      subsidy: false,
    },
    principal: data.principal,
    secretary: data.secretary,
  }
}

function seedEstablishments(): EstablishmentDetails[] {
  return [
    seedEstablishment({
      name: "IE Central",
      dane: "168001000123",
      nit: "900123456-7",
      neighborhood: "Centro",
      commune: "3",
      address: "Calle 5 # 2-10",
      email: "contacto@iecentral.edu.co",
      website: "https://www.iecentral.edu.co",
      phone: "6076012345",
      approvalResolution: "Resolución 0456 de 2005",
      licenseDate: "2005-03-15T00:00:00.000Z",
      principal: person({
        identification: "91234567",
        firstName: "Hernando",
        lastName: "Suárez",
        secondLastName: "Pinto",
        birthDate: "1972-03-14T00:00:00.000Z",
        gender: MASCULINO,
        email: "rector@iecentral.edu.co",
        phone: "3157654321",
      }),
      secretary: person({
        identification: "63456789",
        firstName: "Gloria",
        middleName: "Inés",
        lastName: "Mantilla",
        secondLastName: "Ardila",
        birthDate: "1981-11-09T00:00:00.000Z",
        gender: FEMENINO,
        email: "secretaria@iecentral.edu.co",
        phone: "3186543210",
      }),
    }),
    seedEstablishment({
      name: "IE San José",
      dane: "168001000412",
      nit: "900654321-1",
      neighborhood: "San Francisco",
      commune: "4",
      address: "Carrera 22 # 10-45",
      email: "contacto@iesanjose.edu.co",
      website: "https://www.iesanjose.edu.co",
      phone: "6076345678",
      approvalResolution: "Resolución 0789 de 2008",
      licenseDate: "2008-06-20T00:00:00.000Z",
      principal: person({
        identification: "91345678",
        firstName: "Jorge",
        lastName: "Rincón",
        secondLastName: "Díaz",
        birthDate: "1968-08-22T00:00:00.000Z",
        gender: MASCULINO,
        email: "rector@iesanjose.edu.co",
        phone: "3163456789",
      }),
      secretary: person({
        identification: "63567890",
        firstName: "Martha",
        middleName: "Lucía",
        lastName: "Gómez",
        secondLastName: "Rueda",
        birthDate: "1979-05-03T00:00:00.000Z",
        gender: FEMENINO,
        email: "secretaria@iesanjose.edu.co",
        phone: "3174567890",
      }),
    }),
    // Relleno No oficial fuera de Bucaramanga: con Municipio Bucaramanga y Sector No oficial
    // el listado queda vacío, como en E.1.LIS.1b.
    seedEstablishment({
      name: "Colegio Santa Inés",
      dane: "311001004578",
      nit: "860345678-2",
      neighborhood: "Chapinero",
      commune: "2",
      address: "Carrera 7 # 60-25",
      email: "contacto@colegiosantaines.edu.co",
      website: "https://www.colegiosantaines.edu.co",
      phone: "6013456789",
      approvalResolution: "Resolución 1120 de 1998",
      licenseDate: "1998-02-10T00:00:00.000Z",
      nonOfficial: true,
      municipalityCode: "11001",
      principal: person({
        identification: "41567890",
        firstName: "Claudia",
        middleName: "Patricia",
        lastName: "Moreno",
        secondLastName: "Vega",
        birthDate: "1970-10-02T00:00:00.000Z",
        gender: FEMENINO,
        email: "rectoria@colegiosantaines.edu.co",
        phone: "3109876543",
      }),
      secretary: person({
        identification: "52678901",
        firstName: "Adriana",
        lastName: "Torres",
        secondLastName: "Silva",
        birthDate: "1984-04-17T00:00:00.000Z",
        gender: FEMENINO,
        email: "secretaria@colegiosantaines.edu.co",
        phone: "3118765432",
      }),
    }),
  ]
}

export function createEstablishmentRow(details: EstablishmentDetails): Establishment {
  const legal = LEGAL_TYPES.find((item) => item.id === details.basicInfo.ownershipType?.id)
  const rector = details.principal
  return {
    // `details.id` siempre está poblado acá: lo asigna `upsertEstablishmentDetails`
    // antes de llamar a esta función, y los registros semilla ya lo traen.
    id: details.id ?? nextEstablishmentId++,
    dane: details.basicInfo.dane,
    name: details.basicInfo.name,
    nit: details.basicInfo.nit,
    municipality: details.address.municipality?.name ?? "",
    department: details.address.municipality?.department.name ?? "",
    sector: legal?.sector ?? "",
    rector: rector ? [rector.firstName, rector.middleName, rector.lastName, rector.secondLastName].filter(Boolean).join(" ") : "",
  }
}

const establishmentRecords = seedEstablishments().map((details) => {
  return {
    details,
    row: createEstablishmentRow(details),
  }
})

export const establishmentsDb: EstablishmentDetails[] = establishmentRecords.map(
  (record) => record.details
)

export const establishmentsRowsDb: Establishment[] = establishmentRecords.map(
  (record) => record.row
)

/**
 * `details.id` ausente = alta: el backend real lo asignaría al crear, acá lo
 * hace el contador. Con `id` presente es una actualización.
 */
export function upsertEstablishmentDetails(rawDetails: EstablishmentDetails) {
  const details: EstablishmentDetails = { ...rawDetails, id: rawDetails.id ?? nextEstablishmentId++ }
  const existingIndex = establishmentsDb.findIndex((item) => item.id === details.id)

  if (existingIndex >= 0) {
    establishmentsDb[existingIndex] = details
  } else {
    establishmentsDb.unshift(details)
  }

  const row = createEstablishmentRow(details)
  const rowIndex = establishmentsRowsDb.findIndex((item) => item.id === details.id)

  if (rowIndex >= 0) {
    establishmentsRowsDb[rowIndex] = row
  } else {
    establishmentsRowsDb.unshift(row)
  }

  return { details, row }
}

export function deleteEstablishmentDetails(id: number){
  const existingIndex = establishmentsDb.findIndex((item) => item.id === id)
  const rowIndex = establishmentsRowsDb.findIndex((item) => item.id === id)

  if (existingIndex >= 0) {
    establishmentsDb.splice(existingIndex, 1)
  }

  if (rowIndex >= 0) {
    establishmentsRowsDb.splice(rowIndex, 1)
  }
}