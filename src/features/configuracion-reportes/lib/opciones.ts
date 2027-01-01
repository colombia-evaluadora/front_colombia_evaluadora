import type { BorradorOpcion, EnfoqueOpcion, OpcionDocumento } from "@/features/configuracion-reportes/api/types"

/** Dónde dibuja la pantalla cada opción conocida (R.1.OPC.3); el back solo devuelve la lista plana. Lo que no figura va suelto, sin título. */
const DISPOSICION: Record<string, { grupo: string; nivel: 0 | 1 }> = {
  FECHAS_PLANEACION: { grupo: "Información general", nivel: 0 },
  OBJETIVOS_ESPECIFICOS: { grupo: "Información general", nivel: 0 },
  ESTRUCTURA: { grupo: "Información general", nivel: 0 },
  DBA_PROPOSITOS: { grupo: "Información general", nivel: 0 },
  FORMA_CALCULO_NOTA_MAXIMA: { grupo: "Información general", nivel: 0 },
  RUBRICAS: { grupo: "Rúbricas y actividades planeadas", nivel: 0 },
  TABLA_ACTIVIDADES: { grupo: "Rúbricas y actividades planeadas", nivel: 0 },
  FICHA_PLANEACION: { grupo: "Rúbricas y actividades planeadas", nivel: 0 },
  RECURSOS_MATERIALES: { grupo: "Rúbricas y actividades planeadas", nivel: 1 },
  ADAPTACIONES: { grupo: "Rúbricas y actividades planeadas", nivel: 1 },
  RESULTADOS_ESTUDIANTE: { grupo: "Ejecución", nivel: 0 },
  REGISTRO_NARRATIVO: { grupo: "Ejecución", nivel: 0 },
  EVIDENCIAS: { grupo: "Ejecución", nivel: 0 },
  OBSERVACIONES: { grupo: "Ejecución", nivel: 0 },
}

/** Textos de la Guía (R.1.OPC.3) que explican la opción; las demás no traen texto en la Guía y no llevan ⓘ. */
const AYUDA_POR_CODIGO: Record<string, string> = {
  RUBRICAS: "De las rúbricas solo salen los criterios que usan sus actividades.",
  ADAPTACIONES: "Se ofrece apagada por ser datos de estudiantes con condición especial. Depende de la ficha de planeación.",
}

const AYUDA_POR_ENFOQUE: Record<EnfoqueOpcion, string> = {
  EVALUATIVO: "Es de enfoque evaluativo: se ignora donde no aplica.",
  FORMATIVO: "Es de enfoque formativo: se ignora donde no aplica.",
}

export interface OpcionEnGrupo {
  opcion: OpcionDocumento
  /** 1 = depende de la opción anterior de nivel 0 (se dibuja con sangría). */
  nivel: 0 | 1
}

export interface GrupoOpciones {
  /** null = opciones sin grupo conocido, sin título. */
  titulo: string | null
  items: OpcionEnGrupo[]
}

/** Agrupa la lista plana del back por la disposición de la pantalla, en el orden en que llegan; lo desconocido queda primero y sin título. */
export function agruparOpciones(opciones: OpcionDocumento[]): GrupoOpciones[] {
  const grupos: GrupoOpciones[] = []
  const sueltas: OpcionEnGrupo[] = opciones.filter((o) => !DISPOSICION[o.codigo]).map((opcion) => ({ opcion, nivel: 0 }))
  if (sueltas.length > 0) grupos.push({ titulo: null, items: sueltas })
  for (const opcion of opciones) {
    const lugar = DISPOSICION[opcion.codigo]
    if (!lugar) continue
    const grupo = grupos.find((g) => g.titulo === lugar.grupo)
    if (grupo) grupo.items.push({ opcion, nivel: lugar.nivel })
    else grupos.push({ titulo: lugar.grupo, items: [{ opcion, nivel: lugar.nivel }] })
  }
  return grupos
}

/** El banner «Siempre salen…» acompaña al reporte agrupado. */
export const estaAgrupado = (grupos: GrupoOpciones[]) => grupos.some((g) => g.titulo != null)

export function ayudaDeOpcion(opcion: OpcionDocumento): string | null {
  const textos = [AYUDA_POR_CODIGO[opcion.codigo], opcion.enfoque ? AYUDA_POR_ENFOQUE[opcion.enfoque] : undefined].filter(Boolean)
  return textos.length > 0 ? textos.join(" ") : null
}

export const valorDeOpcion = (borrador: BorradorOpcion[], codigo: string) => borrador.find((o) => o.codigo === codigo)?.valor ?? false

/** Opciones que solo se imprimen con otra encendida (V830.37). */
const DEPENDE_DE: Record<string, string> = { RECURSOS_MATERIALES: "FICHA_PLANEACION", ADAPTACIONES: "FICHA_PLANEACION" }

export const estaSinEfecto = (borrador: BorradorOpcion[], codigo: string) =>
  borrador.some((o) => o.codigo === DEPENDE_DE[codigo] && !o.valor)

export const conOpcion = (borrador: BorradorOpcion[], codigo: string, valor: boolean): BorradorOpcion[] =>
  borrador.map((o) => (o.codigo === codigo ? { ...o, valor } : o))
