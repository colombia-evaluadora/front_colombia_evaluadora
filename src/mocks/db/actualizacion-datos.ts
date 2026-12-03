// Actualización de datos (Sección 2.19), en snake_case como lo mandaría el back
// (tarea 30 de pendientes-back.md). Como C.6.CFG.1: ventana abierta en febrero,
// todo marcado para el acudiente salvo la información laboral, y el estudiante
// solo con su teléfono. Dos solicitudes Pendientes (C.6.SOL.1) y dos decididas.

const D_EST = "Domicilio del estudiante (2.3)"
const D_ACU = "Domicilio del acudiente (2.11)"
const LAB = "Información laboral del acudiente (2.13)"

interface CampoRow {
  codigo: string
  nombre: string
  bloque: string
  acudiente: boolean | null
  estudiante: boolean | null
}

const config = {
  activo: true,
  fecha_inicio: "2028-02-01" as string | null,
  fecha_cierre: "2028-02-28" as string | null,
  campos: [
    { codigo: "DIRECCION_ESTUDIANTE", nombre: "Dirección del estudiante", bloque: D_EST, acudiente: true, estudiante: null },
    { codigo: "BARRIO_ESTUDIANTE", nombre: "Barrio del estudiante", bloque: D_EST, acudiente: true, estudiante: null },
    { codigo: "UBICACION_DOMICILIO", nombre: "Ubicación del domicilio", bloque: D_EST, acudiente: true, estudiante: null },
    { codigo: "MUNICIPIO_ESTUDIANTE", nombre: "Lugar de residencia estudiante (municipio)", bloque: D_EST, acudiente: true, estudiante: null },
    { codigo: "TELEFONO_ESTUDIANTE", nombre: "Teléfono de estudiante", bloque: "Teléfono de estudiante (2.4)", acudiente: true, estudiante: true },
    { codigo: "DIRECCION_ACUDIENTE", nombre: "Dirección de acudiente", bloque: D_ACU, acudiente: true, estudiante: null },
    { codigo: "MUNICIPIO_ACUDIENTE", nombre: "Lugar de residencia acudiente (municipio)", bloque: D_ACU, acudiente: true, estudiante: null },
    { codigo: "TELEFONO_ACUDIENTE", nombre: "Teléfono de acudiente", bloque: "Teléfono de acudiente (2.12)", acudiente: true, estudiante: null },
    { codigo: "PROFESION_ACUDIENTE", nombre: "Profesión acudiente", bloque: LAB, acudiente: false, estudiante: null },
    { codigo: "ENTIDAD_NOMBRE", nombre: "Nombre de la entidad acudiente", bloque: LAB, acudiente: false, estudiante: null },
    { codigo: "ENTIDAD_DIRECCION", nombre: "Dirección de la entidad acudiente", bloque: LAB, acudiente: false, estudiante: null },
    { codigo: "ENTIDAD_TELEFONO", nombre: "Teléfono de la entidad acudiente", bloque: LAB, acudiente: false, estudiante: null },
    { codigo: "ENTIDAD_CARGO", nombre: "Cargo entidad acudiente", bloque: LAB, acudiente: false, estudiante: null },
  ] as CampoRow[],
}

export const configuracionActualizacion = () => structuredClone(config)

export function guardarConfiguracion(b: {
  ACTIVO: "S" | "N"
  FECHA_INICIO: string | null
  FECHA_CIERRE: string | null
  CAMPOS: { CODIGO: string; ACUDIENTE: "S" | "N"; ESTUDIANTE: "S" | "N" }[]
}): string | null {
  if (b.FECHA_INICIO && b.FECHA_CIERRE && b.FECHA_CIERRE < b.FECHA_INICIO) return "La fecha de cierre no puede ser anterior a la fecha de inicio."
  config.activo = b.ACTIVO === "S"
  config.fecha_inicio = b.FECHA_INICIO
  config.fecha_cierre = b.FECHA_CIERRE
  for (const c of b.CAMPOS) {
    const f = config.campos.find((x) => x.codigo === c.CODIGO)
    if (!f) return `El campo ${c.CODIGO} no es configurable.`
    // Un perfil que no admite el campo no se puede marcar.
    if (f.acudiente !== null) f.acudiente = c.ACUDIENTE === "S"
    if (f.estudiante !== null) f.estudiante = c.ESTUDIANTE === "S"
    else if (c.ESTUDIANTE === "S") return `El estudiante no puede actualizar ${f.nombre}.`
  }
  return null
}

type Estado = "PENDIENTE" | "APROBADA" | "RECHAZADA"

const solicitudes = [
  {
    solicitud_id: 1,
    solicitante: "Rosa Rojas Díaz",
    estudiante: "Sara Gil Moreno",
    dato: "Segundo apellido",
    valor_actual: "Moreno",
    valor_solicitado: "Morales",
    fecha: "2028-02-14",
    estado: "PENDIENTE" as Estado,
    motivo: "En el registro civil aparece Morales; hubo un error al matricularla.",
    soporte_id: 9001,
    motivo_decision: null as string | null,
    decidido_por: null as string | null,
    fecha_decision: null as string | null,
  },
  {
    solicitud_id: 2,
    solicitante: "Pedro Gil Ruiz",
    estudiante: "Luis Gil Moreno",
    dato: "Primer nombre",
    valor_actual: "Luis",
    valor_solicitado: "Luís",
    fecha: "2028-02-15",
    estado: "PENDIENTE" as Estado,
    motivo: "El documento de identidad lleva tilde en el nombre.",
    soporte_id: 9002,
    motivo_decision: null,
    decidido_por: null,
    fecha_decision: null,
  },
  {
    solicitud_id: 3,
    solicitante: "Marta Peña Ortiz",
    estudiante: "Camilo Peña Ortiz",
    dato: "Fecha de nacimiento",
    valor_actual: "03/05/2014",
    valor_solicitado: "05/03/2014",
    fecha: "2028-02-03",
    estado: "APROBADA" as Estado,
    motivo: "Se invirtieron el día y el mes al registrarlo.",
    soporte_id: 9003,
    motivo_decision: null,
    decidido_por: "Juan Ramírez",
    fecha_decision: "2028-02-04",
  },
  {
    solicitud_id: 4,
    solicitante: "Andrés Mora Vega",
    estudiante: "Valentina Mora Ríos",
    dato: "Número de documento",
    valor_actual: "1098765432",
    valor_solicitado: "1098765423",
    fecha: "2028-02-05",
    estado: "RECHAZADA" as Estado,
    motivo: "El número quedó con dos dígitos cambiados.",
    soporte_id: 9004,
    motivo_decision: "El soporte adjunto no es legible; envíe de nuevo el documento escaneado.",
    decidido_por: "Juan Ramírez",
    fecha_decision: "2028-02-06",
  },
]

const sinTildes = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

export function listarSolicitudes(b: { SEARCH: string | null; ESTADO: Estado | null; PAGE_INDEX: number; PAGE_SIZE: number }) {
  const q = b.SEARCH ? sinTildes(b.SEARCH) : ""
  const filtradas = solicitudes
    .filter((s) => !b.ESTADO || s.estado === b.ESTADO)
    .filter((s) => !q || sinTildes(`${s.solicitante} ${s.estudiante}`).includes(q))
    .sort((a, c) => a.fecha.localeCompare(c.fecha))
  return filtradas
    .slice(b.PAGE_INDEX * b.PAGE_SIZE, (b.PAGE_INDEX + 1) * b.PAGE_SIZE)
    .map((s) => ({ ...s, total_count: filtradas.length }))
}

const hoy = () => new Date().toISOString().slice(0, 10)

function pendiente(id: number) {
  const s = solicitudes.find((x) => x.solicitud_id === id)
  if (!s) return { error: "La solicitud no existe." }
  if (s.estado !== "PENDIENTE") return { error: "La solicitud ya fue decidida." }
  return { s }
}

export function aprobarSolicitud(id: number): string | null {
  const { s, error } = pendiente(id)
  if (!s) return error
  s.estado = "APROBADA"
  s.decidido_por = "Usuario actual"
  s.fecha_decision = hoy()
  return null
}

export function rechazarSolicitud(id: number, motivo: string): string | null {
  const { s, error } = pendiente(id)
  if (!s) return error
  const m = motivo.trim()
  if (m.length < 10 || m.length > 500) return "El motivo debe tener entre 10 y 500 caracteres."
  s.estado = "RECHAZADA"
  s.motivo_decision = m
  s.decidido_por = "Usuario actual"
  s.fecha_decision = hoy()
  return null
}

// ── Mi cuenta › Actualizar mis datos (W.18.DAT.2) ────────────────────────────────────────────────────────
// Rosa Rojas Díaz, acudiente de Sara (con la corrección del segundo apellido Pendiente, solicitud 1) y de
// Tomás. La ventana y los campos salen de la Configuración de arriba: al cambiarla en Cobertura › Actualización
// de datos, cambia lo que ve el acudiente.

const ACUDIENTE = "Rosa Rojas Díaz"
const UBICACIONES = [
  { value: "URBANA", label: "Urbana" },
  { value: "RURAL", label: "Rural" },
]
const MUNICIPIOS = [
  { value: "68001", label: "Bucaramanga (Santander)" },
  { value: "68276", label: "Floridablanca (Santander)" },
  { value: "68307", label: "Girón (Santander)" },
  { value: "68547", label: "Piedecuesta (Santander)" },
]
const TIPOS_DOCUMENTO = [
  { value: "RC", label: "Registro civil" },
  { value: "TI", label: "Tarjeta de identidad" },
  { value: "CC", label: "Cédula de ciudadanía" },
]
const GENEROS = [
  { value: "F", label: "Femenino" },
  { value: "M", label: "Masculino" },
]
const OPCIONES: Record<string, { value: string; label: string }[]> = {
  UBICACION_DOMICILIO: UBICACIONES,
  MUNICIPIO_ESTUDIANTE: MUNICIPIOS,
  MUNICIPIO_ACUDIENTE: MUNICIPIOS,
  TIPO_DOCUMENTO: TIPOS_DOCUMENTO,
  MUNICIPIO_NACIMIENTO: MUNICIPIOS,
  GENERO: GENEROS,
}
const TELEFONOS = new Set(["TELEFONO_ESTUDIANTE", "TELEFONO_ACUDIENTE", "ENTIDAD_TELEFONO"])
const tipoDe = (codigo: string) =>
  OPCIONES[codigo] ? "LISTA" : TELEFONOS.has(codigo) ? "TELEFONO" : codigo === "FECHA_NACIMIENTO" ? "FECHA" : "TEXTO"

const IDENTIDAD: [string, string][] = [
  ["TIPO_DOCUMENTO", "Tipo de documento"],
  ["IDENTIFICACION", "Número de documento"],
  ["PRIMER_NOMBRE", "Primer nombre"],
  ["SEGUNDO_NOMBRE", "Segundo nombre"],
  ["PRIMER_APELLIDO", "Primer apellido"],
  ["SEGUNDO_APELLIDO", "Segundo apellido"],
  ["FECHA_NACIMIENTO", "Fecha de nacimiento"],
  ["MUNICIPIO_NACIMIENTO", "Municipio de nacimiento"],
  ["GENERO", "Género"],
]

const DATOS_ACUDIENTE = {
  DIRECCION_ACUDIENTE: "Calle 45 # 12-30",
  MUNICIPIO_ACUDIENTE: "68001",
  TELEFONO_ACUDIENTE: "3157778899",
  PROFESION_ACUDIENTE: "Contadora",
  ENTIDAD_NOMBRE: "Cooperativa del Oriente",
  ENTIDAD_DIRECCION: "Carrera 27 # 36-14",
  ENTIDAD_TELEFONO: "6076345566",
  ENTIDAD_CARGO: "Auxiliar contable",
}

const hijos = [
  {
    matricula: 501,
    nombre: "Sara Gil Moreno",
    grupo: "7°B",
    valores: {
      DIRECCION_ESTUDIANTE: "Calle 45 # 12-30",
      BARRIO_ESTUDIANTE: "La Concordia",
      UBICACION_DOMICILIO: "URBANA",
      MUNICIPIO_ESTUDIANTE: "68001",
      TELEFONO_ESTUDIANTE: "3105551234",
      ...DATOS_ACUDIENTE,
    } as Record<string, string>,
    identidad: {
      TIPO_DOCUMENTO: "TI",
      IDENTIFICACION: "1098123456",
      PRIMER_NOMBRE: "Sara",
      SEGUNDO_NOMBRE: "",
      PRIMER_APELLIDO: "Gil",
      SEGUNDO_APELLIDO: "Moreno",
      FECHA_NACIMIENTO: "2014-08-21",
      MUNICIPIO_NACIMIENTO: "68001",
      GENERO: "F",
    } as Record<string, string>,
  },
  {
    matricula: 502,
    nombre: "Tomás Gil Rojas",
    grupo: "3°A",
    valores: {
      DIRECCION_ESTUDIANTE: "Calle 45 # 12-30",
      BARRIO_ESTUDIANTE: "La Concordia",
      UBICACION_DOMICILIO: "URBANA",
      MUNICIPIO_ESTUDIANTE: "68001",
      TELEFONO_ESTUDIANTE: "",
      ...DATOS_ACUDIENTE,
    } as Record<string, string>,
    identidad: {
      TIPO_DOCUMENTO: "RC",
      IDENTIFICACION: "1098654321",
      PRIMER_NOMBRE: "Tomás",
      SEGUNDO_NOMBRE: "Andrés",
      PRIMER_APELLIDO: "Gil",
      SEGUNDO_APELLIDO: "Rojas",
      FECHA_NACIMIENTO: "2019-03-02",
      MUNICIPIO_NACIMIENTO: "68276",
      GENERO: "M",
    } as Record<string, string>,
  },
]

const etiquetaOpcion = (codigo: string, valor: string) => OPCIONES[codigo]?.find((o) => o.value === valor)?.label ?? valor

/** Abierta: interruptor encendido y hoy dentro de las fechas (vacías = sin límite). */
const ventanaAbierta = () => {
  const h = hoy()
  return config.activo && (!config.fecha_inicio || config.fecha_inicio <= h) && (!config.fecha_cierre || h <= config.fecha_cierre)
}

const delAcudiente = (codigo: string) => codigo in DATOS_ACUDIENTE
const aCampo = (c: CampoRow, valores: Record<string, string>) => ({
  codigo: c.codigo,
  nombre: c.nombre,
  bloque: c.bloque,
  tipo: tipoDe(c.codigo),
  valor: valores[c.codigo] ?? "",
  opciones: OPCIONES[c.codigo] ?? null,
})

export function portalActualizacion() {
  const habilitados = config.campos.filter((c) => c.acudiente === true)
  return {
    perfil: "ACUDIENTE",
    abierta: ventanaAbierta(),
    fecha_inicio: config.fecha_inicio,
    fecha_cierre: config.fecha_cierre,
    // Como W.18.DAT.2: un bloque del acudiente y uno por estudiante.
    acudiente: { nombre: ACUDIENTE, campos: habilitados.filter((c) => delAcudiente(c.codigo)).map((c) => aCampo(c, DATOS_ACUDIENTE)) },
    estudiantes: hijos.map((h) => ({
      matricula: h.matricula,
      nombre: h.nombre,
      grupo: h.grupo,
      campos: habilitados.filter((c) => !delAcudiente(c.codigo)).map((c) => ({
        codigo: c.codigo,
        nombre: c.nombre,
        bloque: c.bloque,
        tipo: tipoDe(c.codigo),
        valor: h.valores[c.codigo] ?? "",
        opciones: OPCIONES[c.codigo] ?? null,
      })),
      identidad: IDENTIDAD.map(([campo, nombre]) => ({
        campo,
        nombre,
        tipo: tipoDe(campo),
        valor: h.identidad[campo] ?? "",
        opciones: OPCIONES[campo] ?? null,
        solicitud_pendiente:
          solicitudes.find((s) => s.estado === "PENDIENTE" && s.estudiante === h.nombre && s.dato === nombre)?.valor_solicitado ?? null,
      })),
    })),
  }
}

export function guardarDatosPortal(b: { MATRICULA: number | null; CAMPOS: { CODIGO: string; VALOR: string }[] }): string | null {
  if (!ventanaAbierta()) return "La actualización de datos está cerrada."
  // MATRICULA null: los datos del acudiente.
  const h = b.MATRICULA == null ? hijos[0] : hijos.find((x) => x.matricula === b.MATRICULA)
  if (!h) return "La matrícula no es de un estudiante a su cargo."
  for (const c of b.CAMPOS) {
    if (!config.campos.some((x) => x.codigo === c.CODIGO && x.acudiente === true)) return `No puede actualizar ${c.CODIGO}.`
    if (TELEFONOS.has(c.CODIGO) && c.VALOR && !/^\d{7,10}$/.test(c.VALOR)) return "El teléfono debe tener entre 7 y 10 dígitos."
  }
  // Los datos del acudiente son los mismos para todos sus estudiantes.
  for (const c of b.CAMPOS) {
    if (delAcudiente(c.CODIGO)) (DATOS_ACUDIENTE as Record<string, string>)[c.CODIGO] = c.VALOR
    else h.valores[c.CODIGO] = c.VALOR
  }
  return null
}

let siguienteSolicitud = 100
export function solicitarCorreccion(b: {
  MATRICULA: number
  CAMPO: string
  VALOR: string
  MOTIVO: string
  tieneSoporte: boolean
}): string | null {
  const h = hijos.find((x) => x.matricula === b.MATRICULA)
  if (!h) return "La matrícula no es de un estudiante a su cargo."
  const dato = IDENTIDAD.find(([c]) => c === b.CAMPO)?.[1]
  if (!dato) return "El dato no se puede corregir por solicitud."
  if (!b.tieneSoporte) return "El soporte es obligatorio."
  const m = b.MOTIVO.trim()
  if (m.length < 10 || m.length > 500) return "El motivo debe tener entre 10 y 500 caracteres."
  if (solicitudes.some((s) => s.estado === "PENDIENTE" && s.estudiante === h.nombre && s.dato === dato))
    return "Ya hay una solicitud Pendiente para ese dato."
  const actual = h.identidad[b.CAMPO] ?? ""
  siguienteSolicitud += 1
  solicitudes.push({
    solicitud_id: siguienteSolicitud,
    solicitante: ACUDIENTE,
    estudiante: h.nombre,
    dato,
    valor_actual: etiquetaOpcion(b.CAMPO, actual) || "—",
    valor_solicitado: etiquetaOpcion(b.CAMPO, b.VALOR),
    fecha: hoy(),
    estado: "PENDIENTE",
    motivo: m,
    soporte_id: 9000 + siguienteSolicitud,
    motivo_decision: null,
    decidido_por: null,
    fecha_decision: null,
  })
  return null
}
