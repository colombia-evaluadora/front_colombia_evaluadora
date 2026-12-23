import { format, parseISO } from "date-fns"

import type { OpcionCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import {
  armarDatos,
  CODIGO,
  codigoDeOpcion,
  esInternet,
  formDesdeDetalle,
  validarCaracterizacion,
  type ContextoCaracterizacion,
  type ErroresCaracterizacion,
  type FormCaracterizacion,
  type IntegranteForm,
  type ListasCaracterizacion,
} from "@/features/gestion-estudiantil/prevencion/utils/formularios-caracterizacion"
import type { DatosFamilia } from "@/features/portal/seguimiento/familia/api/types"

const idDeCodigo = (opciones: OpcionCatalogo[] | undefined, codigo: string) =>
  opciones?.find((o) => o.codigo === codigo)?.value ?? ""

export const etiquetaDe = (opciones: OpcionCatalogo[] | undefined, value: string) =>
  value ? (opciones?.find((o) => o.value === value)?.label ?? "") : ""

export function contextoDe(datos: DatosFamilia, listas: ListasCaracterizacion): ContextoCaracterizacion {
  return {
    listas,
    repitente: datos.trayectoria.calculada.repitente === true,
    anioAnteriorEnPlataforma: datos.trayectoria.calculada.matricula_anio_anterior,
  }
}

/** La casilla «Internet» sale marcada cuando el hogar tiene internet: el back la agrega y no se captura dos veces. */
export function formularioDeFamilia(datos: DatosFamilia, listas: ListasCaracterizacion): FormCaracterizacion {
  const v = formDesdeDetalle(datos)
  const internetSi = codigoDeOpcion(listas.RESPUESTA_DISPONIBILIDAD, v.internetHogar) === CODIGO.si
  const internet = idDeCodigo(listas.SERVICIO_BASICO_VIVIENDA, CODIGO.internet)
  if (internetSi && internet && !v.servicios.includes(internet)) {
    return { ...v, servicios: [...v.servicios, internet] }
  }
  return v
}

/**
 * Las cuatro respuestas que exige el back y el prototipo no pregunta se derivan de las casillas
 * (simplificación pendiente de producto).
 */
export function derivarRespuestas(
  v: Pick<FormCaracterizacion, "servicios" | "programas">,
  listas: ListasCaracterizacion,
): Pick<FormCaracterizacion, "infoServicios" | "internetHogar" | "internetEstudiar" | "infoProgramas"> {
  const internet = v.servicios.some((s) => esInternet(listas, s))
  const disponibilidad = idDeCodigo(listas.RESPUESTA_DISPONIBILIDAD, internet ? "SI" : "NO")
  return {
    infoServicios: idDeCodigo(
      listas.INFO_SERVICIOS_VIVIENDA,
      v.servicios.length > 0 ? CODIGO.serviciosIdentificados : "NO_DISPONE",
    ),
    internetHogar: disponibilidad,
    internetEstudiar: disponibilidad,
    infoProgramas: idDeCodigo(
      listas.INFO_PROGRAMAS_SOCIALES,
      v.programas.length > 0 ? CODIGO.recibeProgramas : "NINGUNO",
    ),
  }
}

const conDerivadas = (v: FormCaracterizacion, listas: ListasCaracterizacion): FormCaracterizacion => ({
  ...v,
  ...derivarRespuestas(v, listas),
})

export const validarFamilia = (v: FormCaracterizacion, c: ContextoCaracterizacion): ErroresCaracterizacion =>
  validarCaracterizacion(conDerivadas(v, c.listas), c)

/** Lo que el prototipo no dibuja se conserva en el back si no se manda; mandarlo `null` lo borraría. */
const NO_SE_ENVIAN = [
  "fk_asistencia_acudiente",
  "trayectoria_fuente",
  "trayectoria_fecha_referencia",
  "dificultades_fuente",
  "dificultades_fecha",
  "lugar_hermanos",
  "fk_proteccion_estado",
  "programas_complementarios",
  "medio_transporte",
  "tiempo_desplazamiento",
  "otra_informacion",
  "aportantes_externos",
] as const

export function datosParaGuardar(v: FormCaracterizacion, c: ContextoCaracterizacion): Record<string, unknown> {
  const datos = armarDatos(conDerivadas(v, c.listas), c)
  for (const clave of NO_SE_ENVIAN) delete datos[clave]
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
