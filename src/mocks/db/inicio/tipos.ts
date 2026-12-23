import type { ContextoRow, TarjetaRow } from "@/features/inicio/api/rows"

/**
 * Un Inicio de rol (o de una variante: evaluado, evaluador, sin datos…) en los mocks. El selector «Ver como» de la
 * página (solo con mocks) elige cuál responde el mock; las cifras salen del prototipo navegable.
 */
export interface RolInicioMock {
  /** Clave del selector: `ADM`, `ATE`, `RES_EVALUADO`… */
  clave: string
  /** Texto del selector «Ver como». */
  etiqueta: string
  /** Pantalla del prototipo que reproduce (`H.1.ATE.1`). */
  pantalla: string
  contexto: ContextoRow
  /** Requiere su atención, en su orden de origen (fijas). */
  atencion: TarjetaRow[]
  /** Indicadores y gráficas, en su orden de origen (quitables). */
  indicadores: TarjetaRow[]
  /** Códigos de tarjetas nuevas sin activar (Regla 50): arrancan ocultas, con la marca Nueva. */
  nuevas?: string[]
  /** Rol sin tarjetas propias (H.1.GES.1b): Accesos directos en lugar de las dos zonas. */
  accesosDirectos?: { vista: string; ruta: string; permiso: string }[]
  /** El rol edita el plazo de los indicadores territoriales (Administrador territorial). */
  editaPlazos?: boolean
  /** Desglose territorial (por Establecimiento u Oferente) o del establecimiento (por Sede y Jornada). */
  nivelDesglose?: "TERRITORIAL" | "ESTABLECIMIENTO"
  /** Portal del acudiente: sus estudiantes a cargo; los `indicadores` se repiten por cada uno. */
  estudiantes?: { matricula_id: number; nombre: string; grado_grupo: string }[]
  /** Portal del acudiente: la tarjeta compacta de cada estudiante (4 o más a cargo), por matrícula. */
  resumenes?: Record<number, TarjetaRow>
  /** Ver ↗ hacia vistas del portal que aún no existen (se construyen por subsección). */
  rutasPendientes?: string[]
}
