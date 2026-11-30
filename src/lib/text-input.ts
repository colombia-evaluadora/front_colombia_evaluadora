/**
 * Caracteres invisibles que `.trim()` NO quita y que llegan pegados junto a un
 * correo (copiado de Word/Outlook/WhatsApp/PDF): zero-width space/non-joiner/
 * joiner (U+200B–U+200D), word joiner (U+2060), BOM (U+FEFF) y espacio duro
 * (U+00A0). Un correo así se guardó como "⁠jorge.sanchez@..." y rompió
 * la reactivación por cambio de correo (el SSO no encontraba la cuenta).
 */
const INVISIBLE_EMAIL_CHARS = /[​-‍⁠﻿ ]/g

/**
 * Limpia un correo: quita los caracteres invisibles de arriba y los espacios
 * de los extremos. Usalo en el `onChange` de los inputs de correo y también al
 * armar payloads/comparar correos, para que valores sucios que ya vienen de la
 * base se normalicen igual.
 */
export function toEmailInput(value: string): string {
  return (value ?? "").replace(INVISIBLE_EMAIL_CHARS, "").trim()
}

/**
 * Filtra `value` dejando solo dígitos, y lo recorta a `maxLength` si se
 * pasa. Pensado para `onChange` de inputs que en la base son VARCHAR
 * numéricos puros (identificación, NIT, DANE, …) — nunca alfanuméricos,
 * aunque el `<input>` sea `type="text"` (un `type="number"` no sirve para
 * estos campos: pierde ceros a la izquierda y acepta notación como `1e5`).
 *
 * Se aplica sobre el valor YA escrito (no intercepta la tecla), así que
 * cubre pegado/autocompletado igual que tipeo normal.
 */
export function toDigitsOnly(value: string, maxLength?: number): string {
  const digits = value.replace(/\D/g, "")
  return maxLength ? digits.slice(0, maxLength) : digits
}

/**
 * Como `toDigitsOnly`, pero además descarta los ceros a la izquierda: para
 * campos numéricos donde `0`/`00...` no es un valor válido (ej. "Duración
 * estimada" de una actividad — cero minutos no significa nada), así
 * que tipear un `0` a secas deja el campo vacío en vez de mostrar un cero
 * inválido. Los ceros se descartan ANTES de recortar a `maxLength`, para no
 * perder dígitos de más a la derecha (p. ej. "0007" con `maxLength: 3` debe
 * quedar en "007"... salvo que también empiece en cero: por eso se
 * descartan primero y da "7", no "000").
 */
export function toPositiveDigitsInput(value: string, maxLength?: number): string {
  const digits = toDigitsOnly(value).replace(/^0+/, "")
  return maxLength ? digits.slice(0, maxLength) : digits
}

/**
 * Formatea un NIT colombiano mientras se escribe: hasta 10 dígitos, con un
 * guión insertado automáticamente antes del último (el dígito de
 * verificación) — p. ej. escribiendo "9001234567" queda "900123456-7".
 * Cualquier carácter que no sea dígito se descarta primero (vía
 * `toDigitsOnly`), así que pegar un NIT ya formateado con guión también
 * funciona: el guión pegado se descarta y se vuelve a insertar en la
 * posición correcta.
 */
export function toNitInput(value: string): string {
  const digits = toDigitsOnly(value, 10)
  return digits.length <= 1 ? digits : `${digits.slice(0, -1)}-${digits.slice(-1)}`
}

/**
 * Filtra `value` dejando solo dígitos y, a lo sumo, un guión para expresar
 * un rango simple ("10-12"). Pensado para campos numéricos que además
 * admiten un rango (ej. "Semana del cronograma") — nunca letras ni una
 * lista separada por comas.
 *
 * Cualquier guión de más se descarta (junto con el primer dígito antes de
 * él no se toca, pero los que quedan después del primer guión se
 * concatenan como dígitos): "10--12" y "10-1-2" quedan en "10-112".
 */
export function toDigitsOrRangeInput(value: string): string {
  const cleaned = value.replace(/[^\d-]/g, "").replace(/^-+/, "")
  const [first = "", ...rest] = cleaned.split("-")
  const tail = rest.join("")
  return tail ? `${first}-${tail}` : first
}

export function toLettersOnly(value: string, maxLength?: number): string {
  const letters = value.replace(/[^\p{L}\s]/gu, "")
  return maxLength ? letters.slice(0, maxLength) : letters
}

/**
 * El conjunto de `toSafeTextInput` como validación (schemas zod): letras,
 * dígitos, espacios y . , ' ( ) & # / -. Sin emojis ni otros símbolos. Es el
 * mismo que valida el back (`fn_texto_seguro`, V327).
 */
export const SAFE_TEXT_PATTERN = /^[\p{L}\p{N}\s.,'()&#/-]*$/u

export function toSafeTextInput(value: string, maxLength?: number): string {
  const cleaned = value.replace(/[^\p{L}\p{N}\s.,'()&#/-]/gu, "")
  return maxLength ? cleaned.slice(0, maxLength) : cleaned
}

/**
 * Texto "plano" del planeador (nombre, descripción, objetivos y estructura de
 * la unidad): letras sin y con tilde (á é í ó ú), con diéresis (ä ë ï ö ü), ñ,
 * dígitos, espacios (incluye saltos de línea), guiones y apóstrofos (' y ’).
 * Sin puntuación: es la regla del NOMBRE de la unidad. Para los textos largos
 * (descripción, objetivos, estructura) va `PLAIN_TEXT_PUNCT_PATTERN`. Son los
 * mismos conjuntos que valida el back (`fn_unidad_validar_caracteres`, sso
 * V492.1). Se usan como validación (marca el campo en rojo con un mensaje),
 * no como sanitizador silencioso.
 */
export const PLAIN_TEXT_PATTERN = /^[A-Za-zÁÉÍÓÚáéíóúÄËÏÖÜäëïöüÑñ0-9\s'’-]*$/

/** `PLAIN_TEXT_PATTERN` más la puntuación básica: . , : ; ¿ ? ¡ ! ( ) */
export const PLAIN_TEXT_PUNCT_PATTERN = /^[A-Za-zÁÉÍÓÚáéíóúÄËÏÖÜäëïöüÑñ0-9\s'’.,:;¿?¡!()-]*$/

/**
 * Caracteres de `value` que el patrón no admite, sin repetir y en orden de
 * aparición. `puntuacion: true` usa `PLAIN_TEXT_PUNCT_PATTERN`.
 */
export function plainTextInvalidChars(value: string, { puntuacion = false }: { puntuacion?: boolean } = {}): string[] {
  const patron = puntuacion ? PLAIN_TEXT_PUNCT_PATTERN : PLAIN_TEXT_PATTERN
  const invalidos = new Set<string>()
  for (const ch of value ?? "") {
    if (!patron.test(ch)) invalidos.add(ch)
  }
  return [...invalidos]
}

/*
 * Filtros por tipo de dato para el `onChange` de los inputs de texto, con su
 * patrón de validación al lado (para valores que ya vienen de la base o de un
 * borrador y no pasaron por el filtro). Regla general: el filtro quita al
 * escribir/pegar lo que nunca es válido; el patrón marca el campo en rojo.
 */

/** Nombres y apellidos: letras (con tildes, diéresis y ñ), espacios, apóstrofo y guion. */
export const PERSON_NAME_PATTERN = /^[\p{L}\s'’-]*$/u

export function toPersonNameInput(value: string, maxLength?: number): string {
  const cleaned = value.replace(/[^\p{L}\s'’-]/gu, "")
  return maxLength ? cleaned.slice(0, maxLength) : cleaned
}

/** Teléfono: «+» opcional al inicio y dígitos (7 a 15 los valida cada formulario). */
export const PHONE_PATTERN = /^\+?\d*$/

export function toPhoneInput(value: string, maxLength?: number): string {
  const limpio = value.replace(/[^\d+]/g, "")
  const tel = (limpio.startsWith("+") ? "+" : "") + limpio.replace(/\+/g, "")
  return maxLength ? tel.slice(0, maxLength) : tel
}

/** Documento alfanumérico (pasaporte, PPT, PEP, NES): letras ASCII y dígitos, en mayúscula. */
export const ALPHANUMERIC_DOC_PATTERN = /^[A-Z0-9]*$/i

export function toAlphanumericDocInput(value: string, maxLength?: number): string {
  const doc = value.replace(/[^A-Za-z0-9]/g, "").toUpperCase()
  return maxLength ? doc.slice(0, maxLength) : doc
}

/** Dirección: letras, dígitos, espacios y . , # - / ° º (nomenclatura colombiana: "Cra. 45 # 12-30 Apto 2/B"). */
export const ADDRESS_PATTERN = /^[\p{L}\p{N}\s.,#°º/-]*$/u

export function toAddressInput(value: string, maxLength?: number): string {
  const cleaned = value.replace(/[^\p{L}\p{N}\s.,#°º/-]/gu, "")
  return maxLength ? cleaned.slice(0, maxLength) : cleaned
}

/**
 * Texto libre largo (motivos, observaciones): letras, dígitos, espacios y
 * saltos de línea, y la puntuación de redacción . , ; : ¿ ? ¡ ! ( ) " ' ’ - / # & % @ °.
 * Sin emojis, < > ni otros símbolos.
 */
export const LONG_TEXT_PATTERN = /^[\p{L}\p{N}\s.,;:¿?¡!()"'’/#&%@°º-]*$/u

export function toLongTextInput(value: string, maxLength?: number): string {
  const cleaned = value.replace(/[^\p{L}\p{N}\s.,;:¿?¡!()"'’/#&%@°º-]/gu, "")
  return maxLength ? cleaned.slice(0, maxLength) : cleaned
}

/**
 * Tipo de dato de un input o área de texto (`<Input kind>`, `<Textarea kind>`):
 * elige el filtro que se aplica al escribir/pegar y el teclado en celular.
 * "texto" es el conjunto seguro del back (`SAFE_TEXT_PATTERN`); "texto-largo",
 * el de redacción libre (`LONG_TEXT_PATTERN`).
 */
export type InputKind =
  | "nombre"
  | "documento"
  | "documento-alfanumerico"
  | "telefono"
  | "correo"
  | "direccion"
  | "texto"
  | "texto-largo"

export const INPUT_KINDS: Record<
  InputKind,
  { filter: (value: string) => string; inputMode?: "numeric" | "tel" | "email" }
> = {
  nombre: { filter: (v) => toPersonNameInput(v) },
  documento: { filter: (v) => toDigitsOnly(v), inputMode: "numeric" },
  "documento-alfanumerico": { filter: (v) => toAlphanumericDocInput(v) },
  telefono: { filter: (v) => toPhoneInput(v), inputMode: "tel" },
  correo: { filter: toEmailInput, inputMode: "email" },
  direccion: { filter: (v) => toAddressInput(v) },
  texto: { filter: (v) => toSafeTextInput(v) },
  "texto-largo": { filter: (v) => toLongTextInput(v) },
}
