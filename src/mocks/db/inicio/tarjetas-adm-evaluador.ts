/**
 * Administrador del establecimiento evaluado y evaluador a la vez (H.1.ADM.1f): conserva todas las tarjetas de su
 * rol (con el engranaje que edita los umbrales) y suma las de sus dos funciones de Evaluación del desempeño. En
 * lugar de «Avance de la evaluación de desempeño» —que ve solo cuando no es el evaluador— salen sus tarjetas
 * personales (Guía, Sección 23; Regla 31).
 */
import { barras, ficha, lista, pct, tarjeta, verVista } from "@/mocks/db/inicio/helpers"
import { MI_EVALUACION, MI_NIVEL_PUNTAJE } from "@/mocks/db/inicio/comunes-establecimiento"
import { ROL_ADM } from "@/mocks/db/inicio/tarjetas-adm"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

const SEGUIMIENTOS_POR_ATENDER = tarjeta({
  codigo: "ED_SEGUIMIENTOS_POR_ATENDER",
  titulo: "Seguimientos, notificaciones y reposiciones por atender",
  ver: verVista("/app/evaluacion-desempeno/evaluaciones", "Evaluaciones"),
  patron: "CIFRA_LISTA",
  ampliar: true,
  cifras: [{ valor: 6, unidad: "CANTIDAD", texto: null, estilo: "GRANDE", mensaje: null }],
  lista: lista(6, [
    { texto: "Seguimiento · 3 evaluados", detalle: "Vence 20/11", fecha: "2026-11-20" },
    { texto: "Notificación · 1 evaluado", detalle: "Vence 28/11", fecha: "2026-11-28" },
    { texto: "Reposición · 1 evaluado", detalle: "Vence 02/12", fecha: "2026-12-02" },
    { texto: "Seguimiento · 2 evaluados", detalle: "Vence 05/12", fecha: "2026-12-05" },
    { texto: "Notificación · 2 evaluados", detalle: "Vence 09/12", fecha: "2026-12-09" },
  ]),
})

const EVALUACIONES_A_CARGO = tarjeta({
  codigo: "ED_EVALUACIONES_A_CARGO",
  titulo: "Evaluaciones a mi cargo por etapa",
  ver: verVista("/app/evaluacion-desempeno/evaluaciones", "Evaluaciones"),
  patron: "CIFRA_BARRAS",
  ficha: ficha(
    "Evaluaciones de desempeño a su cargo como evaluador, por etapa del ciclo.",
    "Más alto es mejor: más evaluaciones valoradas.",
    "Valoradas o notificadas ÷ evaluaciones a su cargo × 100.",
  ),
  ampliar: true,
  cifras: [pct(60.0, "valoradas 18 de 30 evaluaciones a su cargo", "ANILLO")],
  grafica: barras(["Planeación", "Seguimiento", "Valoración", "Notificada"], ["Evaluaciones"], [[6], [6], [9], [9]]),
})

export const ROL_ADM_EVALUADOR: RolInicioMock = {
  ...ROL_ADM,
  clave: "ADM_EVALUADOR",
  etiqueta: "Administrador del establecimiento · evaluado y evaluador",
  pantalla: "H.1.ADM.1f",
  contexto: { ...ROL_ADM.contexto, designaciones: ["rector evaluador"] },
  atencion: [...ROL_ADM.atencion, MI_EVALUACION, SEGUIMIENTOS_POR_ATENDER],
  indicadores: [...ROL_ADM.indicadores.filter((t) => t.codigo !== "ED_AVANCE_EVALUACION"), MI_NIVEL_PUNTAJE, EVALUACIONES_A_CARGO],
  // En H.1.ADM.1f «Convivencia en el tiempo» ya está en el Inicio: no llega como nueva.
  nuevas: [],
}
