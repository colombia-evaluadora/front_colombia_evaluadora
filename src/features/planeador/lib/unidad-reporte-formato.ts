/** Los cinco estados de la Regla 93, como se leen en el reporte. */
export const ESTADOS_REPORTE: Record<string, string> = {
  FINALIZADA: "Completada",
  PROGRAMADA: "Programada",
  EN_EVALUACION: "En curso",
  VENCIDA: "Retrasada",
  PENDIENTE_POR_EVALUAR: "Por calificar",
}

/** `reporte.formato`: encabezado y pie de Configuración de Reportes (R.1.OPC.3). */
export interface FormatoReporte {
  ee_nombre?: string | null
  ee_dane?: string | null
  ee_nit?: string | null
  ee_resolucion?: string | null
  ee_municipio?: string | null
  ee_direccion?: string | null
  ee_telefono?: string | null
  ee_correo?: string | null
  ee_pagina_web?: string | null
  sede_nombre?: string | null
  enc_codigo_dane?: boolean | null
  enc_nit?: boolean | null
  enc_resolucion?: boolean | null
  enc_sede?: boolean | null
  enc_municipio?: boolean | null
  lema?: string | null
  pie_direccion?: boolean | null
  pie_telefono?: boolean | null
  pie_correo?: boolean | null
  pie_pagina_web?: boolean | null
  texto_pie?: string | null
  membrete_archivo?: number | string | null
  escudo_archivo?: number | string | null
}

export function datosEncabezado(f: FormatoReporte): string[] {
  return [
    f.enc_codigo_dane && f.ee_dane && `DANE ${f.ee_dane}`,
    f.enc_nit && f.ee_nit && `NIT ${f.ee_nit}`,
    f.enc_resolucion && f.ee_resolucion,
    f.enc_sede && f.sede_nombre && `Sede ${f.sede_nombre}`,
    f.enc_municipio && f.ee_municipio,
  ].filter(Boolean) as string[]
}

export function datosPie(f: FormatoReporte): string[] {
  return [
    f.pie_direccion && f.ee_direccion,
    f.pie_telefono && f.ee_telefono,
    f.pie_correo && f.ee_correo,
    f.pie_pagina_web && f.ee_pagina_web,
    f.texto_pie,
  ].filter(Boolean) as string[]
}

/** Texto seguro para `content:` de CSS. */
export function comillasCss(texto: string): string {
  return `"${texto.replace(/[\\"\n\r<>]/g, " ")}"`
}
