import type { EstadoPostulacion, Postulacion } from "@/features/comunicaciones/procesos/api/procesos"

type ColorBadge = "info" | "warning" | "success" | "destructive" | "neutral" | "secondary"

/** Badge de estado de M.4.POS.1: Presentada azul, Pend. aceptación naranja, Habilitada verde, No habilitada roja, Retirada gris. */
export const ESTADO_POSTULACION_COLOR: Record<EstadoPostulacion, ColorBadge> = {
  BORRADOR: "neutral",
  PENDIENTE: "warning",
  PRESENTADA: "info",
  SUBSANACION: "secondary",
  HABILITADA: "success",
  NO_HABILITADA: "destructive",
  RETIRADA: "neutral",
}

const ddmm = (iso: string) => {
  // en-CA da yyyy-MM-dd en cualquier ICU; es-CO puede omitir los ceros ("5/3").
  const [, m, d] = new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Bogota" }).split("-")
  return `${d}/${m}`
}

/** Columna «Presentada»: dd/MM; en subsanación agrega «· límite dd/MM». */
export function textoPresentada(p: Pick<Postulacion, "estado" | "presentadaEn" | "subsanarHasta">) {
  const base = p.presentadaEn ? ddmm(p.presentadaEn) : "—"
  return p.estado === "SUBSANACION" && p.subsanarHasta ? `${base} · límite ${ddmm(p.subsanarHasta)}` : base
}

export const iniciales = (nombre: string) =>
  nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0]!.toLocaleUpperCase("es"))
    .join("")

/** Estados que impiden publicar la lista definitiva (Regla 43): deben resolverse antes. */
export const ESTADOS_SIN_RESOLVER: EstadoPostulacion[] = ["PRESENTADA", "PENDIENTE", "SUBSANACION"]

/** Resumen previo a publicar la lista definitiva: conteos, lista a publicar y candidaturas sin resolver. */
export function resumenLista(postulaciones: Postulacion[]) {
  const de = (e: EstadoPostulacion) => postulaciones.filter((p) => p.estado === e)
  const habilitadas = de("HABILITADA")
  return {
    habilitadas: habilitadas.length,
    noHabilitadas: de("NO_HABILITADA").length,
    retiradas: de("RETIRADA").length,
    // La lista pública (candidaturas) muestra todas las habilitadas con foto y propuesta: la que no tiene alguna se avisa.
    aPublicar: habilitadas,
    incompletas: habilitadas.filter((p) => !p.foto || !p.propuesta.trim()),
    sinResolver: postulaciones.filter((p) => ESTADOS_SIN_RESOLVER.includes(p.estado)),
  }
}
