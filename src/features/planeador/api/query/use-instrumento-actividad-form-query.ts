import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type {
  Actividad,
  Criterio,
  EscalaValoracion,
  InstrumentoPersonalizado,
  ListaCotejo,
  Nivel,
  Rubrica,
} from "@/features/planeador/api/types/actividad"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { TTL_OFFLINE, offlineMeta } from "@/lib/offline/query-meta"

/**
 * `GET /planeador/actividades/:id/instrumento` — el MISMO endpoint que ya
 * usa `use-instrumento-actividad-query.ts` (planilla, calificación), pero
 * mapeado a la forma que edita `EditarActividadForm`
 * (`rubrica`/`listaCotejo`/`escalaValoracion`/`instrumentoPersonalizado`) en
 * vez de a `InstrumentoActividad` (pensada solo para calificar: no modela
 * "OTRO" ni los campos completos de escala NUMÉRICA — `tipoEscala`,
 * `valorMin`/`valorMax`, `interpretacionRangos`).
 *
 * Row confirmada real (colección Postman `planeador-instrumentos-tipos-
 * completo`): `tipoEscala`/`tipoEvidencia`/`metodoValoracion` vienen como
 * CÓDIGO ("NUMERICA", "ENLACE", "LISTA_COTEJO", …), no como el id numérico
 * que pide el `PUT` — por eso el mapeo de vuelta es por código/nombre, no
 * por id.
 */
interface RawNivel {
  pk?: number
  etiqueta: string
  descripcion?: string | null
  ponderacion?: number | null
}

interface RawCriterio {
  pk?: number
  nombre: string
  descripcion?: string | null
  niveles: RawNivel[]
}

interface RawCotejoItem {
  pk?: number
  descripcion?: string | null
  ponderacion?: number | null
}

interface RawEscala {
  pk?: number
  /** El id numérico de `TLISTA_VALOR` (ej. 52016) — NO el código. Confirmado
   *  real: el código de texto viaja aparte, en `tipoEscalaValor`. Antes este
   *  campo se tipaba (y se comparaba) como si trajera "NUMERICA"/
   *  "CUALITATIVA" directo — nunca podía matchear un `number`, así que la
   *  escala se leía siempre como Cualitativa y perdía valorMin/valorMax/
   *  interpretacionRangos al reabrir la actividad, aunque el guardado
   *  hubiera sido correcto. */
  tipoEscala: number
  tipoEscalaValor: "NUMERICA" | "CUALITATIVA"
  tipoEscalaNombre?: string | null
  criteriosGenerales?: string | null
  valorMin?: number | null
  valorMax?: number | null
  interpretacionRangos?: string | null
  /** Solo la escala anterior (sin criterios); con `criterios` viene `[]`. */
  niveles?: RawNivel[]
  /** Escala por criterio (Reglas 40-42, `fn_actividad_escala_criterios_json`). */
  criterios?: RawEscalaCriterio[]
}

interface RawEscalaCriterio {
  pk?: number
  orden?: number
  nombre: string
  valorMin?: number | null
  valorMax?: number | null
  interpretacion?: string | null
  niveles?: RawNivel[]
}

interface RawOtro {
  pk?: number
  /** Id numérico de `TLISTA_VALOR` — mismo patrón que `RawEscala.tipoEscala`:
   *  el código de texto no viaja acá, solo en `tipoEvidenciaNombre` (que
   *  además ya es lo único que usa `tipoEvidenciaEsperadaDesdeNombre`, por
   *  eso este campo numérico nunca se leyó mal). */
  tipoEvidencia: number | null
  tipoEvidenciaNombre?: string | null
  /** Id numérico — el código real está en `metodoValoracionValor`, no acá.
   *  Confirmado real: `{metodoValoracion: 51983, metodoValoracionValor:
   *  "ESCALA_VALORACION", ...}`. */
  metodoValoracion: number | null
  metodoValoracionValor: "RUBRICA" | "LISTA_COTEJO" | "ESCALA_VALORACION" | null
  metodoValoracionNombre?: string | null
  definicion: RawCriterio[] | RawCotejoItem[] | RawEscala
}

type RawInstrumentoActividadRow =
  | { instrumento: null; definicion: null }
  | { instrumento: "RUBRICA"; definicion: RawCriterio[] }
  | { instrumento: "LISTA_COTEJO"; definicion: RawCotejoItem[] }
  | { instrumento: "ESCALA_VALORACION"; definicion: RawEscala }
  | { instrumento: "OTRO"; definicion: RawOtro }

/** `TIPO_EVIDENCIA_OTRO` de vuelta a los 4 valores del `<Select>` de
 *  "Tipo de evidencia esperada" — por `nombre`, mismo criterio de
 *  substring que `use-tipo-evidencia-otro-catalog.ts` para no depender de
 *  un código exacto sin confirmar. */
function tipoEvidenciaEsperadaDesdeNombre(nombre: string | null | undefined): string {
  if (!nombre) return ""
  const lower = nombre.toLowerCase()
  if (lower.includes("archivo")) return "Archivo"
  if (lower.includes("enlace")) return "Enlace"
  if (lower.includes("observaci")) return "Observación directa"
  if (lower.includes("registro")) return "Registro en campo"
  return ""
}

function metodoValoracionDesdeCodigo(
  codigo: RawOtro["metodoValoracionValor"],
): InstrumentoPersonalizado["metodoValoracion"] {
  if (codigo === "RUBRICA") return "Rúbrica"
  if (codigo === "LISTA_COTEJO") return "Lista de cotejo"
  if (codigo === "ESCALA_VALORACION") return "Escala de valoración"
  return ""
}

type SyntheticId = (pk: number | undefined) => number

/** Ids sintéticos NEGATIVOS para niveles/items/criterios sin `pk` confirmado
 *  en la captura real (el front los usa solo como `key` de lista, nunca
 *  para identificar algo del lado del servidor: `update-instrumento-actividad.ts`
 *  no lee `.id` al armar el body) — negativos para que nunca choquen con un
 *  `pk` real, que siempre es positivo, ni con los ids que genera el form
 *  para filas nuevas (`cryptoId()`, también positivos).
 *
 *  El contador vive en el closure de UNA conversión (`toInstrumentoActividadParaForm`),
 *  no en una variable de módulo: solo hace falta unicidad dentro de la
 *  definición que se carga en el form, y así no queda estado global que
 *  sobreviva entre tests o recargas en caliente. */
function createSyntheticId(): SyntheticId {
  let seed = -1
  return (pk) => pk ?? seed--
}

function nivelDesdeRaw(nivel: RawNivel, syntheticId: SyntheticId): Nivel {
  return {
    id: syntheticId(nivel.pk),
    nombre: nivel.etiqueta,
    descripcion: nivel.descripcion ?? "",
    ponderacion: nivel.ponderacion ?? undefined,
  }
}

/**
 * Inverso de `criterioABody` (`update-instrumento-actividad.ts`): el nivel
 * "Excelente" vuelve a separarse del array `niveles[]` a los campos propios
 * `criterio.excelente`/`excelentePonderacion` — es como el form los edita.
 */
function criterioDesdeRaw(criterio: RawCriterio, syntheticId: SyntheticId): Criterio {
  const excelente = criterio.niveles.find((n) => n.etiqueta === "Excelente")
  const resto = criterio.niveles.filter((n) => n.etiqueta !== "Excelente")
  return {
    id: syntheticId(criterio.pk),
    nombre: criterio.nombre,
    descripcion: criterio.descripcion ?? "",
    excelente: excelente?.descripcion ?? "",
    excelentePonderacion: excelente?.ponderacion ?? undefined,
    niveles: resto.map((nivel) => nivelDesdeRaw(nivel, syntheticId)),
    ponderacion: 0,
  }
}

function rubricaDesdeRaw(criterios: RawCriterio[], syntheticId: SyntheticId): Rubrica {
  return { id: 0, criterios: criterios.map((criterio) => criterioDesdeRaw(criterio, syntheticId)) }
}

function listaCotejoDesdeRaw(items: RawCotejoItem[], syntheticId: SyntheticId): ListaCotejo {
  return {
    id: 0,
    items: items.map((item) => ({
      id: syntheticId(item.pk),
      descripcion: item.descripcion ?? "",
      ponderacion: item.ponderacion ?? undefined,
    })),
  }
}

function escalaDesdeRaw(raw: RawEscala, syntheticId: SyntheticId): EscalaValoracion {
  // `tipoEscalaValor`, NO `tipoEscala` (ese es el id numérico de `TLISTA_VALOR`).
  const tipo = String(raw.tipoEscalaValor).trim().toUpperCase() === "NUMERICA" ? "Numérica" : "Cualitativa"
  const numerica = tipo === "Numérica"
  if (raw.criterios?.length) {
    return {
      id: 0,
      tipo,
      criterios: raw.criterios.map((c) => ({
        id: syntheticId(c.pk),
        nombre: c.nombre ?? "",
        valorMinimo: numerica ? (c.valorMin ?? undefined) : undefined,
        valorMaximo: numerica ? (c.valorMax ?? undefined) : undefined,
        interpretacion: c.interpretacion ?? "",
        niveles: numerica ? [] : (c.niveles ?? []).map((nivel) => nivelDesdeRaw(nivel, syntheticId)),
      })),
    }
  }
  // Escala anterior: un criterio por tramo de `criteriosGenerales`, cada uno con una
  // copia del juego de niveles/rango de toda la escala. Al guardar queda por criterio.
  const nombres = (raw.criteriosGenerales ?? "").split(",").map((n) => n.trim()).filter(Boolean)
  return {
    id: 0,
    tipo,
    criterios: (nombres.length > 0 ? nombres : [""]).map((nombre) => ({
      id: syntheticId(undefined),
      nombre,
      valorMinimo: numerica ? (raw.valorMin ?? undefined) : undefined,
      valorMaximo: numerica ? (raw.valorMax ?? undefined) : undefined,
      interpretacion: numerica ? (raw.interpretacionRangos ?? "") : "",
      niveles: numerica ? [] : (raw.niveles ?? []).map((nivel) => ({ ...nivelDesdeRaw(nivel, syntheticId), id: syntheticId(undefined) })),
    })),
  }
}

/** Campos del form que este endpoint puede completar — se aplican con
 *  `form.setFieldValue` uno por uno, nunca de punta a punta, para no pisar
 *  los otros campos ya cargados por el detalle real. */
export interface InstrumentoActividadParaForm {
  rubrica: Actividad["rubrica"]
  listaCotejo: Actividad["listaCotejo"]
  escalaValoracion: Actividad["escalaValoracion"]
  instrumentoPersonalizado: Actividad["instrumentoPersonalizado"]
}

function vacioParaForm(): InstrumentoActividadParaForm {
  return {
    rubrica: { id: 0, criterios: [] },
    listaCotejo: { id: 0, items: [] },
    escalaValoracion: {
      id: 0,
      tipo: "Numérica",
      criterios: [],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
  }
}

export function toInstrumentoActividadParaForm(row: RawInstrumentoActividadRow | undefined): InstrumentoActividadParaForm {
  const base = vacioParaForm()
  if (!row || row.instrumento == null) return base
  const syntheticId = createSyntheticId()

  // Defensivo más allá de lo que el tipo promete: el mock, por ejemplo,
  // responde `definicion: null` para "OTRO" (ver `instrumentoActividadDe` en
  // `mocks/db/planilla.ts` — todavía no lo modela) aunque el tipo real
  // documentado por Postman diga que siempre viene un objeto.
  if (row.instrumento === "RUBRICA") {
    return row.definicion ? { ...base, rubrica: rubricaDesdeRaw(row.definicion, syntheticId) } : base
  }
  if (row.instrumento === "LISTA_COTEJO") {
    return row.definicion ? { ...base, listaCotejo: listaCotejoDesdeRaw(row.definicion, syntheticId) } : base
  }
  if (row.instrumento === "ESCALA_VALORACION") {
    return row.definicion ? { ...base, escalaValoracion: escalaDesdeRaw(row.definicion, syntheticId) } : base
  }
  if ((row.instrumento as string) !== "OTRO") return base
  // "OTRO" delega en uno de los tres métodos (ver `InstrumentoPersonalizadoSection`):
  // la definición interna se carga en la MISMA sección (`rubrica`/
  // `listaCotejo`/`escalaValoracion`) que si fuera el instrumento directo.
  const otro = row.definicion
  if (!otro) return base
  const metodoValoracion = metodoValoracionDesdeCodigo(otro.metodoValoracionValor)
  const instrumentoPersonalizado: InstrumentoPersonalizado = {
    descripcion: "",
    tipoEvidenciaEsperada: tipoEvidenciaEsperadaDesdeNombre(otro.tipoEvidenciaNombre),
    metodoValoracion,
    requiereArchivo: false,
    requiereRespuestaTexto: false,
  }
  if (metodoValoracion === "Rúbrica") {
    return { ...base, instrumentoPersonalizado, rubrica: rubricaDesdeRaw(otro.definicion as RawCriterio[], syntheticId) }
  }
  if (metodoValoracion === "Lista de cotejo") {
    return {
      ...base,
      instrumentoPersonalizado,
      listaCotejo: listaCotejoDesdeRaw(otro.definicion as RawCotejoItem[], syntheticId),
    }
  }
  if (metodoValoracion === "Escala de valoración") {
    return {
      ...base,
      instrumentoPersonalizado,
      escalaValoracion: escalaDesdeRaw(otro.definicion as RawEscala, syntheticId),
    }
  }
  return { ...base, instrumentoPersonalizado }
}

export async function fetchInstrumentoActividadParaForm(actividadId: number): Promise<InstrumentoActividadParaForm> {
  const rows = await evalCol.getRows<RawInstrumentoActividadRow>(
    `/planeador/actividades/${actividadId}/instrumento`,
  )
  return toInstrumentoActividadParaForm(rows[0])
}

/**
 * Precarga la definición YA GUARDADA del instrumento (rúbrica/lista de
 * cotejo/escala/personalizado) al editar una actividad — el detalle real
 * (`GET .../actividades/:id`) no la trae, vive acá aparte (ver el
 * comentario de `tieneDefinicionInstrumento` en
 * `update-instrumento-actividad.ts`). `enabled` lo decide el caller: solo
 * tiene sentido con una actividad YA creada y evaluativa.
 */
export function useInstrumentoActividadFormQuery(actividadId: number | undefined, enabled: boolean) {
  return useQuery({
    meta: offlineMeta(TTL_OFFLINE.grupo),
    queryKey:
      actividadId != null
        ? planeadorKeys.actividad.instrumentoForm(actividadId)
        : planeadorKeys.actividad.instrumentoForm("none"),
    queryFn: () => fetchInstrumentoActividadParaForm(actividadId!),
    enabled: enabled && actividadId != null,
    staleTime: 1000 * 60,
  })
}
