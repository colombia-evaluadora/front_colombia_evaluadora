import type {
  AvisoServicioSocial,
  EstadoInscripcion,
  EstrategiaPermanencia,
  ServicioSocial,
} from "@/features/portal/seguimiento/actividades/api/types"
import type { EtiquetaChip } from "@/features/portal/seguimiento/components/chip-estado"
import { fechaOGuion, primerNombre } from "@/features/portal/seguimiento/utils/fechas"

export const CHIP_INSCRIPCION: Record<EstadoInscripcion, EtiquetaChip> = {
  INSCRITO: { etiqueta: "Inscrito", tono: "info" },
  RETIRADO: { etiqueta: "Retirado", tono: "neutral" },
  FINALIZO: { etiqueta: "Finalizó", tono: "success" },
}

export const CHIP_SERVICIO: Record<ServicioSocial["estado"], EtiquetaChip> = {
  CUMPLIDO: { etiqueta: "Cumplido", tono: "success" },
  EN_CURSO: { etiqueta: "En curso", tono: "info" },
}

/** Porcentaje cumplido de la barra, entre 0 y 100. */
export function porcentajeServicio({ horas, horasRequeridas }: Pick<ServicioSocial, "horas" | "horasRequeridas">) {
  if (horasRequeridas <= 0) return 0
  return Math.min(100, Math.max(0, Math.round((horas / horasRequeridas) * 100)))
}

/** «80 de 80 h · Décimo y Undécimo». */
export const textoHoras = (s: ServicioSocial) =>
  [`${s.horas} de ${s.horasRequeridas} h`, s.gradosTexto].filter(Boolean).join(" · ")

export const horasQueFaltan = ({ horas, horasRequeridas }: Pick<ServicioSocial, "horas" | "horasRequeridas">) =>
  Math.max(0, horasRequeridas - horas)

/** Partes de «A Juliana le faltan 20 horas de servicio social. El año escolar termina el 30/11/2027.»; las impares van en negrita. */
export function partesAvisoServicio(estudiante: string, aviso: AvisoServicioSocial) {
  const faltan = aviso.horasFaltan === 1 ? "le falta" : "le faltan"
  return [
    `A ${primerNombre(estudiante)} ${faltan} `,
    `${aviso.horasFaltan} ${aviso.horasFaltan === 1 ? "hora" : "horas"}`,
    " de servicio social. El año escolar termina el ",
    fechaOGuion(aviso.finAnio),
    ".",
  ]
}

export const textoAvisoServicio = (estudiante: string, aviso: AvisoServicioSocial) =>
  partesAvisoServicio(estudiante, aviso).join("")

/** «Alimentación escolar · desde 01/02/2027», con «hasta» si ya salió. */
export function textoEstrategia(e: Pick<EstrategiaPermanencia, "nombre" | "fechaIngreso" | "fechaSalida">) {
  const desde = e.fechaIngreso ? `desde ${fechaOGuion(e.fechaIngreso)}` : ""
  const hasta = e.fechaSalida ? `hasta ${fechaOGuion(e.fechaSalida)}` : ""
  return [e.nombre, desde, hasta].filter(Boolean).join(" · ")
}
