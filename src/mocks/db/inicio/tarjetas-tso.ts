/**
 * Catálogo del Profesional de trabajo social (H.1.TSO.1) con las cifras del prototipo navegable (corte
 * 04/12/2026). Solo lo de sus propios casos de la Ruta de Reintegración (Regla 1), más los 9 indicadores del
 * establecimiento en solo consulta. La serie de visitas solo rotula octubre (13) y septiembre (10): los meses
 * anteriores son verosímiles.
 */
import type { TarjetaRow } from "@/features/inicio/api/rows"
import { barras, cant, ficha, linea, lista, pct, tarjeta, verVista } from "@/mocks/db/inicio/helpers"
import { contexto, FILTROS_ESTABLECIMIENTO, INDICADORES_9 } from "@/mocks/db/inicio/comunes-establecimiento"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

const REINTEGRACION = "/app/gestion-estudiantil/reintegracion"

const ATENCION_TSO: TarjetaRow[] = [
  tarjeta({
    codigo: "GE_MIS_CASOS_VENCIDOS",
    titulo: "Mis casos de reintegración con acción o visita vencida",
    patron: "CIFRA_LISTA",
    ver: verVista(REINTEGRACION, "Ruta de Reintegración", { asignados: "MIOS", accion: "VENCIDA" }),
    cifras: [cant(3, null)],
    lista: lista(3, [
      { texto: "Caso 2026-014 · visita", detalle: "Vencida hace 2 días", fecha: "2026-12-02" },
      { texto: "Caso 2026-019 · acción", detalle: "Vencida hace 5 días", fecha: "2026-11-29" },
      { texto: "Caso 2026-023 · acción", detalle: "Vencida hace 6 días", fecha: "2026-11-28" },
    ]),
  }),
  tarjeta({
    codigo: "GE_CASOS_SIN_PRIMER_CONTACTO",
    titulo: "Casos nuevos asignados sin primer contacto",
    patron: "CIFRA_LISTA",
    ver: verVista(REINTEGRACION, "Ruta de Reintegración", { asignados: "MIOS", etapa: "SIN_CONTACTO" }),
    cifras: [cant(2, null)],
    lista: lista(2, [
      { texto: "Caso 2026-031", detalle: "Asignado hace 1 día", fecha: "2026-12-03" },
      { texto: "Caso 2026-033", detalle: "Asignado hace 2 días", fecha: "2026-12-02" },
    ]),
  }),
  tarjeta({
    codigo: "GE_CARACTERIZACION_POR_COMPLETAR",
    titulo: "Caracterización familiar y de vivienda por completar en mis casos",
    patron: "CIFRA_LISTA",
    ver: verVista(REINTEGRACION, "Ruta de Reintegración", { asignados: "MIOS", caracterizacion: "INCOMPLETA" }),
    cifras: [cant(2, null)],
    lista: lista(2, [
      { texto: "Caso 2026-014", detalle: "Falta vivienda" },
      { texto: "Caso 2026-022", detalle: "Falta caracterización familiar" },
    ]),
  }),
  tarjeta({
    codigo: "GE_ACTAS_RETIRO_POR_FIRMAR",
    titulo: "Actas de novedad de retiro por firmar",
    patron: "CIFRA",
    ver: verVista(REINTEGRACION, "Ruta de Reintegración", { acta: "POR_FIRMAR" }),
    cifras: [cant(4, "actas de novedad de retiro por firmar")],
  }),
]

const INDICADORES_TSO: TarjetaRow[] = [
  tarjeta({
    codigo: "GE_MIS_CASOS_ETAPA",
    titulo: "Mis casos por etapa",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Sus casos abiertos de la Ruta de Reintegración, por etapa.", "Sin juicio.", "Conteo de casos asignados abiertos por etapa."),
    ver: verVista(REINTEGRACION, "Ruta de Reintegración", { asignados: "MIOS" }),
    ampliar: true,
    cifras: [cant(14, "casos abiertos asignados, por etapa de la ruta")],
    grafica: barras(["Contacto", "Caracterización", "Plan de reintegración", "Seguimiento"], ["Casos"], [[3], [4], [2], [5]]),
  }),
  tarjeta({
    codigo: "GE_RESULTADO_CASOS_CERRADOS",
    titulo: "Resultado de mis casos cerrados",
    patron: "CIFRA_LINEA",
    ficha: ficha("Sus casos cerrados en los que el estudiante se reintegró.", "Más alto es mejor.", "Reintegrados ÷ casos cerrados × 100."),
    ver: verVista(REINTEGRACION, "Ruta de Reintegración", { asignados: "MIOS", estado: "CERRADO" }),
    cifras: [pct(73.3, "reintegrados 11 de 15 casos cerrados")],
  }),
  tarjeta({
    codigo: "GE_VISITAS_POR_MES",
    titulo: "Visitas realizadas por mes",
    patron: "CIFRA_TENDENCIA",
    ficha: ficha("Visitas que usted realizó en sus casos, por mes.", "Sin juicio.", "Conteo de visitas realizadas por mes."),
    ver: verVista(REINTEGRACION, "Ruta de Reintegración", { asignados: "MIOS" }),
    ampliar: true,
    cifras: [cant(13, "visitas realizadas en octubre · 3 más que en septiembre")],
    grafica: linea(["Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre"], ["Visitas"], [[8], [11], [7], [12], [10], [13]]),
  }),
]

export const ROL_TSO: RolInicioMock = {
  clave: "TSO",
  etiqueta: "Profesional de trabajo social",
  pantalla: "H.1.TSO.1",
  contexto: contexto({
    nombre: "Camilo",
    rol: "Profesional de trabajo social",
    ambito: "IE Central",
    filtros: { ...FILTROS_ESTABLECIMIENTO, nivel_educativo: null, grado_grupo: null },
  }),
  atencion: ATENCION_TSO,
  indicadores: [...INDICADORES_9, ...INDICADORES_TSO],
  nivelDesglose: "ESTABLECIMIENTO",
}
