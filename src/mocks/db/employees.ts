import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog"
import type {
  Employee,
  EmployeeListItem,
} from "@/features/establishment/employees/api/types/employee"
import type { Person } from "@/features/establishment/employees/api/types/person"
import type { Permission } from "@/features/establishment/institution/api/types/permission"
import { campusesDb } from "@/mocks/db/campuses"
import { DOCUMENT_TYPES } from "@/mocks/db/catalogs/document-types"
import { EDUCATION_LEVELS, HIGHEST_EDUCATION_LEVELS } from "@/mocks/db/catalogs/education-levels"
import { EMPLOYEE_CLASSES } from "@/mocks/db/catalogs/employee-classes"
import { EMPLOYEE_ROLES } from "@/mocks/db/catalogs/employee-roles"
import { EMPLOYMENT_TYPES } from "@/mocks/db/catalogs/employment-types"
import { FUNDING_SOURCES } from "@/mocks/db/catalogs/funding-sources"
import { FUNCTIONAL_POSITIONS } from "@/mocks/db/catalogs/functional-positions"
import { GENDERS } from "@/mocks/db/catalogs/genders"
import { WORK_SCHEDULES } from "@/mocks/db/catalogs/work-schedules"

// Autoincremental simulado: la base real asigna el id al crear.
let nextPersonId = 1
let nextEmployeeId = 1

const byId = (items: CatalogItem[], id: number): CatalogItem => items.find((item) => item.id === id) ?? items[0]
const CC = DOCUMENT_TYPES[1]
const ROL = {
  administrador: byId(EMPLOYEE_ROLES, 1),
  gestor: byId(EMPLOYEE_ROLES, 2),
  responsable: byId(EMPLOYEE_ROLES, 3),
  supervisor: byId(EMPLOYEE_ROLES, 4),
}
const JORNADA = { manana: byId(WORK_SCHEDULES, 1), tarde: byId(WORK_SCHEDULES, 2), unica: byId(WORK_SCHEDULES, 5) }
const sede = (id: number) => campusesDb.find((campus) => campus.id === id) ?? campusesDb[0]

/** Grado escalafón 2A del Decreto 1278 (pk de la lista ESCALAFON del mock de `/select`). */
const GRADO_2A: CatalogItem = { id: 9514, code: "2A", name: "2A" }

/**
 * Vigente hasta de los roles sembrados, por "idFuncionario:orden" (E.3.ROL.2, E.3.ROL.5).
 * La lee `funcionarios-roles.ts`; los demás roles no vencen.
 */
export const VIGENCIAS_SEMILLA = new Map<string, string>([
  ["1:1", "2027-06-30"],
  ["1:4", "2026-11-15"],
  ["7:1", "2027-07-02"],
])

type RolSemilla = [CatalogItem, number, CatalogItem, Permission["status"]?, Permission["principalDe"]?]

function employee(data: {
  person: Omit<Person, "id" | "documentType">
  employeeClass: number
  highestEducationLevel: number
  educationLevel: number
  address: string
  roles: RolSemilla[]
  grade?: CatalogItem | null
}): Employee & { id: number } {
  return {
    id: nextEmployeeId++,
    person: { id: nextPersonId++, documentType: CC, ...data.person },
    employeeClass: byId(EMPLOYEE_CLASSES, data.employeeClass),
    educationLevel: byId(EDUCATION_LEVELS, data.educationLevel),
    grade: data.grade ?? null,
    highestEducationLevel: byId(HIGHEST_EDUCATION_LEVELS, data.highestEducationLevel),
    fundingSource: byId(FUNDING_SOURCES, 1),
    functionalPosition: byId(FUNCTIONAL_POSITIONS, data.employeeClass === 2 ? 1 : 3),
    employmentType: byId(EMPLOYMENT_TYPES, 1),
    address: data.address,
    permissions: data.roles.map(([role, campusId, workSchedule, status = "ACTIVE", principalDe = null], index) => ({
      order: index + 1,
      role,
      campus: sede(campusId),
      workSchedule,
      status,
      principalDe,
    })),
    status: "ACTIVE",
  }
}

/**
 * Funcionarios del prototipo (E.3.DOC.2, E.3.ROL.*, E.2.ESP.3): Juan Carlos Ramírez Soto con
 * sus seis roles, el rector y la secretaria de IE Central, los de Sede 2 · Tarde y Laura
 * Marcela Quintero Rincón recién creada, sin roles. La última (sin autorización de datos,
 * Regla 116) es de relleno.
 */
function seedEmployees(): (Employee & { id: number })[] {
  return [
    employee({
      person: { identification: "80123456", firstName: "Juan", middleName: "Carlos", lastName: "Ramírez", secondLastName: "Soto", birthDate: "1985-04-12T00:00:00.000Z", gender: byId(GENDERS, 1), email: "juan.ramirez@iecentral.edu.co", phone: "3204567812" },
      employeeClass: 1,
      highestEducationLevel: 14,
      educationLevel: 3,
      grade: GRADO_2A,
      address: "Carrera 27 # 45-18",
      roles: [
        [ROL.supervisor, 1, JORNADA.tarde],
        [ROL.responsable, 1, JORNADA.manana],
        [ROL.responsable, 1, JORNADA.tarde],
        [ROL.responsable, 2, JORNADA.tarde, "SUSPENDED"],
        [ROL.gestor, 1, JORNADA.unica, "ACTIVE", "SECRETARIA"],
        [ROL.gestor, 1, JORNADA.manana, "ACTIVE", "SECRETARIA"],
      ],
    }),
    employee({
      person: { identification: "91234567", firstName: "Hernando", lastName: "Suárez", secondLastName: "Pinto", birthDate: "1972-03-14T00:00:00.000Z", gender: byId(GENDERS, 1), email: "rector@iecentral.edu.co", phone: "3157654321" },
      employeeClass: 2,
      highestEducationLevel: 17,
      educationLevel: 5,
      address: "Calle 36 # 27-50",
      roles: [
        [ROL.administrador, 1, JORNADA.manana, "ACTIVE", "RECTOR"],
        [ROL.administrador, 1, JORNADA.tarde, "ACTIVE", "RECTOR"],
        [ROL.administrador, 1, JORNADA.unica, "ACTIVE", "RECTOR"],
      ],
    }),
    employee({
      person: { identification: "63456789", firstName: "Gloria", middleName: "Inés", lastName: "Mantilla", secondLastName: "Ardila", birthDate: "1981-11-09T00:00:00.000Z", gender: byId(GENDERS, 2), email: "secretaria@iecentral.edu.co", phone: "3186543210" },
      employeeClass: 3,
      highestEducationLevel: 15,
      educationLevel: 5,
      address: "Calle 45 # 22-31",
      roles: [[ROL.gestor, 1, JORNADA.manana, "ACTIVE", "SECRETARIA"]],
    }),
    employee({
      person: { identification: "52345678", firstName: "María", lastName: "López", secondLastName: "Díaz", birthDate: "1983-07-21T00:00:00.000Z", gender: byId(GENDERS, 2), email: "maria.lopez@iecentral.edu.co", phone: "3112345678" },
      employeeClass: 1,
      highestEducationLevel: 14,
      educationLevel: 2,
      grade: GRADO_2A,
      address: "Calle 10 # 4-35",
      roles: [[ROL.responsable, 2, JORNADA.tarde]],
    }),
    employee({
      person: { identification: "79345612", firstName: "Luis", lastName: "Castro", secondLastName: "Mejía", birthDate: "1979-02-03T00:00:00.000Z", gender: byId(GENDERS, 1), email: "luis.castro@iecentral.edu.co", phone: "3123456789" },
      employeeClass: 1,
      highestEducationLevel: 16,
      educationLevel: 3,
      grade: GRADO_2A,
      address: "Carrera 15 # 12-08",
      roles: [[ROL.responsable, 2, JORNADA.tarde]],
    }),
    employee({
      person: { identification: "37845123", firstName: "Sandra", lastName: "Rojas", secondLastName: "Gil", birthDate: "1976-09-18T00:00:00.000Z", gender: byId(GENDERS, 2), email: "sandra.rojas@iecentral.edu.co", phone: "3134567890" },
      employeeClass: 2,
      highestEducationLevel: 16,
      educationLevel: 5,
      address: "Calle 21 # 9-44",
      roles: [[ROL.supervisor, 2, JORNADA.tarde]],
    }),
    employee({
      person: { identification: "1098234567", firstName: "Carlos", middleName: "Andrés", lastName: "Peña", secondLastName: "Ortiz", birthDate: "1990-12-05T00:00:00.000Z", gender: byId(GENDERS, 1), email: "carlos.pena@iecentral.edu.co", phone: "3145678901" },
      employeeClass: 1,
      highestEducationLevel: 14,
      educationLevel: 4,
      grade: GRADO_2A,
      address: "Carrera 33 # 48-12",
      roles: [[ROL.responsable, 2, JORNADA.tarde]],
    }),
    employee({
      person: { identification: "1098456789", firstName: "Laura", middleName: "Marcela", lastName: "Quintero", secondLastName: "Rincón", birthDate: "1993-06-27T00:00:00.000Z", gender: byId(GENDERS, 2), email: "laura.quintero@iecentral.edu.co", phone: "3156789012" },
      employeeClass: 1,
      highestEducationLevel: 14,
      educationLevel: 2,
      address: "Calle 52 # 31-07",
      roles: [],
    }),
    employee({
      person: { identification: "1098567890", firstName: "Diana", middleName: "Patricia", lastName: "Vargas", secondLastName: "León", birthDate: "1988-01-15T00:00:00.000Z", gender: byId(GENDERS, 2), email: "diana.vargas@iecentral.edu.co", phone: "3167890123" },
      employeeClass: 1,
      highestEducationLevel: 14,
      educationLevel: 1,
      address: "Carrera 9 # 30N-22",
      roles: [[ROL.responsable, 4, JORNADA.manana]],
    }),
  ]
}

export function createEmployeeRow(employee: Employee & { id: number }): EmployeeListItem {
  const campusNames = [...new Set(employee.permissions.map((permission) => permission.campus.name))]

  /**
   * Roles del funcionario, agregados desde sus permisos y deduplicados por
   * `code` preservando el orden. Si no hay permisos todavía (caso del primer
   * Guardar del flujo de creación), la lista queda vacía y la celda muestra
   * "—", igual que la columna de estado.
   */
  const rolesByCode = new Map<string, CatalogItem>()
  for (const permission of employee.permissions) {
    if (!rolesByCode.has(permission.role.code)) {
      rolesByCode.set(permission.role.code, permission.role)
    }
  }
  const roles: CatalogItem[] = Array.from(rolesByCode.values())

  // Mismo criterio para las jornadas: un funcionario puede tener permisos en
  // varias y la columna las muestra todas, no solo la del primer permiso.
  const workSchedulesByCode = new Map<string, CatalogItem>()
  for (const permission of employee.permissions) {
    if (!workSchedulesByCode.has(permission.workSchedule.code)) {
      workSchedulesByCode.set(permission.workSchedule.code, permission.workSchedule)
    }
  }
  const workSchedules: CatalogItem[] = Array.from(workSchedulesByCode.values())

  /**
   * Estados del funcionario, agregados desde sus permisos y deduplicados
   * preservando el orden de aparición. Si todavía no hay permisos
   * (primer Guardar sin catálogos), la lista queda vacía y la celda
   * muestra "—" como placeholder.
   */
  const statuses = Array.from(
    new Set(employee.permissions.map((permission) => permission.status))
  )

  const name = [
    employee.person.firstName,
    employee.person.middleName,
    employee.person.lastName,
    employee.person.secondLastName,
  ]
    .filter(Boolean)
    .join(" ")

  return {
    id: employee.id,
    documentNumber: employee.person.identification,
    name,
    roles,
    campuses: campusNames,
    workSchedules,
    statuses,
    email: employee.person.email,
  }
}

const employeeRecords = seedEmployees().map((employee) => {
  return {
    employee,
    row: createEmployeeRow(employee),
  }
})

export const employeesDb: Employee[] = employeeRecords.map((record) => record.employee)

export const employeesRowsDb: EmployeeListItem[] = employeeRecords.map((record) => record.row)

/**
 * `rawEmployee.id` ausente = alta: el backend real lo asignaría al crear,
 * acá lo hace el contador. Con `id` presente es una actualización.
 */
export function upsertEmployeeDetails(rawEmployee: Employee) {
  const employee: Employee & { id: number } = {
    ...rawEmployee,
    id: rawEmployee.id ?? nextEmployeeId++,
  }
  const employeeIndex = employeesDb.findIndex((item) => item.id === employee.id)

  if (employeeIndex >= 0) {
    employeesDb[employeeIndex] = employee
  } else {
    employeesDb.unshift(employee)
  }

  const row = createEmployeeRow(employee)
  const rowIndex = employeesRowsDb.findIndex((item) => item.id === employee.id)

  if (rowIndex >= 0) {
    employeesRowsDb[rowIndex] = row
  } else {
    employeesRowsDb.unshift(row)
  }

  return employee
}

export function deleteEmployeeDetails(id: number) {
  const employeeIndex = employeesDb.findIndex((item) => item.id === id)
  const rowIndex = employeesRowsDb.findIndex((item) => item.id === id)

  if (employeeIndex >= 0) {
    employeesDb.splice(employeeIndex, 1)
  }

  if (rowIndex >= 0) {
    employeesRowsDb.splice(rowIndex, 1)
  }
}

export function deleteManyEmployeeDetails(ids: number[]) {
  const idSet = new Set(ids)

  for (let index = employeesDb.length - 1; index >= 0; index -= 1) {
    if (idSet.has(employeesDb[index].id ?? -1)) {
      employeesDb.splice(index, 1)
    }
  }

  for (let index = employeesRowsDb.length - 1; index >= 0; index -= 1) {
    if (idSet.has(employeesRowsDb[index].id)) {
      employeesRowsDb.splice(index, 1)
    }
  }
}