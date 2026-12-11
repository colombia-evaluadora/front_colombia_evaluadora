/**
 * Catálogo del Gestor administrativo (H.1.GES.1) con las cifras del prototipo navegable (corte 04/12/2026): su
 * Inicio operativo de cobertura y admisión, más las tarjetas de cobertura y académicas agregadas del Administrador
 * del establecimiento (en solo consulta). La partición de reservados y disponibles por grado es verosímil: el
 * prototipo solo rotula los totales.
 * También el rol sin tarjetas propias (H.1.GES.1b): solo Accesos directos.
 */
import type { TarjetaRow } from "@/features/inicio/api/rows"
import { barras, cant, ficha, lista, nivel, pct, tarjeta, verVista } from "@/mocks/db/inicio/helpers"
import { contexto, deAdm, FILTROS_ESTABLECIMIENTO, INDICADORES_9 } from "@/mocks/db/inicio/comunes-establecimiento"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

const ATENCION_GES: TarjetaRow[] = [
  tarjeta({
    codigo: "CO_INSCRIPCIONES_RESERVAS",
    titulo: "Inscripciones y reservas por gestionar",
    patron: "CIFRA",
    ver: verVista("/app/cobertura/inscritos", "Inscripciones", { estado: "POR_GESTIONAR" }),
    cifras: [cant(48, "inscripciones y reservas por gestionar · plazo de la inscripción: 30/11/2026")],
  }),
  tarjeta({
    codigo: "CO_RESERVAS_POR_CONFIRMAR",
    titulo: "Reservas por confirmar",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/cobertura/inscritos", "Reservas de cupo", { estado: "POR_CONFIRMAR" }),
    ampliar: true,
    cifras: [cant(14, null)],
    lista: lista(14, [
      { texto: "Reserva de Luis Pérez · 9°", detalle: "Confirmar hasta 15/11", fecha: "2026-11-15" },
      { texto: "Reserva de Ana Ruiz · 6°", detalle: "Confirmar hasta 16/11", fecha: "2026-11-16" },
      { texto: "Reserva de Mateo Díaz · 7°", detalle: "Confirmar hasta 17/11", fecha: "2026-11-17" },
      { texto: "Reserva de Sara Gil · 8°", detalle: "Confirmar hasta 18/11", fecha: "2026-11-18" },
      { texto: "Reserva de Camila Rojas · 10°", detalle: "Confirmar hasta 19/11", fecha: "2026-11-19" },
    ]),
  }),
  tarjeta({
    codigo: "CO_TRASLADOS_EN_TRAMITE",
    titulo: "Traslados entrantes y salientes en trámite",
    patron: "CIFRA",
    ver: verVista("/app/cobertura/matricula", "Matrícula", { traslado: "EN_TRAMITE" }),
    cifras: [cant(7, "traslados entrantes y salientes en trámite")],
  }),
  deAdm("CO_CORRECCION_DATOS"),
  deAdm("CO_INSCRIPCIONES_PENDIENTES"),
  deAdm("GA_PERIODOS_POR_CERRAR"),
]

const GRADOS_RESERVA = ["Sexto", "Séptimo", "Octavo", "Noveno"]

const COBERTURA_GES: TarjetaRow[] = [
  tarjeta({
    codigo: "CO_INSCRIPCIONES_ESTADO",
    titulo: "Inscripciones por estado",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Inscripciones del período, por estado de la admisión.", "Sin juicio.", "Conteo de inscripciones por estado."),
    ver: verVista("/app/cobertura/inscritos", "Inscripciones"),
    ampliar: true,
    cifras: [cant(258, "inscripciones del período")],
    grafica: barras(["Pendientes", "Admitidas", "Rechazadas"], ["Inscripciones"], [[37], [212], [9]]),
  }),
  tarjeta({
    codigo: "CO_OCUPACION_RESERVAS_GRADO",
    titulo: "Ocupación de cupos y reservas por grado",
    patron: "CIFRA_BARRAS",
    ficha: ficha(
      "Cupos ocupados, reservados y disponibles de cada grado.",
      "Sin juicio: Alto = más cupos ocupados.",
      "Cupos ocupados ÷ cupos ofrecidos × 100.",
    ),
    ver: verVista("/app/cobertura/informes-reportes", "Informes de cobertura"),
    ampliar: true,
    engranaje: { tipo: "INDICADOR", modo: "CONSULTAR" },
    cifras: [pct(83.6, "ocupados 537 de 642 cupos")],
    grafica: barras(GRADOS_RESERVA, ["Ocupados", "Reservados", "Disponibles"], [
      [142, 14, 12],
      [138, 10, 14],
      [131, 12, 13],
      [126, 21, 9],
    ]),
    nivel: nivel("Nivel de ocupación", "MEDIO", "Alto = más cupos ocupados; no es bueno ni malo", "SIN_JUICIO", 70, 90),
  }),
  tarjeta({
    codigo: "CO_MATRICULA_TIPO",
    titulo: "Matrícula por tipo",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Estudiantes con matrícula Cursando, por tipo de matrícula.", "Sin juicio.", "Conteo de matrículas Cursando por tipo."),
    ver: verVista("/app/cobertura/matricula", "Matrícula"),
    ampliar: true,
    cifras: [cant(2050, "estudiantes matriculados")],
    grafica: barras(["Principal", "Complementaria"], ["Estudiantes"], [[1840], [210]]),
  }),
  tarjeta({
    codigo: "CO_CALIDAD_MATRICULA",
    titulo: "Calidad de la información de matrícula",
    patron: "CIFRA_BARRAS",
    ficha: ficha(
      "Matrículas que cumplen cada control de calidad de la información.",
      "Más alto es mejor.",
      "Promedio de los 4 controles (cumplen ÷ matrículas × 100).",
    ),
    ver: verVista("/app/cobertura/informes-reportes", "Informes de cobertura"),
    ampliar: true,
    cifras: [pct(94.0, "promedio de cumplimiento de los 4 controles")],
    grafica: barras(
      ["Datos de identidad completos", "Lengua materna registrada", "Internado registrado", "Sin posibles duplicados"],
      ["% de cumplimiento"],
      [[97], [88], [92], [99]],
    ),
  }),
  ...[
    "CO_MATRICULA_SEDE_JORNADA",
    "CO_OCUPACION_CUPOS",
    "CO_DESERCION",
    "GA_ASISTENCIA_ESTABLECIMIENTO",
    "GA_AUSENTISMO_SEDE_NIVEL",
    "GA_AUSENTISMO_CRONICO",
    "GA_RENDIMIENTO_SEDE_JORNADA_NIVEL",
    "GA_EFICIENCIA_DOCENTE",
    "GA_AVANCE_PLANEACION",
  ].map(deAdm),
]

export const ROL_GES: RolInicioMock = {
  clave: "GES",
  etiqueta: "Gestor administrativo",
  pantalla: "H.1.GES.1",
  contexto: contexto({
    nombre: "Jorge",
    rol: "Gestor administrativo",
    ambito: "IE Central",
    filtros: { ...FILTROS_ESTABLECIMIENTO, nivel_educativo: null, grado_grupo: null },
  }),
  atencion: ATENCION_GES,
  indicadores: [...INDICADORES_9, ...COBERTURA_GES],
  nivelDesglose: "ESTABLECIMIENTO",
}

/** Rol agregado después a la Lista de valores Rol, sin tarjetas asignadas: Avisos y Accesos directos. */
export const ROL_GES_SIN_TARJETAS: RolInicioMock = {
  clave: "GES_SIN_TARJETAS",
  etiqueta: "Rol sin tarjetas propias (Auxiliar de biblioteca)",
  pantalla: "H.1.GES.1b",
  contexto: contexto({ nombre: "Isabel", rol: "Auxiliar de biblioteca", ambito: "IE Central" }),
  atencion: [],
  indicadores: [],
  accesosDirectos: [
    { vista: "Comunicados institucionales", ruta: "/app/comunicaciones/comunicados", permiso: "Acceso" },
    { vista: "Mensajería interna", ruta: "/app/comunicaciones/chat", permiso: "Acceso y guardado" },
    { vista: "Funcionarios", ruta: "/app/establecimiento-educativo/funcionarios", permiso: "Acceso" },
  ],
  nivelDesglose: "ESTABLECIMIENTO",
}
