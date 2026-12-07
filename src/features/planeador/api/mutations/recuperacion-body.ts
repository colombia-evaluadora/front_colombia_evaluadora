import { fetchSelectCategory } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import { findCatalogId } from "@/features/establishment/academic-period/api/query/resolve-catalog-id"
import { fetchRecuperacionConfig } from "@/features/planeador/api/query/use-configuracion-actividad-query"
import type { Actividad } from "@/features/planeador/api/types/actividad"

type RecuperacionCampos = Pick<
  Actividad,
  | "recuperacionDestino"
  | "recuperacionActividadId"
  | "recuperacionPeriodoNivelarId"
  | "grupoId"
  | "asignaturaId"
>

/**
 * Arma `BODY.RECUPERACION` de `POST`/`PUT /planeador/actividades` como STRING
 * JSON, igual que `MATERIALES`/`ADAPTACIONES`/`DEFINICION`: el motor de queries
 * APLANA los objetos del body y el `CAST(:BODY.RECUPERACION AS JSONB)` llegaría `NULL`.
 *
 * `destino`/`tipoAplicacion`/`tipoCalculo` son `pk_lista_valor`, no el código `valor` que
 * maneja el form (los pk difieren entre entornos): se resuelven acá, justo antes de guardar.
 *
 * - **Nivelación de período (`PERIODO`):** solo `destino` y `fkTperiodoEvaluacion`; el backend
 *   toma Modo de cálculo y % de los Criterios de evaluación (Reglas 32 y 33).
 * - **Refuerzo (`ACTIVIDAD`) y Habilitación (`NOTA_FINAL`):** el formulario no pregunta cómo
 *   se aplica la nota (Regla 33: sale de los Criterios de evaluación). `tipoAplicacion` no se
 *   envía: el backend lo deriva del Modo de cálculo.
 */
export async function toRecuperacionBody(data: RecuperacionCampos): Promise<string> {
  const destinos = await fetchSelectCategory("DESTINO_RECUPERACION")
  const destino = findCatalogId(destinos, data.recuperacionDestino, { match: "valor" })
  if (destino == null) {
    throw new Error("No se pudo resolver la configuración de la recuperación. Recargue la página e intente de nuevo.")
  }
  if (data.recuperacionDestino === "PERIODO") {
    return JSON.stringify({ destino, fkTperiodoEvaluacion: data.recuperacionPeriodoNivelarId })
  }

  const [calculos, config] = await Promise.all([
    fetchSelectCategory("TIPO_CALCULO_RECUPERACION"),
    data.grupoId != null && data.asignaturaId != null
      ? fetchRecuperacionConfig({ grupoId: data.grupoId, asignaturaId: data.asignaturaId })
      : undefined,
  ])
  const modo = config?.modoCalculo
  const pondera = modo?.modo === "PONDERAR" && modo.porcentajeRecuperacion != null
  return JSON.stringify({
    destino,
    fkActividadRecuperar: data.recuperacionDestino === "ACTIVIDAD" ? data.recuperacionActividadId : undefined,
    tipoCalculo: pondera ? findCatalogId(calculos, "PONDERADO", { match: "valor" }) : undefined,
    valorPonderacion: pondera ? modo?.porcentajeRecuperacion : undefined,
  })
}

/**
 * Inverso para el detalle: `fn_actividad_buscar_por_pk` devuelve en
 * `recuperacion` los `pk_lista_valor` guardados, y el form trabaja con el
 * código `valor`. Acepta también un `valor` ya resuelto (mock / respuestas
 * que algún día lo traigan) y lo deja igual.
 */
export function recuperacionValorDesdePk(
  catalogo: readonly { pk: number; valor: string }[],
  raw: number | string | null | undefined,
): string {
  if (raw == null || raw === "") return ""
  const pk = Number(raw)
  if (Number.isNaN(pk)) return String(raw)
  return catalogo.find((opcion) => opcion.pk === pk)?.valor ?? ""
}
