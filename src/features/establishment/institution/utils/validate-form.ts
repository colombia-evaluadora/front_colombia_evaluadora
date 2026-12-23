import { z } from "zod"

import {
  CORREO,
  CORREO_MAX,
  MENSAJES,
  TELEFONO,
  validarFormatoPersona,
} from "@/features/establishment/shared/person-field-rules"
import {
  validarDireccion,
  validarIdentificacionAdministrativa,
  validarLugar,
  validarNombreEstablecimiento,
} from "@/features/establishment/shared/text-field-rules"
import { format } from "date-fns"
import { optionalImageFile } from "@/lib/image-file"
import type { EstablishmentDetails } from "@/features/establishment/institution/api/types/establishment"
import type { Person } from "@/features/establishment/employees/api/types/person"

export interface EstablishmentFormValidationResult {
  /** Etiquetas de los campos que fallaron, en el orden en que se validan. */
  errors: string[]
  /** Rutas de los campos que fallaron (`basicInfo.name`, `principal.email`, …). */
  invalidFields: string[]
  /**
   * Mensaje a mostrar debajo de cada campo, indexado por su ruta. Es lo que
   * consumen los formularios; `errors` e `invalidFields` se derivan de acá.
   */
  fieldErrors: Record<string, string>
}

/** Texto obligatorio: se ignora el relleno de espacios. */
function requiredText(message: string) {
  return z
    .string()
    .transform((value) => value?.trim() ?? "")
    .refine((value) => value !== "", { message })
}

function requiredPattern(requiredMessage: string, regex: RegExp, formatMessage: string) {
  return z
    .string()
    .transform((value) => value?.trim() ?? "")
    .superRefine((value, ctx) => {
      if (value === "") {
        ctx.addIssue({ code: "custom", message: requiredMessage })
        return
      }
      if (!regex.test(value)) {
        ctx.addIssue({ code: "custom", message: formatMessage })
      }
    })
}

/** Campo de texto opcional, válido en blanco o si cumple `regex`. */
function optionalPattern(regex: RegExp, message: string) {
  return z.string().refine((value) => isBlank(value) || regex.test(value.trim()), { message })
}

/** Campo opcional con largo (informe 2.1): primero el largo, luego el formato; en blanco no se mide. */
function optionalConLargo(campo: string, min: number, max: number, check: (value: string) => boolean, message: string) {
  const medir = largo(campo, min, max)
  return z.string().superRefine((value, ctx) => {
    const issue = medir(value) ?? (isBlank(value) || check(value.trim()) ? null : message)
    if (issue) ctx.addIssue({ code: "custom", message: issue })
  })
}

/** Texto libre validado por una regla de `text-field-rules` (mensaje o `null`). */
function textRule(check: (value: string) => string | null) {
  return z.string().nullish().superRefine((value, ctx) => {
    const message = check(value ?? "")
    if (message) ctx.addIssue({ code: "custom", message })
  })
}

/**
 * Largo de un texto opcional (informe de diseño, 2.1): en blanco no se mide;
 * con algo escrito, entre `min` y `max` caracteres.
 */
function largo(campo: string, min: number, max: number) {
  return (value: string): string | null => {
    const texto = value.trim()
    if (texto === "") return null
    if (texto.length < min) return `${campo} debe tener al menos ${min} caracteres.`
    if (texto.length > max) return `${campo} debe tener como máximo ${max} caracteres.`
    return null
  }
}

/** Primero el largo y después la regla de composición del campo. */
const conLargo = (medir: (value: string) => string | null, regla: (value: string) => string | null) =>
  (value: string) => medir(value) ?? regla(value)

/** Lugar con forma de `CatalogItem` (barrio, comuna, localidad): se valida su `name`. */
function placeRule(field: string, min: number, max: number) {
  return z
    .object({ name: z.string().nullish() })
    .nullish()
    .superRefine((item, ctx) => {
      const nombre = item?.name ?? ""
      const message = largo(field, min, max)(nombre) ?? validarLugar(nombre, field)
      if (message) ctx.addIssue({ code: "custom", message })
    })
}

/**
 * Ítem de catálogo obligatorio. El `select` guarda el objeto completo, así
 * que lo que se exige es que tenga `id` — no `name`: en real, lo que carga
 * el detalle (`use-establishment.ts`) trae el `id` resuelto pero el `name`
 * queda vacío a propósito (la query no hace join contra el catálogo; el
 * `<Select>` resuelve la etiqueta visible contra el catálogo ya cargado,
 * por `id`, no leyendo `.name` del objeto). Validar por `.name` marcaba
 * como "vacío" un campo que en pantalla se veía bien seleccionado. El issue
 * queda en la ruta del ítem (`basicInfo.ownershipType`) y no en
 * `…ownershipType.name`, que es la ruta que el formulario usa para marcar
 * el campo.
 */
function requiredCatalogItem(message: string) {
  return z
    .object({ id: z.number().nullish() })
    .nullish()
    .refine((item) => item?.id != null, { message })
}

const establishmentSchema = z.object({
  basicInfo: z.object({
    name: requiredText("Ingresa el nombre del establecimiento.").superRefine((value, ctx) => {
      const message = largo("El nombre del establecimiento", 3, 150)(value) ?? validarNombreEstablecimiento(value)
      if (message) ctx.addIssue({ code: "custom", message })
    }),
    dane: requiredPattern(
      "Ingresa el código DANE.",
      /^\d{12}$/,
      "El código DANE debe tener 12 dígitos."
    ),
    // 9 o 10 dígitos, guion y dígito de verificación (Regla 10).
    nit: requiredPattern(
      "Ingresa el NIT.",
      /^\d{9,10}-\d$/,
      "El NIT debe tener el número y el dígito de verificación separados por guion (p. ej. 900123456-7).",
    ),
    ownershipType: requiredCatalogItem("Selecciona la naturaleza jurídica."),
    serviceModality: requiredCatalogItem("Selecciona la modalidad de prestación del servicio."),
  }),
  address: z.object({
    municipality: requiredCatalogItem("Selecciona el municipio."),
    zone: requiredCatalogItem("Selecciona la zona."),
    district: placeRule("El barrio", 5, 100),
    address: textRule(conLargo(largo("La dirección", 8, 150), validarDireccion)),
    commune: placeRule("La comuna", 1, 50),
    locality: placeRule("La localidad", 4, 50),
  }),
  additionalInfo: z.object({
    calendar: requiredCatalogItem("Selecciona el calendario."),
    approvalResolution: textRule(conLargo(largo("La resolución de aprobación", 5, 100), (value) =>
      validarIdentificacionAdministrativa(value, "La resolución de aprobación"),
    )),
    licenseStatus: textRule(conLargo(largo("La licencia de funcionamiento", 5, 100), (value) =>
      validarIdentificacionAdministrativa(value, "La licencia de funcionamiento"),
    )),
    // Fecha de expedición de la licencia: desde 1900 y no posterior a hoy.
    licenseDate: z
      .string()
      .nullish()
      .refine((value) => isBlank(value) || (value ?? "").slice(0, 10) <= format(new Date(), "yyyy-MM-dd"), {
        message: "La fecha de la licencia no puede ser posterior a hoy.",
      })
      .refine((value) => isBlank(value) || (value ?? "").slice(0, 10) >= "1900-01-01", {
        message: "La fecha de la licencia no puede ser anterior al 01/01/1900.",
      }),
  }),
  contact: z.object({
    email: optionalConLargo("El correo electrónico", 8, CORREO_MAX, (value) => CORREO.test(value), MENSAJES.correo),
    // Debe empezar con http:// o https:// (informe de diseño, 2.1): 12 a 255 caracteres.
    website: optionalConLargo(
      "La página web",
      12,
      255,
      (value) => /^https?:\/\//i.test(value) && value.includes(".") && z.string().url().safeParse(value).success,
      "La página web debe empezar con http:// o https:// (ej. https://www.iecentral.edu.co)."
    ),
    phone: optionalPattern(TELEFONO, MENSAJES.telefono),
    fax: optionalPattern(TELEFONO, "El fax debe tener entre 7 y 15 dígitos; admite + al inicio para el indicativo.").nullish(),
  }),
})

/**
 * Archivos del formulario. No viven en `EstablishmentDetails` —son estado
 * aparte de la página, porque viajan como binarios del multipart y no como
 * JSON—, así que se validan por separado pero con el mismo `collect`: para
 * quien consume el resultado son campos como cualquier otro, con su ruta y
 * su mensaje.
 */
export interface EstablishmentFormFiles {
  /** Escudo elegido en el dropzone. `null` = ninguno (o, editando, conservar el actual). */
  logo?: File | null
  /** Foto elegida, por `fieldPrefix` de persona (`principal`, `secretary`). */
  photos?: Record<string, File | null>
}

/** Etiqueta para el resumen, por ruta de campo del establecimiento. */
const ESTABLISHMENT_LABELS: Record<string, string> = {
  "basicInfo.name": "Nombre del establecimiento",
  "basicInfo.dane": "Código DANE",
  "basicInfo.nit": "NIT",
  "basicInfo.ownershipType": "Naturaleza jurídica",
  "basicInfo.serviceModality": "Modalidad de prestación del servicio",
  "address.municipality": "Municipio",
  "address.zone": "Zona",
  "address.district": "Barrio",
  "address.address": "Dirección",
  "address.commune": "Comuna",
  "address.locality": "Localidad",
  "contact.email": "Correo electrónico",
  "contact.website": "Página web",
  "contact.phone": "Teléfono",
  "contact.fax": "Fax",
  "additionalInfo.calendar": "Calendario",
  "additionalInfo.approvalResolution": "Resolución de aprobación",
  "additionalInfo.licenseStatus": "Licencia de funcionamiento",
  "additionalInfo.licenseDate": "Fecha licencia",
}

const PERSON_LABELS: Record<string, string> = {
  documentType: "tipo de documento",
  identification: "número de documento",
  firstName: "primer nombre",
  middleName: "segundo nombre",
  lastName: "primer apellido",
  secondLastName: "segundo apellido",
  email: "correo electrónico",
  phone: "teléfono",
  gender: "género",
  birthDate: "fecha de nacimiento",
}

function isBlank(value: string | null | undefined): boolean {
  return value == null || value.trim() === ""
}

/**
 * Una `Person` está "vacía" si no se escribió ningún dato suyo; entonces no
 * se exige nada (la secretaria puede no existir). Con cualquier dato escrito
 * se exigen sus obligatorios (Regla 77): antes solo se miraban 4 campos, y una
 * secretaria con solo el correo o el teléfono se descartaba sin avisar. Tipo de
 * documento y género no cuentan: la página los precarga con el predeterminado.
 */
export function isPersonEmpty(person: Person | null): boolean {
  if (!person) {
    return true
  }

  return [
    person.identification,
    person.firstName,
    person.middleName,
    person.lastName,
    person.secondLastName,
    person.email,
    person.phone,
    person.birthDate,
  ].every(isBlank)
}

/**
 * Persona con reglas condicionales, por eso va en un `superRefine` y no en un
 * `object` plano. `required` decide si la persona puede estar completamente
 * vacía (secretaria: puede no existir) o no (rector: obligatorio, sus 4
 * mínimos se exigen aunque el usuario no haya tocado nada).
 */
function makePersonSchema(required: boolean) {
  return z
    .object({
      person: z.custom<Person | null>(),
    })
    .superRefine(({ person }, ctx) => {
      if (!required && (!person || isPersonEmpty(person))) {
        return
      }

      // Rector obligatorio pero sin persona todavía (o vacía del todo):
      // se valida contra un objeto en blanco para que salgan los 4
      // mensajes de "obligatorio", en vez de no marcar nada.
      const p: Person = person ?? {
        documentType: null,
        identification: "",
        firstName: "",
        lastName: "",
        birthDate: "",
        gender: null,
        email: "",
        phone: "",
      }

      const require = (path: string, value: string | null | undefined, message: string) => {
        if (isBlank(value)) {
          ctx.addIssue({ code: "custom", path: [path], message })
        }
      }

      require("documentType", p.documentType?.name, "Selecciona el tipo de documento.")
      require("identification", p.identification, "Ingresa el número de documento.")

      // Persona existente (Regla 11): sus datos vienen del SSO, enmascarados, y no se guardan desde aquí.
      if (p.protegida) return

      require("firstName", p.firstName, "Ingresa el primer nombre.")
      require("lastName", p.lastName, "Ingresa el primer apellido.")

      // Formato de cada campo, no obligatoriedad: eso lo cubren los
      // `require` de arriba y abajo. Son las mismas reglas que funcionarios
      // —misma clase de persona, mismo backend— y por eso viven en un módulo
      // compartido: cuando cada pantalla tenía su copia, esta validaba el
      // correo y aquella no.
      validarFormatoPersona(p, ctx)

      /**
       * Persona SIN `id` todavía (nunca tuvo rector/secretaria enlazado, o
       * el GET no trajo uno): al guardar va a `POST /register/cval/funcionario`
       * (`RegisterUsuarioRequest`, auth-center), que exige `@NotBlank` en
       * `email` — es la cuenta del funcionario y a donde llega la invitación
       * de activación (sin contraseña: la define la persona al activar la
       * cuenta desde el correo). Persona CON `id` (ya existente) va a PATCH
       * `fn_fun_actualizar`, que tolera estos campos vacíos (COALESCE) — por
       * eso solo se exigen acá cuando todavía no existe.
       */
      if (!p.id) {
        require("email", p.email, "Ingresa el correo electrónico.")
        require("gender", p.gender?.name, "Selecciona el género.")
      }
    })
}

/**
 * Obligatorios todavía vacíos por sección, para la marca «N pendientes» de cada acordeón (CLAUDE.md §13). Son los
 * mismos campos que exigen `establishmentSchema` y `makePersonSchema(true)`; el formato no cuenta: un campo lleno
 * pero mal escrito ya no está pendiente, tiene un error.
 */
export function contarPendientesEstablecimiento(values: EstablishmentDetails) {
  const vacios = (...campos: unknown[]) => campos.filter((c) => (typeof c === "string" ? isBlank(c) : c == null)).length
  const { basicInfo: b, address: a, additionalInfo: c } = values
  const rector = values.principal
  // El NIT se guarda «número-dígito»: borrado el número queda «-7», que también está pendiente.
  const identificacion = vacios(b.name, b.dane, (b.nit ?? "").split("-")[0], b.ownershipType?.id, b.serviceModality?.id)
  const domicilio = vacios(a.municipality?.id, a.zone?.id)
  const complementaria = vacios(c.calendar?.id)
  // Rector: los mismos mínimos de `makePersonSchema`; persona protegida solo el documento, y correo y género
  // solo mientras no existe.
  const directivos = !rector
    ? 6
    : vacios(
        rector.documentType?.name || null,
        rector.identification,
        ...(rector.protegida ? [] : [rector.firstName, rector.lastName]),
        ...(rector.protegida || rector.id ? [] : [rector.email, rector.gender?.name || null]),
      )
  return {
    identificacion,
    domicilio,
    contacto: 0,
    complementaria,
    organizacion: 0,
    establecimiento: identificacion + domicilio + complementaria,
    directivos,
  }
}

export interface EstablishmentFormValidationOptions {
  /**
   * `false` cuando el usuario no puede cambiar rector ni secretaria y el panel
   * está en solo lectura: no se guardan, así que no se validan. Si no, un dato
   * viejo que no cumple una regla nueva bloquearía el guardado en un campo que
   * nadie puede tocar.
   */
  validarDirectivos?: boolean
  /** Si la Naturaleza jurídica elegida es del sector No oficial; `null` mientras no se conoce. */
  sectorNoOficial?: boolean | null
}

export const OFERENTE_NO_OFICIAL = "Un oferente de cupo contratado no puede ser Oficial. Quite primero la marca de oferente."

export function validateEstablishmentForm(
  values: EstablishmentDetails,
  files: EstablishmentFormFiles = {},
  { validarDirectivos = true, sectorNoOficial = null }: EstablishmentFormValidationOptions = {}
): EstablishmentFormValidationResult {
  const errors: string[] = []
  const fieldErrors: Record<string, string> = {}

  // Primer mensaje por campo: el resto se descarta porque debajo del input solo
  // cabe una línea, y la primera regla que falla es la más específica.
  const collect = (path: string, message: string, label: string) => {
    if (fieldErrors[path] != null) {
      return
    }

    fieldErrors[path] = message
    errors.push(label)
  }

  const establishment = establishmentSchema.safeParse(values)
  if (!establishment.success) {
    // Se recorren las rutas conocidas y no `error.issues` para que el resumen
    // conserve el orden del formulario, sin depender del de Zod.
    for (const [path, label] of Object.entries(ESTABLISHMENT_LABELS)) {
      const issue = establishment.error.issues.find((item) => item.path.join(".") === path)
      if (issue) {
        collect(path, issue.message, label)
      }
    }
  }

  // E.1.EST.1b (Regla 110): la marca de oferente no se quita sola al pasar a Oficial.
  if (values.basicInfo.contractedQuotaProvider && sectorNoOficial === false) {
    collect("basicInfo.ownershipType", OFERENTE_NO_OFICIAL, ESTABLISHMENT_LABELS["basicInfo.ownershipType"])
  }

  // El escudo se valida acá y no solo en el dropzone: es lo último antes de
  // armar el multipart, y es el único punto por el que pasan TODOS los
  // caminos que pueden dejar un `File` en el estado.
  const logo = optionalImageFile.safeParse(files.logo)
  if (!logo.success) {
    collect(
      "basicInfo.logo",
      logo.error.issues[0]?.message ?? "Archivo no válido.",
      "Escudo del establecimiento"
    )
  }

  const directivos = validarDirectivos
    ? ([
        ["principal", "Rector", true],
        ["secretary", "Secretaria", false],
      ] as const)
    : []

  for (const [fieldPrefix, label, required] of directivos) {
    const person = values[fieldPrefix]

    const photo = optionalImageFile.safeParse(files.photos?.[fieldPrefix])
    if (!photo.success) {
      collect(
        `${fieldPrefix}.photo`,
        photo.error.issues[0]?.message ?? "Archivo no válido.",
        `${label}: Foto`
      )
    }

    const result = makePersonSchema(required).safeParse({ person })

    if (result.success) {
      continue
    }

    for (const [field, fieldLabel] of Object.entries(PERSON_LABELS)) {
      const issue = result.error.issues.find((item) => item.path.join(".") === field)
      if (issue) {
        collect(`${fieldPrefix}.${field}`, issue.message, `${label}: ${fieldLabel}`)
      }
    }

    // Red de seguridad: recorrer PERSON_LABELS da el orden del formulario,
    // pero DESCARTA en silencio cualquier campo que no esté en el mapa. Así
    // estuvo el teléfono: la regla se evaluaba, el issue se creaba y nadie
    // lo mostraba. Lo que no tenga etiqueta se muestra igual, al final.
    for (const issue of result.error.issues) {
      const field = issue.path.join(".")
      if (field === "" || PERSON_LABELS[field] != null) {
        continue
      }
      collect(`${fieldPrefix}.${field}`, issue.message, `${label}: ${field}`)
    }
  }

  return {
    errors,
    invalidFields: Object.keys(fieldErrors),
    fieldErrors,
  }
}
