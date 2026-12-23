import { perfilActivo } from "@/features/navigation/lib/perfil"
import type { FiltrosInicio, OrdenAmpliar, ParametrosDesglose } from "@/features/inicio/api/types/inicio"

const all = ["inicio"] as const
/** Todo lo que se recalcula con «Actualizar» (Regla 42): las tarjetas y sus paneles Ampliar. */
const tarjetas = [...all, "tarjetas"] as const
const indicador = (codigo: string) => [...all, "indicador", codigo] as const

/** El perfil activo va al final de las keys que dependen de él: cambiar de perfil no reutiliza la caché del otro. */
/** Única fuente de las keys del Inicio (CLAUDE.md §7): cada nivel extiende al anterior. */
export const inicioKeys = {
  all,
  contexto: () => [...all, "contexto", perfilActivo()] as const,
  tarjetas,
  lista: (filtros: FiltrosInicio) => [...tarjetas, "lista", filtros, perfilActivo()] as const,
  tarjeta: (codigo: string, filtros: FiltrosInicio) => [...tarjetas, "tarjeta", codigo, filtros, perfilActivo()] as const,
  ampliar: (codigo: string, filtros: FiltrosInicio, orden: OrdenAmpliar, desc: boolean) =>
    [...tarjetas, "ampliar", codigo, filtros, orden, desc, perfilActivo()] as const,
  personalizacion: [...all, "personalizacion"] as const,
  personalizacionPerfil: () => [...all, "personalizacion", perfilActivo()] as const,
  indicador,
  configuracion: (codigo: string) => [...indicador(codigo), "configuracion"] as const,
  comparacion: (codigo: string) => [...indicador(codigo), "comparacion"] as const,
  desgloseOpciones: (codigo: string) => [...indicador(codigo), "desglose", "opciones"] as const,
  desglose: (codigo: string, params: ParametrosDesglose) => [...indicador(codigo), "desglose", params] as const,
  estudiantesDesglose: (codigo: string, params: object) => [...indicador(codigo), "desglose", "estudiantes", params] as const,
  indicadoresApagados: [...all, "indicadores-apagados"] as const,
  corte: [...all, "corte"] as const,
} as const
