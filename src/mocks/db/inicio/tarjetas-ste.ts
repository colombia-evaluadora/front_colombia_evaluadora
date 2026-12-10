/**
 * Catálogo del Supervisor territorial (H.1.STE.1): el mismo Inicio del Administrador territorial, sobre sus
 * establecimientos a cargo y de solo consulta. No ve proyecciones por aprobar, solicitudes de retiro ni el ciclo de
 * rectores (no los decide); los engranajes abren «Ver configuración». El prototipo repite las cifras del
 * Administrador territorial, y así quedan aquí.
 */
import type { ContextoRow, TarjetaRow } from "@/features/inicio/api/rows"
import { DEMANDA_ATE, INDICADORES_ATE, indicadoresSinDatos } from "@/mocks/db/inicio/tarjetas-ate"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

/** El engranaje pasa a solo consulta (H.1.IND.CNF.2 y letras, H.1.CMP.3). */
const soloConsulta = (t: TarjetaRow): TarjetaRow => (t.engranaje ? { ...t, engranaje: { ...t.engranaje, modo: "CONSULTAR" } } : t)

const ATENCION_STE: TarjetaRow[] = DEMANDA_ATE.map(soloConsulta)
const INDICADORES_STE: TarjetaRow[] = INDICADORES_ATE.map(soloConsulta)

const CONTEXTO_STE: ContextoRow = {
  nombre: "Rodrigo",
  rol: "Supervisor territorial",
  designaciones: [],
  ambito: "3 establecimientos a cargo",
  entorno_prueba: false,
  filtros: {
    // Los de sus establecimientos a cargo; el valor inicial es «Todos a cargo».
    establecimiento: [
      { id: 1, nombre: "IE Central" },
      { id: 3, nombre: "IE San José" },
      { id: 5, nombre: "IE Sur" },
    ],
    sede: null,
    jornada: null,
    nivel_educativo: [
      { id: 1, nombre: "Preescolar" },
      { id: 2, nombre: "Básica primaria" },
      { id: 3, nombre: "Básica secundaria" },
      { id: 4, nombre: "Media" },
    ],
    grado_grupo: null,
  },
  puede_personalizar: true,
  configuracion_inicio: { indicadores_apagados: "CONSULTAR", corte: "CONSULTAR" },
}

export const ROL_STE: RolInicioMock = {
  clave: "STE",
  etiqueta: "Supervisor territorial",
  pantalla: "H.1.STE.1",
  contexto: CONTEXTO_STE,
  atencion: ATENCION_STE,
  indicadores: INDICADORES_STE,
  nivelDesglose: "TERRITORIAL",
}

/** H.1.STE.1b: los mismos estados vacíos, sin el botón de carga del SIMAT. */
export const ROL_STE_SIN_DATOS: RolInicioMock = {
  ...ROL_STE,
  clave: "STE_SIN_DATOS",
  etiqueta: "Supervisor territorial · indicadores sin datos",
  pantalla: "H.1.STE.1b",
  indicadores: indicadoresSinDatos(INDICADORES_STE, false),
}
