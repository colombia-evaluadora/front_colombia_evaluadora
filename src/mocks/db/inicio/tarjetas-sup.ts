/**
 * Catálogo del Superadministrador (H.1.SUP.1, tablero técnico) con las cifras del prototipo navegable (corte
 * 04/12/2026). Son solo agregados de la instalación, con la Bitácora como fuente, sin datos de estudiantes ni de
 * evaluaciones (Administración del Sistema, Sección 4.5). Las series que el prototipo solo dibuja (meses, días)
 * llevan valores verosímiles que cuadran con las cifras que sí muestra.
 */
import type { ContextoRow, TarjetaRow } from "@/features/inicio/api/rows"
import { barras, cant, ficha, linea, lista, nivel, pct, tarjeta, verVista } from "@/mocks/db/inicio/helpers"
import { ESTABLECIMIENTOS_ENTIDAD } from "@/mocks/db/inicio/tarjetas-ate"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

const MESES = ["Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre"]
const FUNCIONARIOS = "/app/establecimiento-educativo/funcionarios"
const BITACORA = "/app/registro-de-actividad/bitacora"

/** Últimos 14 días con su fecha (DD/MM), como el eje que manda el back. */
const DIAS = Array.from({ length: 15 }, (_, i) => {
  const d = new Date(2026, 11, 4 - 14 + i)
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`
})
/** Exitosos y fallidos por día: suman 3.806 y 151 (96,2 %). */
const INICIOS_SESION = [
  [262, 11],
  [248, 9],
  [271, 12],
  [255, 10],
  [240, 8],
  [230, 7],
  [225, 6],
  [268, 13],
  [259, 11],
  [277, 12],
  [264, 10],
  [251, 9],
  [240, 8],
  [236, 7],
  [280, 18],
]

export const ATENCION_SUP: TarjetaRow[] = [
  tarjeta({
    codigo: "AS_CUENTAS_BLOQUEADAS",
    titulo: "Cuentas bloqueadas o sin segundo factor",
    patron: "CIFRA_LISTA",
    ver: verVista(BITACORA, "Bitácora", { modulo: "ADMINISTRACION", accion: ["ACCESO"] }),
    ampliar: true,
    cifras: [cant(7, null)],
    lista: lista(7, [
      { texto: "Cuenta bloqueada · IE Norte", detalle: "Hoy", fecha: "2026-12-04" },
      { texto: "Participante sin segundo factor · IE Sur", detalle: "Hace 2 días", fecha: "2026-12-02" },
      { texto: "Cuenta bloqueada · IE Central", detalle: "Hace 2 días", fecha: "2026-12-02" },
      { texto: "Superadministrador sin segundo factor · IE Los Pinos", detalle: "Hace 3 días", fecha: "2026-12-01" },
      { texto: "Cuenta bloqueada · IE San José", detalle: "Hace 4 días", fecha: "2026-11-30" },
    ]),
  }),
  tarjeta({
    codigo: "AS_VALORES_INACTIVOS_EN_USO",
    titulo: "Valores de lista o catálogos inactivos en uso",
    patron: "CIFRA",
    ver: verVista("/app/administracion/listas-valor", "Listas de valores", { estado: "INACTIVO_EN_USO" }),
    cifras: [cant(3, "valores de listas o catálogos inactivos que siguen en uso")],
  }),
  tarjeta({
    codigo: "AS_REGISTROS_VENCIDOS",
    titulo: "Registros vencidos por política de conservación",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/administracion/conservacion-datos", "Conservación de datos › Vencidos", { tab: "vencidos" }),
    ampliar: true,
    cifras: [cant(4, null)],
    lista: lista(4, [
      { texto: "Observador · IE Norte", detalle: "1.240 registros · 02/09/2026", fecha: "2026-09-02" },
      { texto: "Registro de asistencia · IE Sur", detalle: "8.912 registros · 14/09/2026", fecha: "2026-09-14" },
      { texto: "Mensajería · IE Central", detalle: "3.054 registros · 21/09/2026", fecha: "2026-09-21" },
      { texto: "Observador · IE San José", detalle: "412 registros · 30/09/2026", fecha: "2026-09-30" },
    ]),
  }),
  tarjeta({
    codigo: "ES_INFORMACION_PENDIENTE",
    titulo: "Información pendiente de los establecimientos",
    patron: "CIFRA_BARRAS",
    ver: verVista("/app/establecimiento-educativo/general", "Establecimientos"),
    ampliar: true,
    cifras: [cant(3, "establecimientos con información pendiente, de 15 en la instalación")],
    grafica: barras(
      [
        "Rector(a) y secretario(a)",
        "Sedes",
        "Períodos académicos",
        "Grados",
        "Grupos",
        "Plan de estudio y Áreas",
        "Asignaciones Académicas",
        "Criterios de promoción",
        "Criterios de evaluación",
        "Períodos de Evaluación",
        "Matrícula en todos los grupos",
      ],
      ["Establecimientos"],
      [[1], [2], [2], [0], [1], [1], [0], [1], [0], [0], [1]],
    ),
  }),
  tarjeta({
    codigo: "AS_ENLACE_CONTRASENA_VENCIDO",
    titulo: "Cuentas con el enlace de contraseña vencido",
    patron: "CIFRA_LISTA",
    ver: verVista(FUNCIONARIOS, "Funcionarios", { estado: "ENLACE_VENCIDO" }),
    ampliar: true,
    cifras: [cant(5, null)],
    lista: lista(5, [
      { texto: "Funcionario · IE Norte", detalle: "Hace 3 días", fecha: "2026-12-01" },
      { texto: "Funcionario · IE Sur", detalle: "Hace 4 días", fecha: "2026-11-30" },
      { texto: "Funcionario · IE Central", detalle: "Hace 6 días", fecha: "2026-11-28" },
      { texto: "Participante de procesos · IE Los Pinos", detalle: "Hace 9 días", fecha: "2026-11-25" },
      { texto: "Funcionario · IE San José", detalle: "Hace 12 días", fecha: "2026-11-22" },
    ]),
  }),
]

export const INDICADORES_SUP: TarjetaRow[] = [
  tarjeta({
    codigo: "AS_ESTABLECIMIENTOS_FUNCIONARIOS",
    titulo: "Establecimientos y funcionarios activos",
    patron: "CIFRA",
    ficha: ficha(
      "Establecimientos activos de la instalación y sus funcionarios activos.",
      "Sin juicio. Cada persona cuenta una sola vez, aunque tenga varios roles o Sedes.",
      "Conteo de establecimientos activos y de funcionarios activos.",
    ),
    ver: verVista("/app/establecimiento-educativo/general", "Establecimientos"),
    engranaje: { tipo: "COMPARACION", modo: "EDITAR" },
    cifras: [
      cant(12, "establecimientos activos"),
      {
        ...cant(684, "funcionarios activos"),
        variacion: { valor: 22, porcentaje: null, mostrar_como: "CANTIDAD", lectura: "SIN_JUICIO", base: "MES_ANTERIOR", texto: "22 más que en el mes anterior" },
      },
    ],
    variacion: { valor: 3, porcentaje: null, mostrar_como: "CANTIDAD", lectura: "SIN_JUICIO", base: "MES_ANTERIOR", texto: "3 más que en el mes anterior" },
  }),
  tarjeta({
    codigo: "AS_LICENCIA",
    titulo: "Licencia de la instalación",
    patron: "CIFRA",
    ficha: ficha(
      "Establecimientos utilizados frente al cupo de la licencia.",
      "Sin juicio: Alto = cupo casi agotado.",
      "Establecimientos utilizados ÷ cupo de la licencia × 100.",
    ),
    cifras: [pct(80.0, "establecimientos utilizados 12 de 15 del cupo · licencia vigente hasta el 30/06/2027")],
    nivel: nivel("Nivel de uso del cupo", "BAJO", "Alto = más cupo utilizado; no es bueno ni malo", "SIN_JUICIO", 90, 100),
  }),
  tarjeta({
    codigo: "AS_SOLICITUDES_AMPLIACION",
    titulo: "Solicitudes de ampliación del cupo en trámite",
    patron: "CIFRA",
    ficha: ficha("Solicitudes de ampliación del cupo de la licencia que siguen en trámite.", "Sin juicio.", "Conteo de solicitudes en trámite."),
    cifras: [cant(1, "solicitud de ampliación del cupo en trámite · enviada hace 3 días")],
  }),
  tarjeta({
    codigo: "AS_FUNCIONARIOS_POR_ROL",
    titulo: "Funcionarios por rol",
    patron: "CIFRA_BARRAS",
    ficha: ficha(
      "Funcionarios activos por rol.",
      "Sin juicio. Cada persona va en la barra de su rol de mayor alcance.",
      "Conteo de funcionarios activos de establecimientos activos.",
    ),
    ver: verVista(FUNCIONARIOS, "Funcionarios"),
    ampliar: true,
    cifras: [cant(684, "funcionarios activos, cada uno en su rol de mayor alcance")],
    grafica: barras(
      [
        "Responsable de enseñanza",
        "Supervisor de sede",
        "Gestor administrativo",
        "Profesional de orientación",
        "Administrador del establecimiento",
        "Profesional de trabajo social",
      ],
      ["Funcionarios"],
      [[580], [34], [22], [21], [18], [9]],
    ),
  }),
  tarjeta({
    codigo: "AS_TARJETAS_PROPIAS",
    titulo: "Tarjetas propias por estado",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Tarjetas propias del catálogo del Inicio, por estado.", "Sin juicio.", "Conteo de tarjetas propias."),
    ver: verVista("/app/administracion/tarjetas-inicio", "Tarjetas del Inicio"),
    ampliar: true,
    cifras: [cant(15, "tarjetas propias del catálogo")],
    grafica: barras(["Publicadas", "En borrador", "Archivadas"], ["Tarjetas"], [[9], [2], [4]]),
  }),
  tarjeta({
    codigo: "AS_BITACORA_INSTALACION",
    titulo: "Actividad de la bitácora por módulo",
    patron: "CIFRA_TENDENCIA",
    ficha: ficha("Eventos de la Bitácora de la instalación, por módulo y mes.", "Sin juicio.", "Conteo de eventos."),
    ver: verVista(BITACORA, "Bitácora", { vista: "resumen" }),
    ampliar: true,
    cifras: [cant(490, "eventos de la Bitácora en octubre · Cobertura 270, Gestión académica 220")],
    grafica: linea(MESES, ["Cobertura", "Gestión académica"], [
      [230, 190],
      [245, 200],
      [226, 205],
      [258, 198],
      [262, 214],
      [270, 220],
    ]),
  }),
  tarjeta({
    codigo: "AS_RESTAURACIONES",
    titulo: "Restauraciones de información por mes",
    patron: "CIFRA_TENDENCIA",
    ficha: ficha("Restauraciones de información hechas desde la Bitácora, por mes.", "Sin juicio.", "Conteo de restauraciones."),
    ver: verVista(BITACORA, "Bitácora › Restauración", { accion: ["RESTAURACION"] }),
    ampliar: true,
    cifras: [cant(8, "restauraciones de información en octubre · 4 más que en septiembre")],
    grafica: linea(MESES, ["Restauraciones"], [[3], [6], [2], [5], [4], [8]], "AREA"),
  }),
  tarjeta({
    codigo: "AS_INICIOS_SESION",
    titulo: "Inicios de sesión exitosos y fallidos por día",
    patron: "CIFRA_TENDENCIA",
    ficha: ficha("Intentos de inicio de sesión de los últimos 14 días.", "Más alto es mejor.", "Exitosos ÷ intentos × 100."),
    ver: verVista(BITACORA, "Bitácora › Administración del Sistema", { modulo: "ADMINISTRACION", accion: ["ACCESO"] }),
    ampliar: true,
    cifras: [pct(96.2, "inicios de sesión exitosos 3.806 de 3.957 en los últimos 14 días")],
    grafica: linea(DIAS, ["Exitosos", "Fallidos"], INICIOS_SESION),
  }),
  tarjeta({
    codigo: "AS_PERSONAS_CON_SESION",
    titulo: "Personas que iniciaron sesión en los últimos 30 días, por perfil",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Personas que iniciaron sesión al menos una vez en los últimos 30 días.", "Sin juicio.", "Conteo de personas distintas por perfil."),
    ver: verVista(BITACORA, "Bitácora › Administración del Sistema", { modulo: "ADMINISTRACION", accion: ["ACCESO"] }),
    ampliar: true,
    cifras: [cant(16880, "personas con sesión en los últimos 30 días")],
    grafica: barras(["Acudiente", "Estudiante", "Funcionario", "Participante de procesos"], ["Personas"], [[9120], [6870], [852], [38]]),
  }),
  tarjeta({
    codigo: "AS_SESIONES_ABIERTAS",
    titulo: "Sesiones abiertas ahora, por perfil",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Sesiones abiertas en este momento.", "Sin juicio.", "Conteo de sesiones abiertas por perfil."),
    ver: verVista(BITACORA, "Bitácora › Administración del Sistema", { modulo: "ADMINISTRACION", accion: ["ACCESO"] }),
    ampliar: true,
    cifras: [cant(412, "sesiones abiertas ahora")],
    grafica: barras(["Funcionario", "Acudiente", "Estudiante", "Participante de procesos"], ["Sesiones"], [[52], [210], [138], [12]]),
  }),
  tarjeta({
    codigo: "AS_EVENTOS_SEGURIDAD",
    titulo: "Eventos de seguridad por tipo",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Eventos de seguridad registrados en la Bitácora, por tipo.", "Sin juicio.", "Conteo de eventos de seguridad."),
    ver: verVista(BITACORA, "Bitácora", { modulo: "ADMINISTRACION", accion: ["ACCESO"] }),
    ampliar: true,
    cifras: [cant(17, "eventos de seguridad registrados")],
    grafica: barras(
      ["Cuentas bloqueadas", "Cierres de sesión forzados", "Cambios de contraseña", "Segundo factor restablecido"],
      ["Eventos"],
      [[5], [3], [7], [2]],
    ),
  }),
  tarjeta({
    codigo: "AS_SEGUNDO_FACTOR",
    titulo: "Cuentas de funcionarios con segundo factor activo",
    patron: "CIFRA_LINEA",
    ficha: ficha(
      "Cuentas de funcionarios que ya configuraron el segundo factor (para ellos es opcional).",
      "Más alto es mejor.",
      "Con segundo factor ÷ cuentas de funcionarios × 100.",
    ),
    ver: verVista(BITACORA, "Bitácora › Administración del Sistema", { modulo: "ADMINISTRACION", accion: ["ACCESO"] }),
    cifras: [pct(64.0, "con segundo factor 128 de 200 cuentas de funcionarios", "ANILLO")],
  }),
  tarjeta({
    codigo: "AS_DESCARGAS_INSTALACION",
    titulo: "Descargas y exportaciones por módulo",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Descargas y exportaciones hechas en la instalación, por módulo.", "Sin juicio.", "Conteo de descargas."),
    ver: verVista(BITACORA, "Bitácora", { vista: "resumen" }),
    ampliar: true,
    cifras: [cant(269, "descargas y exportaciones de la instalación")],
    grafica: barras(["Cobertura", "Gestión académica", "Gestión estudiantil"], ["Descargas"], [[142], [96], [31]]),
  }),
]

const CONTEXTO_SUP: ContextoRow = {
  nombre: "Daniel",
  rol: "Superadministrador",
  designaciones: [],
  ambito: "Toda la instalación",
  entorno_prueba: false,
  filtros: {
    establecimiento: ESTABLECIMIENTOS_ENTIDAD.map((nombre, i) => ({ id: i + 1, nombre })),
    sede: null,
    jornada: null,
    nivel_educativo: null,
    grado_grupo: null,
  },
  puede_personalizar: true,
  configuracion_inicio: null,
}

export const ROL_SUP: RolInicioMock = {
  clave: "SUP",
  etiqueta: "Superadministrador",
  pantalla: "H.1.SUP.1",
  contexto: CONTEXTO_SUP,
  atencion: ATENCION_SUP,
  indicadores: INDICADORES_SUP,
  nivelDesglose: "TERRITORIAL",
}
