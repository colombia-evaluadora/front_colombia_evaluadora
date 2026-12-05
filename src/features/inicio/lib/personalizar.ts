import type { GuardarPersonalizacion, TarjetaPersonalizable } from "@/features/inicio/api/types/inicio"

/**
 * Estado del panel Personalizar (Reglas 49 y 50). Las fijas (Requiere su atención) solo cambian de orden; las de
 * Indicadores y gráficas pasan entre *En mi Inicio* y *Disponibles*. Nada se guarda hasta «Guardar».
 */
export interface EstadoPersonalizar {
  atencion: TarjetaPersonalizable[]
  enInicio: TarjetaPersonalizable[]
  disponibles: TarjetaPersonalizable[]
  /** Nuevas que la persona descartó (quedan en Disponibles sin la marca). */
  descartadas: string[]
  /** Posición en *En mi Inicio* de las quitadas, para devolverlas ahí al agregarlas. */
  posiciones: Record<string, number>
}

export type ListaPersonalizar = "atencion" | "enInicio"

const porPosicion = (a: TarjetaPersonalizable, b: TarjetaPersonalizable) =>
  (a.posicion ?? Number.MAX_SAFE_INTEGER) - (b.posicion ?? Number.MAX_SAFE_INTEGER)

export function estadoInicial(catalogo: TarjetaPersonalizable[]): EstadoPersonalizar {
  const fijas = catalogo.filter((t) => t.fija).sort(porPosicion)
  const visibles = catalogo.filter((t) => !t.fija && t.visible).sort(porPosicion)
  const ocultas = catalogo.filter((t) => !t.fija && !t.visible)
  // Las nuevas van primero en Disponibles, para que se vean.
  const disponibles = [...ocultas.filter((t) => t.nueva), ...ocultas.filter((t) => !t.nueva)]
  // La posición que trae el back de una oculta es la que tenía en el Inicio (entre las no fijas).
  const posiciones: Record<string, number> = {}
  for (const t of ocultas) if (t.posicion != null) posiciones[t.codigo] = Math.max(0, t.posicion - 1 - fijas.length)
  return { atencion: fijas, enInicio: visibles, disponibles, descartadas: [], posiciones }
}

export function mover(estado: EstadoPersonalizar, lista: ListaPersonalizar, desde: number, hasta: number): EstadoPersonalizar {
  const items = [...estado[lista]]
  if (hasta < 0 || hasta >= items.length || desde === hasta) return estado
  const [item] = items.splice(desde, 1)
  items.splice(hasta, 0, item)
  return { ...estado, [lista]: items }
}

export function quitar(estado: EstadoPersonalizar, codigo: string): EstadoPersonalizar {
  const i = estado.enInicio.findIndex((t) => t.codigo === codigo)
  if (i < 0) return estado
  const item = estado.enInicio[i]
  return {
    ...estado,
    enInicio: estado.enInicio.filter((t) => t.codigo !== codigo),
    disponibles: [{ ...item, visible: false }, ...estado.disponibles],
    posiciones: { ...estado.posiciones, [codigo]: i },
  }
}

/** Vuelve a *En mi Inicio* en su posición anterior, o al final si ya no cabe ahí (Sección 4.5). */
export function agregar(estado: EstadoPersonalizar, codigo: string): EstadoPersonalizar {
  const item = estado.disponibles.find((t) => t.codigo === codigo)
  if (!item) return estado
  const enInicio = [...estado.enInicio]
  const posicion = estado.posiciones[codigo]
  const destino = posicion != null && posicion <= enInicio.length ? posicion : enInicio.length
  enInicio.splice(destino, 0, { ...item, visible: true, nueva: false })
  return {
    ...estado,
    enInicio,
    disponibles: estado.disponibles.filter((t) => t.codigo !== codigo),
    descartadas: item.nueva ? [...estado.descartadas, codigo] : estado.descartadas,
  }
}

/** Descartar una nueva: sigue en Disponibles, sin mostrarse y sin la marca. */
export function descartar(estado: EstadoPersonalizar, codigo: string): EstadoPersonalizar {
  return {
    ...estado,
    disponibles: estado.disponibles.map((t) => (t.codigo === codigo ? { ...t, nueva: false } : t)),
    descartadas: [...estado.descartadas, codigo],
  }
}

export function aGuardar(estado: EstadoPersonalizar): GuardarPersonalizacion {
  const visibles = [...estado.atencion, ...estado.enInicio]
  return {
    tarjetas: [
      ...visibles.map((t, i) => ({ codigo: t.codigo, visible: true, posicion: i + 1 })),
      ...estado.disponibles.map((t, i) => ({ codigo: t.codigo, visible: false, posicion: visibles.length + i + 1 })),
    ],
    descartadas: estado.descartadas,
  }
}

/** Hay cambio cuando lo que se guardaría difiere de lo que se abrió (Guardar sin cambios = deshabilitado). */
export const hayCambios = (estado: EstadoPersonalizar, inicial: EstadoPersonalizar) =>
  JSON.stringify(aGuardar(estado)) !== JSON.stringify(aGuardar(inicial))
