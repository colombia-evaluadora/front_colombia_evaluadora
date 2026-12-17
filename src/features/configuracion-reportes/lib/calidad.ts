import type { VersionCalidad } from "@/features/configuracion-reportes/api/types-calidad"

/** Nombres del calendario del selector Mes (1 a 12); no es una lista de valores del dominio. */
export const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"] as const

/** Días del mes con febrero de 29, como el back (año bisiesto fijo). */
export const diasDelMes = (mes: number) => (mes >= 1 && mes <= 12 ? new Date(2000, mes, 0).getDate() : 0)

export const diaExisteEnMes = (mes: number, dia: number) => Number.isInteger(dia) && dia >= 1 && dia <= diasDelMes(mes)

export const nombreMes = (mes: number) => MESES[mes - 1] ?? String(mes)

/** Cada fila del listado trae la versión Activa y la siguiente que asigna el back; sin filas no hay ninguna. */
export function textoNuevaVersionCalidad(versiones: readonly VersionCalidad[]) {
  const activa = versiones[0]?.versionActiva
  const siguiente = versiones[0]?.siguienteVersion
  const nueva = siguiente ? `la versión ${siguiente}` : "una versión"
  return activa
    ? `Se creará ${nueva} en Borrador, copiada de la ${activa}. La ${activa} sigue vigente hasta que se active la nueva.`
    : `Se creará ${nueva} en Borrador, vacía: aún no hay una versión Activa.`
}

export function textoActivarCalidad(version: VersionCalidad) {
  const activa = version.versionActiva
  return `Activar la versión ${version.version}${activa && activa !== version.version ? `: la ${activa} pasará a Inactivo` : ""}.`
}
