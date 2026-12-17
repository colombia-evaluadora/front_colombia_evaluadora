import { format } from "date-fns"

import {
  BITACORA_ACCIONES,
  type BitacoraAccion,
  type BitacoraCambio,
  type BitacoraEvento,
} from "@/features/bitacora/api/types/bitacora"

const aFecha = (valor: Date | string) => (typeof valor === "string" ? new Date(valor) : valor)

/** «28/09/2026 16:05»; un texto que no es fecha vuelve tal cual. */
export function fechaHora(valor: Date | string) {
  const d = aFecha(valor)
  return Number.isNaN(d.getTime()) ? String(valor) : format(d, "dd/MM/yyyy HH:mm")
}

/** «CEVAL-SUPER_ADMINISTRADOR» → «Superadministrador»; «CEVAL-JEFE_DE_AREA» → «Jefe de area». */
export function rolLegible(rol: string) {
  const base = rol.replace(/^CEVAL-/, "").toLowerCase()
  const texto = base === "super_administrador" ? "superadministrador" : base.replace(/_/g, " ")
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** «Laura Méndez Ortiz (Superadministrador)», para el «por …» del PDF. */
export function autorReporte(user: { name?: string; roles?: string[] } | null | undefined) {
  if (!user?.name) return undefined
  const rol = user.roles?.[0]
  return rol ? `${user.name} (${rolLegible(rol)})` : user.name
}

export function fechaDia(valor: string) {
  const d = new Date(valor)
  return Number.isNaN(d.getTime()) ? valor : format(d, "dd/MM/yyyy")
}

/** «28/09/2026 16:05 · Martha López (Administrador del establecimiento) · Sede 2 · Modificar» (B.1.DET.2, B.1.RES). */
export function lineaEvento(e: {
  fecha: Date | string
  usuario: string
  rol: string | null
  donde: (string | null)[]
  accion: BitacoraAccion
}) {
  return [fechaHora(e.fecha), e.rol ? `${e.usuario} (${e.rol})` : e.usuario, ...e.donde, BITACORA_ACCIONES[e.accion]]
    .filter(Boolean)
    .join(" · ")
}

export const esModeracion = (accion: BitacoraAccion) => accion === "SUSPENDER" || accion === "LEVANTAR"

/** «Detalle del evento · Sede «Sede 2» · Modificar». */
export function tituloDetalle(e: BitacoraEvento) {
  const accion = BITACORA_ACCIONES[e.accion] ?? e.accion
  if (e.reservado) return `Detalle del evento · ${e.entidad} · ${e.descripcion ?? accion}`
  if (esModeracion(e.accion)) return `Detalle del evento · ${e.entidad} · ${accion}`
  return `Detalle del evento · ${e.entidad} «${e.registro}» · ${accion}`
}

/** Resumen del evento en una línea: «Teléfono: 607 634 5210 → 607 634 5299 · y 1 campo más». */
export function resumenCambio(e: BitacoraEvento, cambios: BitacoraCambio[]) {
  if (e.accion === "ELIMINAR") return "Registro eliminado (copia guardada)"
  // La persona ya está en Entidad · registro.
  if (esModeracion(e.accion))
    return cambios
      .filter((c) => c.campo !== "Persona")
      .map((c) => `${c.campo}: ${c.nuevo}`)
      .join(" · ")
  const [primero, ...resto] = cambios
  if (!primero) return e.descripcion ?? "—"
  const mas = resto.length ? ` · y ${resto.length} ${resto.length === 1 ? "campo más" : "campos más"}` : ""
  return textoCambio(primero) + mas
}

function textoCambio(c: BitacoraCambio) {
  if (c.anterior == null) return `${c.campo}: ${c.nuevo}`
  return `${c.campo}: ${c.anterior} → ${c.nuevo ?? "sin valor"}`
}

/** «Es un cambio hecho por Sistema.» dentro de «No se puede restaurar: es un cambio…». */
export const enMinuscula = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1)
