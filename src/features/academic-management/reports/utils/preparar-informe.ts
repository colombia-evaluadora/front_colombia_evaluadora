import { PERIODO_FINAL_ID, type FilaInforme } from "@/features/academic-management/reports/api/types"
import type { EstudianteBoletin } from "@/features/academic-management/reports/components/dialogs/dialog-export-informe"
import { etiquetaPeriodo } from "@/features/academic-management/reports/utils/agrupar-filas"
import { celdaConsolidable } from "@/features/academic-management/reports/utils/celda-consolidable"
import { resolverObjetivos, type MarcasPeriodo } from "@/features/academic-management/reports/utils/periodos-marcados"

export interface LoteGuardar {
  periodoId: number
  matriculas: number[]
}

interface SeleccionInforme {
  /** Datos sin filtrar: un seleccionado oculto por el buscador igual se incluye. */
  datos: FilaInforme[]
  seleccion: Set<number>
  marcas: MarcasPeriodo
}

const filaDe = (datos: FilaInforme[], matriculaId: number, periodoId: number) =>
  datos.find((f) => f.matriculaId === matriculaId && f.periodoId === periodoId)

/** Por período, solo matrículas consolidables; nunca período cerrado ni Final (-1). */
export function lotesParaGuardar({
  datos,
  seleccion,
  marcas,
  periodosReales,
  periodosCerrados,
}: SeleccionInforme & { periodosReales: number[]; periodosCerrados: number[] }): LoteGuardar[] {
  const { objetivos } = resolverObjetivos(datos, seleccion, marcas, "todos")
  return periodosReales
    .filter((periodoId) => !periodosCerrados.includes(periodoId))
    .map((periodoId) => ({
      periodoId,
      matriculas: objetivos
        .filter((o) => o.periodoId === periodoId)
        .map((o) => o.matriculaId)
        .filter((matriculaId) => {
          const fila = filaDe(datos, matriculaId, periodoId)
          return fila?.asignaturas.some((a) => celdaConsolidable(fila, a, periodosCerrados)) ?? false
        }),
    }))
    .filter((lote) => lote.matriculas.length > 0)
}

export interface BoletinPreparado {
  estudiantes: EstudianteBoletin[]
  listo: boolean
  motivoNoListo: string | null
}

/** Boletín: un estudiante en un período; con varios hay que marcarlo. */
export function prepararBoletin({ datos, seleccion, marcas }: SeleccionInforme): BoletinPreparado {
  const { objetivos, sinPeriodo } = resolverObjetivos(datos, seleccion, marcas, "unico", true)
  const estudiantes = objetivos.flatMap((o): EstudianteBoletin[] => {
    const fila = filaDe(datos, o.matriculaId, o.periodoId)
    if (!fila) return []
    return [
      {
        matriculaId: fila.matriculaId,
        nombre: fila.nombreCompleto,
        periodoId: fila.periodoId,
        periodoEtiqueta: etiquetaPeriodo(fila),
        sinConsolidar: !fila.consolidado,
      },
    ]
  })
  const nombres = sinPeriodo
    .slice(0, 5)
    .map((id) => datos.find((f) => f.matriculaId === id)?.nombreCompleto ?? String(id))
  const resto = sinPeriodo.length - nombres.length
  return {
    estudiantes,
    listo: estudiantes.length > 0 && sinPeriodo.length === 0,
    motivoNoListo:
      sinPeriodo.length > 0
        ? `Hay varios períodos a la vista: marca en la columna Pe el período del boletín de ${nombres.join(", ")}${resto > 0 ? ` y ${resto} más` : ""}.`
        : null,
  }
}

export function etiquetaFiltrosInforme(params: {
  grupoEtiqueta: string | undefined
  periodos: number[]
  nombrePeriodo: (id: number) => string
  busqueda: string
}): string {
  const partes: string[] = []
  if (params.grupoEtiqueta) partes.push(`Grupo: ${params.grupoEtiqueta}`)
  const nombres = params.periodos.map((id) => (id === PERIODO_FINAL_ID ? "Final" : params.nombrePeriodo(id)))
  if (nombres.length > 0) partes.push(`Períodos: ${nombres.join(", ")}`)
  if (params.busqueda.trim()) partes.push(`Búsqueda: ${params.busqueda.trim()}`)
  return partes.join("   ·   ")
}
