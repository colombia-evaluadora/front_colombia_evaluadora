import { formatoDecimal } from "@/features/academic-management/commons/utils/numeros"

interface Nivel {
  etiqueta?: string | null
  descripcion?: string | null
  ponderacion?: number | null
}

/** `ficha.evaluacion.definicion` del reporte: la de `fn_actividad_instrumento_obtener_interno`. */
export interface DefinicionInstrumento {
  tipo?: string | null
  items?:
    | { descripcion?: string | null; ponderacion?: number | null }[]
    | {
        criteriosGenerales?: string | null
        valorMin?: number | null
        valorMax?: number | null
        interpretacionRangos?: string | null
        niveles?: Nivel[] | null
        criterios?: { nombre?: string | null; descripcion?: string | null }[] | null
      }
    | null
}

const texto = (...partes: (string | null | undefined | false)[]) => partes.filter(Boolean).join(" · ")

/** Lista de cotejo y Escala de valoración de la ficha (la Rúbrica tiene su propio detalle). */
export function DetalleInstrumento({ definicion }: { definicion: DefinicionInstrumento | null | undefined }) {
  const items = definicion?.items
  if (!items || definicion.tipo === "RUBRICA") return null
  if (Array.isArray(items)) {
    return (
      <ul className="text-sm">
        {items.map((i, n) => (
          <li key={`${n}-${i.descripcion ?? ""}`}>
            ☐ {texto(i.descripcion, i.ponderacion != null && `${formatoDecimal(i.ponderacion)} %`)}
          </li>
        ))}
      </ul>
    )
  }
  return (
    <div className="text-sm">
      {items.criteriosGenerales && <p>{items.criteriosGenerales}</p>}
      {items.valorMin != null && items.valorMax != null && (
        <p>{`Escala de ${formatoDecimal(items.valorMin)} a ${formatoDecimal(items.valorMax)}`}</p>
      )}
      {items.interpretacionRangos && <p>{items.interpretacionRangos}</p>}
      {(items.criterios ?? []).map((c, n) => (
        <p key={`c-${n}`}>{texto(c.nombre, c.descripcion)}</p>
      ))}
      {(items.niveles ?? []).map((l, n) => (
        <p key={`n-${n}`} className="pl-4 text-xs">
          {texto(l.etiqueta, l.ponderacion != null && `${formatoDecimal(l.ponderacion)} %`, l.descripcion)}
        </p>
      ))}
    </div>
  )
}
