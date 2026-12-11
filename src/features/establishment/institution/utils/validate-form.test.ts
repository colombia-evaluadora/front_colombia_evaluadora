import { describe, expect, it } from "vitest"

import type { EstablishmentDetails } from "@/features/establishment/institution/api/types/establishment"
import type { Person } from "@/features/establishment/employees/api/types/person"
import { OFERENTE_NO_OFICIAL, validateEstablishmentForm } from "@/features/establishment/institution/utils/validate-form"

function createPerson(overrides: Partial<Person> = {}): Person {
  return {
    id: 1,
    documentType: { id: 1, code: "CC", name: "Cédula de ciudadanía" },
    identification: "1000000000",
    firstName: "Juan",
    lastName: "Pérez",
    middleName: "",
    secondLastName: "",
    birthDate: "1990-01-01",
    gender: { id: 1, code: "M", name: "Masculino" },
    email: "person@example.com",
    phone: "3000000000",
    ...overrides,
  }
}

/**
 * Persona vacía: representa el caso "no se asignó rector/secretaria".
 * Como los 4 mínimos están vacíos, NO debe disparar errores de validación.
 * Sin `id`: todavía no se persistió.
 */
function createEmptyPerson(): Person {
  return {
    documentType: null,
    identification: "",
    firstName: "",
    lastName: "",
    birthDate: "",
    gender: null,
    email: "",
    phone: "",
  }
}

function createValues(overrides: Partial<EstablishmentDetails> = {}): EstablishmentDetails {
  const defaults: EstablishmentDetails = {
    id: 1,
    basicInfo: {
      name: "I.E. Prueba",
      // DANE de 12 dígitos y NIT con dígito de verificación (reglas actuales).
      dane: "123456789012",
      nit: "900123456-7",
      ownershipType: { id: 1, code: "OFFICIAL", name: "Oficial" },
      serviceModality: { id: 90, code: "PRESTACION_DIRECTA", name: "Prestación directa" },
      contractedQuotaProvider: false,
    },
    address: {
      municipality: {
        id: 11001,
        code: "11001",
        name: "Bogotá",
        department: { id: 11, code: "11", name: "Bogotá" },
      },
      zone: { id: 1, code: "URBANA", name: "Urbana" },
      district: null,
      commune: null,
      locality: null,
      address: "",
    },
    contact: {
      email: "",
      website: "",
      phone: "",
      fax: "",
    },
    additionalInfo: {
      approvalResolution: "",
      teachingLanguage: null,
      calendar: { id: 1, code: "A", name: "Calendario A" },
      costRegime: null,
      populationGender: null,
      tuitionRange: null,
      disabilityType: null,
      operatingLicense: false,
      licenseStatus: "",
      licenseDate: null,
      ethnicAttention: false,
      giftedAttention: false,
      subsidy: false,
    },
    principal: createEmptyPerson(),
    secretary: createEmptyPerson(),
  }

  return {
    ...defaults,
    ...overrides,
    basicInfo: { ...defaults.basicInfo, ...overrides.basicInfo },
    address: { ...defaults.address, ...overrides.address },
    contact: { ...defaults.contact, ...overrides.contact },
    additionalInfo: { ...defaults.additionalInfo, ...overrides.additionalInfo },
  }
}

describe("validateEstablishmentForm", () => {
  it("rechaza un establecimiento sin rector: es obligatorio (a diferencia de la secretaria)", () => {
    const values = createValues()

    const { errors, invalidFields } = validateEstablishmentForm(values)

    expect(errors).toContain("Rector: tipo de documento")
    expect(invalidFields).toContain("principal.documentType")
  })

  it("acepta un establecimiento con rector completo y secretaria sin asignar", () => {
    const values = createValues({
      principal: createPerson(),
    })

    const { errors } = validateEstablishmentForm(values)

    expect(errors).toEqual([])
  })

  it("rechaza cuando falta el nombre del establecimiento", () => {
    const values = createValues({
      basicInfo: {
        name: "",
        // DANE de 12 dígitos y NIT con dígito de verificación (reglas actuales).
        dane: "123456789012",
        nit: "900123456-7",
        ownershipType: { id: 1, code: "OFFICIAL", name: "Oficial" },
        serviceModality: { id: 90, code: "PRESTACION_DIRECTA", name: "Prestación directa" },
        contractedQuotaProvider: false,
      },
    })

    const { errors } = validateEstablishmentForm(values)

    expect(errors).toContain("Nombre del establecimiento")
  })

  it("rechaza cuando rector/secretaria tienen información parcial (faltan mínimos)", () => {
    const values = createValues({
      principal: createPerson({
        identification: "", // falta el número de documento
      }),
      secretary: createPerson({
        id: 2,
        firstName: "María",
        lastName: "Gómez",
      }),
    })

    const { errors, invalidFields } = validateEstablishmentForm(values)

    expect(errors).toContain("Rector: número de documento")
    expect(invalidFields).toContain("principal.identification")
  })

  it("acepta rector y secretaria con sólo los 4 mínimos completos", () => {
    const values = createValues({
      principal: createPerson({
        birthDate: "",
        email: "",
        phone: "",
        gender: null,
        middleName: "",
        secondLastName: "",
      }),
      secretary: createPerson({
        id: 2,
        firstName: "María",
        lastName: "Gómez",
        birthDate: "",
        email: "",
        phone: "",
        gender: null,
        middleName: "",
        secondLastName: "",
      }),
    })

    const { errors, invalidFields } = validateEstablishmentForm(values)

    expect(errors).toEqual([])
    expect(invalidFields).toEqual([])
  })

  it("exige correo (no contraseña) al dar de alta un rector nuevo: la activación llega por correo", () => {
    const values = createValues({
      principal: createPerson({ id: undefined, email: "" }),
      secretary: createEmptyPerson(),
    })

    const { errors, invalidFields } = validateEstablishmentForm(values)

    expect(errors).toContain("Rector: correo electrónico")
    expect(invalidFields).not.toContain("principal.password")
    expect(invalidFields).not.toContain("principal.confirmPassword")
  })

  it("rector existente (Regla 11): con el correo enmascarado y solo con cuenta no exige ni valida su ficha", () => {
    const values = createValues({
      principal: createPerson({
        id: undefined,
        protegida: true,
        accountExists: true,
        accountEmail: "rector@example.com",
        email: "re****@ex***.com",
        phone: "315***4321",
        gender: null,
      }),
    })

    const { errors } = validateEstablishmentForm(values)

    expect(errors).toEqual([])
  })

  it("rector existente sin documento sigue exigiendo el documento", () => {
    const values = createValues({
      principal: createPerson({ protegida: true, identification: "" }),
    })

    const { invalidFields } = validateEstablishmentForm(values)

    expect(invalidFields).toContain("principal.identification")
  })

  it("permite campos opcionales del establecimiento vacíos (contacto, complementaria)", () => {
    const values = createValues()

    const { errors } = validateEstablishmentForm(values)

    expect(errors).not.toContain("Correo electrónico")
    expect(errors).not.toContain("Teléfono")
    expect(errors).not.toContain("Resolución de aprobación")
  })

  it("rechaza los valores del caso de prueba en domicilio y complementaria, con su mensaje", () => {
    const place = (name: string) => ({ id: 0, code: name, name })
    const values = createValues({
      principal: createPerson(),
      basicInfo: { name: "Wahucio'''---- ----.ccccc" } as EstablishmentDetails["basicInfo"],
      address: {
        district: place("cccccccccccc----"),
        address: "6767676ghhggh",
        commune: place("..."),
        locality: place("-+-"),
      } as EstablishmentDetails["address"],
      additionalInfo: {
        approvalResolution: "çç()",
        licenseStatus: "abc",
        licenseDate: "2999-01-01",
      } as EstablishmentDetails["additionalInfo"],
    })

    const { invalidFields, fieldErrors } = validateEstablishmentForm(values)

    expect(invalidFields).toEqual(
      expect.arrayContaining([
        "basicInfo.name",
        "address.district",
        "address.address",
        "address.commune",
        "address.locality",
        "additionalInfo.approvalResolution",
        "additionalInfo.licenseStatus",
        "additionalInfo.licenseDate",
      ]),
    )
    expect(fieldErrors["additionalInfo.licenseDate"]).toBe("La fecha de la licencia no puede ser posterior a hoy.")
  })

  it("acepta valores válidos de domicilio y complementaria", () => {
    const place = (name: string) => ({ id: 0, code: name, name })
    const values = createValues({
      principal: createPerson(),
      address: {
        district: place("El Prado"),
        address: "CR 5 # 26D-7A",
        commune: place("Comuna 5"),
        locality: place("Suba"),
      } as EstablishmentDetails["address"],
      additionalInfo: { approvalResolution: "Resolución 1234 de 2010", licenseStatus: "0045/2019", licenseDate: "2019-05-02" } as EstablishmentDetails["additionalInfo"],
    })

    expect(validateEstablishmentForm(values).errors).toEqual([])
  })

  it("con el panel de directivos en solo lectura no valida rector ni secretaria", () => {
    // Rector vacío y secretaria con un nombre que hoy no pasa: nada de eso se guarda.
    const values = createValues({
      principal: createEmptyPerson(),
      secretary: { ...createPerson(), firstName: "JUAN2" },
    })

    expect(validateEstablishmentForm(values).invalidFields).toContain("principal.documentType")
    expect(validateEstablishmentForm(values, {}, { validarDirectivos: false }).errors).toEqual([])
  })

  it("un oferente de cupo contratado no pasa a Oficial: pide quitar primero la marca (E.1.EST.1b)", () => {
    const base = createValues()
    const oferente = { ...base, basicInfo: { ...base.basicInfo, contractedQuotaProvider: true } }

    expect(validateEstablishmentForm(oferente, {}, { validarDirectivos: false, sectorNoOficial: false }).fieldErrors["basicInfo.ownershipType"]).toBe(
      OFERENTE_NO_OFICIAL,
    )
    expect(validateEstablishmentForm(oferente, {}, { validarDirectivos: false, sectorNoOficial: true }).errors).toEqual([])
    expect(validateEstablishmentForm(base, {}, { validarDirectivos: false, sectorNoOficial: false }).errors).toEqual([])
  })
})

// Rangos del informe de diseño del módulo Establecimiento, sección 2.1.
describe("validateEstablishmentForm — rangos del informe de diseño", () => {
  const conRector = (overrides: Partial<EstablishmentDetails>) =>
    validateEstablishmentForm(createValues({ principal: createPerson(), ...overrides })).fieldErrors

  it("NIT: 9 o 10 dígitos, guion y DV", () => {
    const nit = (valor: string) => conRector({ basicInfo: { ...createValues().basicInfo, nit: valor } })["basicInfo.nit"]
    expect(nit("900123456-7")).toBeUndefined()
    expect(nit("9001234567-1")).toBeUndefined()
    expect(nit("90012345-7")).toBeDefined()
    expect(nit("900123456")).toBeDefined()
  })

  it("página web: debe empezar con http:// o https://", () => {
    const web = (website: string) => conRector({ contact: { ...createValues().contact, website } })["contact.website"]
    expect(web("https://www.iecentral.edu.co")).toBeUndefined()
    expect(web("http://iecentral.edu.co")).toBeUndefined()
    expect(web("www.iecentral.edu.co")).toBeDefined()
  })

  it("teléfono y fax: 7 a 15 dígitos con + opcional", () => {
    const errores = conRector({ contact: { ...createValues().contact, phone: "+573001234567", fax: "123" } })
    expect(errores["contact.phone"]).toBeUndefined()
    expect(errores["contact.fax"]).toBeDefined()
  })

  it("barrio, comuna y localidad respetan su mínimo", () => {
    const errores = conRector({
      address: {
        ...createValues().address,
        district: { id: 0, code: "Sur", name: "Sur" },
        commune: { id: 0, code: "5", name: "5" },
        locality: { id: 0, code: "Uba", name: "Uba" },
      },
    })
    expect(errores["address.district"]).toMatch(/al menos 5/)
    expect(errores["address.commune"]).toBeUndefined()
    expect(errores["address.locality"]).toMatch(/al menos 4/)
  })

  it("secretaria con solo el correo exige sus obligatorios (Regla 77)", () => {
    const errores = conRector({ secretary: { ...createEmptyPerson(), email: "secretaria@iecentral.edu.co" } })
    expect(errores).toHaveProperty("secretary.identification")
    expect(errores).toHaveProperty("secretary.firstName")
  })

  it("secretaria sin datos escritos no exige nada, aunque traiga el tipo de documento precargado", () => {
    const errores = conRector({ secretary: { ...createEmptyPerson(), documentType: { id: 1, code: "CC", name: "Cédula" } } })
    expect(Object.keys(errores).filter((k) => k.startsWith("secretary."))).toEqual([])
  })

  it("modalidad, zona y calendario son obligatorios", () => {
    const errores = conRector({
      basicInfo: { ...createValues().basicInfo, serviceModality: null },
      address: { ...createValues().address, zone: null },
      additionalInfo: { ...createValues().additionalInfo, calendar: null },
    })
    expect(errores).toHaveProperty("basicInfo.serviceModality")
    expect(errores).toHaveProperty("address.zone")
    expect(errores).toHaveProperty("additionalInfo.calendar")
  })
})
