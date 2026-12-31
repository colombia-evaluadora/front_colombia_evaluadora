import { format, parseISO } from "date-fns"

import type { OpcionCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import {
  armarDatos,
  validarCaracterizacion,
  type ContextoCaracterizacion,
  type ErroresCaracterizacion,
  type FormCaracterizacion,
  type IntegranteForm,
  type ListasCaracterizacion,
} from "@/features/gestion-estudiantil/prevencion/utils/formularios-caracterizacion"
import type { DatosFamilia } from "@/features/portal/seguimiento/familia/api/types"

export const etiquetaDe = (opciones: OpcionCatalogo[] | undefined, value: string) =>
  value ? (opciones?.find((o) => o.value === value)?.label ?? "") : ""

export function contextoDe(datos: DatosFamilia, listas: ListasCaracterizacion): ContextoCaracterizacion {
  return {
    listas,
    repitente: datos.trayectoria.calculada.repitente === true,
    anioAnteriorEnPlataforma: datos.trayectoria.calculada.matricula_anio_anterior,
  }
}

export function validarFamilia(v: FormCaracterizacion, c: ContextoCaracterizacion): ErroresCaracterizacion {
  const e = validarCaracterizacion(v, c)
  if (!v.frecuenciaDomicilio) e["vivienda-frecuencia-domicilio"] = "Seleccione la frecuencia de cambio de domicilio."
  return e
}

/** La asistencia del acudiente la registra el colegio: no se manda, porque `null` la borraría. */
export function datosParaGuardar(v: FormCaracterizacion, c: ContextoCaracterizacion): Record<string, unknown> {
  const { fk_asistencia_acudiente: _asistencia, ...datos } = armarDatos(v, c)
  return datos
}

const sinClaves = (v: FormCaracterizacion) => ({
  ...v,
  integrantes: v.integrantes.map(({ clave: _clave, ...resto }: IntegranteForm) => resto),
})

export const hayCambios = (actual: FormCaracterizacion, base: FormCaracterizacion) =>
  JSON.stringify(sinClaves(actual)) !== JSON.stringify(sinClaves(base))

/** Una línea con lo esencial de un integrante plegado: «Hermana · Mariana Pérez · 14 años · Vive con el estudiante». */
export function resumenIntegrante(i: IntegranteForm, listas: ListasCaracterizacion): string {
  return [
    etiquetaDe(listas.PARENTESCO, i.parentesco),
    i.nombre.trim(),
    i.edad ? `${i.edad} ${i.edad === "1" ? "año" : "años"}` : "",
    etiquetaDe(listas.NIVEL_ESTUDIO, i.escolaridad),
    etiquetaDe(listas.TIPO_EMPLEO, i.empleo),
    i.vive == null ? "" : i.vive ? "Vive con el estudiante" : "No vive con el estudiante",
  ]
    .filter(Boolean)
    .join(" · ")
}

export interface BannerFamilia {
  tono: "warning" | "info"
  titulo: string
  texto: string
}

const fechaCorta = (iso: string) => format(parseISO(iso.slice(0, 10)), "dd/MM/yyyy")

export function bannerFamilia(d: DatosFamilia): BannerFamilia | null {
  if (!d.puede_modificar) {
    return {
      tono: "info",
      titulo: "Datos solo de consulta",
      texto: "La matrícula ya no está cursando: puede ver lo registrado, pero no modificarlo.",
    }
  }
  if (d.estado === "SIN_DILIGENCIAR") {
    return {
      tono: "warning",
      titulo: `Complete los datos de su familia para ${d.anio}`,
      texto: "Aún no se han diligenciado: llene el formulario y guárdelo para confirmarlo.",
    }
  }
  if (d.estado === "POR_CONFIRMAR") {
    return {
      tono: "warning",
      titulo: `Confirme los datos de su familia para ${d.anio}`,
      texto:
        d.copiada_de_anio != null
          ? "Copiamos los del año pasado: revíselos, corrija lo que haya cambiado y guárdelos."
          : "Revíselos, corrija lo que haya cambiado y guárdelos.",
    }
  }
  const cuando = d.fecha_confirmacion ? ` el ${fechaCorta(d.fecha_confirmacion)}` : ""
  const quien = d.confirmada_por ? ` por ${d.confirmada_por === "Acudiente" ? "usted" : "el establecimiento"}` : ""
  return {
    tono: "info",
    titulo: `Datos de su familia confirmados para ${d.anio}`,
    texto: `Confirmados${quien}${cuando}. Si algo cambia, corríjalo y vuelva a guardar.`,
  }
}

/** Contraste entre las personas declaradas y las convivientes identificadas (el estudiante cuenta uno). */
export function avisoDiferenciaHogar(personas: string, integrantes: IntegranteForm[]): string | null {
  const total = Number(personas)
  if (!Number.isInteger(total) || total <= 0) return null
  const identificados = 1 + integrantes.filter((i) => i.vive === true).length
  const diferencia = total - identificados
  if (diferencia === 0) return null
  return diferencia > 0
    ? `Faltan ${diferencia} ${diferencia === 1 ? "persona" : "personas"} por identificar: el hogar declara más personas que los convivientes registrados (${identificados}, contando al estudiante).`
    : `Hay ${-diferencia} ${-diferencia === 1 ? "conviviente" : "convivientes"} más que las personas del hogar declaradas: revise el total.`
}

const CLAVE_MOTIVO_NO_VIVE = "hogar-motivo-no-vive"

export interface ErrorServidorFamilia {
  clave: string | null
  mensaje: string
}

/** El back valida el motivo con la edad del estudiante, que la lectura no trae: su 400 se ubica junto al campo por el texto. */
export function errorServidorFamilia(mensaje: string): ErrorServidorFamilia {
  const delMotivo = /no vive con (sus|los) padres|por qu[eé] no vive|motivo_no_vive/i.test(mensaje)
  return { clave: delMotivo ? CLAVE_MOTIVO_NO_VIVE : null, mensaje }
}
