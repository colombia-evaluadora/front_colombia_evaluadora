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

/** Textos del prototipo (R.1.OPC.1 a 3) que explican la opción; las demás no traen texto y no llevan ⓘ. */
const AYUDA_POR_CODIGO: Record<string, string> = {
  PUESTO: "Solo en el enfoque Evaluativo.",
  RECONOCIMIENTOS: "Solo los del período; los anulados no salen.",
  PORTAL: "El acudiente y el estudiante de Básica secundaria y Media la descargan desde el portal, solo con matrícula Cursando.",
  FECHAS_PLANEACION: "Inicio de la primera actividad y cierre de la última.",
  RUBRICAS: "Se imprimen los criterios asociados a las actividades de quien imprime; si no usa ninguno, la sección no sale.",
  ADAPTACIONES: "Son datos sensibles de estudiantes con condición especial; por eso salen apagadas.",
  EVIDENCIAS: "Pueden incluir fotos de los niños.",
}

const AYUDA_POR_ENFOQUE: Record<EnfoqueOpcion, string> = {
  EVALUATIVO: "Solo en el enfoque Evaluativo.",
  FORMATIVO: "Solo en el enfoque Formativo.",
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

/** Primero el enfoque y luego lo propio de la opción, como el prototipo; sin repetir (Puesto ya dice su enfoque). */
export function ayudaDeOpcion(opcion: OpcionDocumento): string | null {
  const textos = [...new Set([opcion.enfoque ? AYUDA_POR_ENFOQUE[opcion.enfoque] : undefined, AYUDA_POR_CODIGO[opcion.codigo]].filter(Boolean))]
  return textos.length > 0 ? textos.join(" ") : null
}

export const valorDeOpcion = (borrador: BorradorOpcion[], codigo: string) => borrador.find((o) => o.codigo === codigo)?.valor ?? false

export const conOpcion = (borrador: BorradorOpcion[], codigo: string, valor: boolean): BorradorOpcion[] =>
  borrador.map((o) => (o.codigo === codigo ? { ...o, valor } : o))
