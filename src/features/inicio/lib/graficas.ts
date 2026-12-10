import type { GraficaTarjeta, PatronTarjeta } from "@/features/inicio/api/types/inicio"

/** Una tendencia (patrón 2) que llega en barras se pinta en columnas por periodo, no en barras horizontales. */
export const enColumnas = (t: { patron: PatronTarjeta; grafica: GraficaTarjeta | null }) =>
  t.patron === "CIFRA_TENDENCIA" && (t.grafica?.tipo === "BARRAS" || t.grafica?.tipo === "BARRAS_APILADAS")
