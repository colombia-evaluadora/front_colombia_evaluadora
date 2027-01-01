import {
  CARGOS_CON_FUNCIONARIO,
  CARGOS_FIRMANTE,
  ETIQUETA_CARGO_FIRMANTE,
  MAXIMO_FIRMANTES,
  type CargoFirmante,
  type Encargado,
  type Firmante,
} from "@/features/configuracion-reportes/api/types"

export const MIN_CARGO_MOSTRADO = 3
export const MAX_CARGO_MOSTRADO = 60

export const requiereFuncionario = (cargo: string): cargo is CargoFirmante => (CARGOS_CON_FUNCIONARIO as readonly string[]).includes(cargo)

export const esCargoFirmante = (valor: string): valor is CargoFirmante => (CARGOS_FIRMANTE as readonly string[]).includes(valor)

export const etiquetaCargo = (cargo: string | null | undefined) => (cargo && esCargoFirmante(cargo) ? ETIQUETA_CARGO_FIRMANTE[cargo] : (cargo ?? ""))

/** Por defecto el cargo que se muestra es el nombre del cargo (Guía de Firmas). */
export const cargoMostradoPorDefecto = (cargo: string) => (esCargoFirmante(cargo) ? ETIQUETA_CARGO_FIRMANTE[cargo] : "")

/** Cargos aún sin usar: cada cargo va una sola vez por documento. `editando` no cuenta como usado. */
export function cargosDisponibles(firmantes: readonly Firmante[], editando: Firmante | null = null): CargoFirmante[] {
  const usados = new Set(firmantes.filter((f) => f !== editando).map((f) => f.cargo))
  return CARGOS_FIRMANTE.filter((c) => !usados.has(c))
}

export const cargosUsados = (firmantes: readonly Firmante[], editando: Firmante | null = null): CargoFirmante[] =>
  firmantes.filter((f) => f !== editando && f.cargo).map((f) => f.cargo as CargoFirmante)

export function siguienteOrden(firmantes: readonly Firmante[]): number {
  const usados = new Set(firmantes.map((f) => f.orden))
  for (let orden = 1; orden <= MAXIMO_FIRMANTES; orden++) if (!usados.has(orden)) return orden
  return MAXIMO_FIRMANTES
}

export const puedeAgregarFirmante = (firmantes: readonly Firmante[], maximo = MAXIMO_FIRMANTES) => firmantes.length < maximo

export const ordenarFirmantes = (firmantes: readonly Firmante[]): Firmante[] => [...firmantes].sort((a, b) => a.orden - b.orden)

/** Quitar un firmante con encargado lo rechaza el back (409): el front avisa antes. */
export const tieneEncargado = (cargo: string | null, encargados: readonly Encargado[]) => Boolean(cargo) && encargados.some((e) => e.cargo === cargo)

/** El encargado que firma hoy: su vigencia incluye la fecha (`YYYY-MM-DD`). Sale primero el más reciente. */
export function encargadoVigente(encargados: readonly Encargado[], hoy: string): Encargado | null {
  return [...encargados].sort((a, b) => b.desde.localeCompare(a.desde)).find((e) => e.desde <= hoy && hoy <= e.hasta) ?? null
}

const MOTIVO_ORIGEN: Record<string, string> = {
  GRUPO_ESTUDIANTE: "El del grupo del estudiante",
  MATRICULA: "Lo pone la matrícula",
  QUIEN_GENERA: "Quien genera el documento",
  PARTICIPANTES_ACTA: "Los participantes del acta",
}

/** Lo que dice la columna Funcionario cuando el firmante no trae nombre: de dónde saldrá, o quién firma por él hoy. */
export function textoSinFuncionario(firmante: Firmante, encargados: readonly Encargado[], hoy: string): string {
  if (firmante.cargo === "RESPONSABLE_GRUPO") return MOTIVO_ORIGEN.GRUPO_ESTUDIANTE
  if (!firmante.cargo) return MOTIVO_ORIGEN[firmante.origen ?? ""] ?? "Se completa al generar el documento"
  const vigente = encargadoVigente(
    encargados.filter((e) => e.cargo === firmante.cargo),
    hoy,
  )
  return vigente ? `Firma el encargado: ${vigente.funcionario}` : "Sin funcionario: la firma se omite"
}

export const hoyISO = (ahora = new Date()) =>
  `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, "0")}-${String(ahora.getDate()).padStart(2, "0")}`

/** `2027-10-15` → `15/10/2027`. */
export function fechaCorta(iso: string): string {
  const [anio, mes, dia] = iso.slice(0, 10).split("-")
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : ""
}
