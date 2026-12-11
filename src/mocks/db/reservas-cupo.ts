// Datos de la ficha de cada reserva de cupo de ejemplo (`handlers/reservas-cupo.ts`): lo que el back saca
// de la matrícula anterior (o de la inscripción) para precargar Ver detalle y Asignar grupo.
// Ids de catálogo como los mocks de `/eval-col/select`: TIPO_DOCUMENTO 1 Registro civil, 2 Tarjeta de
// identidad, 3 Cédula de ciudadanía; GENERO 1 Masculino, 2 Femenino; PARENTESCO 1 Padre, 2 Madre,
// 3 Abuelo/a, 4 Tío/a. Municipios del catálogo mock (13001 Cartagena, 11001 Bogotá).

export interface AcudienteMock {
  primerNombre: string
  segundoNombre: string | null
  primerApellido: string
  segundoApellido: string | null
  documento: string
  parentesco: number
  genero: number
  telefono: string
  correo: string
  profesion: string | null
  entidad: string | null
}

export interface PersonaReservaMock {
  /** Género del estudiante (GENERO). */
  genero: number
  fechaNacimiento: string
  telefono: string | null
  correo: string | null
  direccion: string
  barrio: string
  municipio: number
  eps: string
  acudiente: AcudienteMock
  /** Regla 81: sin autorización de datos en este establecimiento. */
  sinAutorizacion?: boolean
  /** Resultado de la matrícula anterior. */
  resultadoAnterior?: string
}

const acu = (
  nombre: string,
  documento: string,
  parentesco: number,
  genero: number,
  telefono: string,
  profesion: string | null = null,
  entidad: string | null = null,
): AcudienteMock => {
  const p = nombre.split(" ")
  const [primerNombre, segundoNombre, primerApellido, segundoApellido] =
    p.length === 4 ? p : [p[0], null, p[1], p[2] ?? null]
  const correo = `${primerNombre}.${primerApellido}`
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
  return {
    primerNombre: primerNombre as string,
    segundoNombre,
    primerApellido: primerApellido as string,
    segundoApellido,
    documento,
    parentesco,
    genero,
    telefono,
    correo: `${correo}@correo.com`,
    profesion,
    entidad,
  }
}

/** Por `pk_treserva_cupo` (las 12 filas de ejemplo). */
export const PERSONAS_RESERVA: Record<number, PersonaReservaMock> = {
  1: {
    genero: 2,
    fechaNacimiento: "2020-03-14",
    telefono: null,
    correo: null,
    direccion: "Calle 30 # 18-42",
    barrio: "Manga",
    municipio: 13001,
    eps: "Nueva EPS",
    acudiente: acu("Claudia Patricia Gómez Rueda", "45789123", 2, 2, "3104567890", "Contadora", "Almacenes Éxito"),
  },
  2: {
    genero: 1,
    fechaNacimiento: "2019-07-02",
    telefono: null,
    correo: null,
    direccion: "Carrera 17 # 25-10",
    barrio: "Torices",
    municipio: 13001,
    eps: "Salud Total",
    acudiente: acu("Hernán Díaz Molina", "73145236", 1, 1, "3008765432", "Técnico electricista"),
  },
  3: {
    genero: 2,
    fechaNacimiento: "2018-11-23",
    telefono: null,
    correo: null,
    direccion: "Avenida Pedro de Heredia # 40-15",
    barrio: "Pie de la Popa",
    municipio: 13001,
    eps: "Sura EPS",
    acudiente: acu("Liliana Ardila Castro", "45612789", 2, 2, "3157894561", "Docente", "Secretaría de Educación"),
    sinAutorizacion: true,
  },
  4: {
    genero: 1,
    fechaNacimiento: "2017-05-09",
    telefono: null,
    correo: null,
    direccion: "Transversal 54 # 21-33",
    barrio: "El Bosque",
    municipio: 13001,
    eps: "Coosalud",
    acudiente: acu("Rosa Elena Peña Ortiz", "33256147", 3, 2, "3012345678"),
  },
  5: {
    genero: 1,
    fechaNacimiento: "2016-08-30",
    telefono: "3205551234",
    correo: null,
    direccion: "Calle 70 # 32-18",
    barrio: "Crespo",
    municipio: 13001,
    eps: "Nueva EPS",
    acudiente: acu("Jorge Iván Ríos Patiño", "73568941", 1, 1, "3114567823", "Conductor", "Transcaribe"),
    resultadoAnterior: "Aprobado",
  },
  6: {
    genero: 2,
    fechaNacimiento: "2015-02-17",
    telefono: "3216549870",
    correo: "valentina.mora@correo.com",
    direccion: "Carrera 9 # 41-07",
    barrio: "Bocagrande",
    municipio: 13001,
    eps: "Sanitas",
    acudiente: acu("Patricia Quintero Salgado", "45987321", 2, 2, "3128529630", "Enfermera", "Clínica Madre Bernarda"),
  },
  7: {
    genero: 1,
    fechaNacimiento: "2019-10-05",
    telefono: null,
    correo: null,
    direccion: "Calle 5 # 3-21",
    barrio: "Getsemaní",
    municipio: 13001,
    eps: "Mutual Ser",
    acudiente: acu("Andrea Rincón Vargas", "45321654", 2, 2, "3046543210"),
  },
  8: {
    genero: 2,
    fechaNacimiento: "2018-06-12",
    telefono: null,
    correo: null,
    direccion: "Diagonal 31 # 70-45",
    barrio: "Los Alpes",
    municipio: 13001,
    eps: "Salud Total",
    acudiente: acu("Fernando Gil Ospina", "73987456", 1, 1, "3176547891", "Ingeniero civil", "Constructora Bolívar"),
  },
  9: {
    genero: 1,
    fechaNacimiento: "2021-09-21",
    telefono: null,
    correo: null,
    direccion: "Manzana 12 Lote 8",
    barrio: "San Fernando",
    municipio: 13001,
    eps: "Coosalud",
    acudiente: acu("Marcela Lugo Benítez", "1047852369", 2, 2, "3135678912"),
  },
  10: {
    genero: 2,
    fechaNacimiento: "2017-12-01",
    telefono: null,
    correo: null,
    direccion: "Carrera 50 # 15-60",
    barrio: "Bosquecito",
    municipio: 13001,
    eps: "Sura EPS",
    acudiente: acu("Ricardo Suárez Mejía", "73456789", 1, 1, "3189632587", "Comerciante"),
    resultadoAnterior: "Aprobado",
  },
  11: {
    genero: 2,
    fechaNacimiento: "2016-04-26",
    telefono: "3227418529",
    correo: null,
    direccion: "Calle 22 # 47-12",
    barrio: "Olaya Herrera",
    municipio: 13001,
    eps: "Nueva EPS",
    acudiente: acu("Gloria Inés Vega Arrieta", "45147258", 2, 2, "3009517534"),
  },
}

/** Lo que ve el destino del traslado entrante (fila 12, Regla 31). */
export const TRASLADO_ENTRANTE_MOCK = {
  tipoDocumento: "Tarjeta de identidad",
  gradoActual: "3°",
  resultadoAnio: "Aprobado",
  motivoTraslado: "Cercanía a la vivienda",
  sedePreferida: "Sede Principal",
  jornadaPreferida: "Mañana",
  observacion: "La familia se trasladó al barrio Manga; el acudiente pide jornada de la mañana.",
  hermanoVerificado: true,
  solicitadoAt: "2026-11-28T09:42:00",
}

/** Establecimientos de destino de un traslado (Regla 78). */
export const DESTINOS_TRASLADO = [
  { pk_establecimiento: 201, nombre: "IE San José", oficial: true },
  { pk_establecimiento: 202, nombre: "IE Antonio Nariño", oficial: true },
  { pk_establecimiento: 203, nombre: "Colegio Nuevo Horizonte", oficial: false },
]

/** Sedes y jornadas de cada destino que ofrecen el grado (sin cupo). */
export const UBICACIONES_DESTINO: Record<number, { fkTsede: number; sede: string; fkTlvJornada: number; jornada: string }[]> = {
  201: [
    { fkTsede: 2011, sede: "Sede Central", fkTlvJornada: 11, jornada: "Mañana" },
    { fkTsede: 2011, sede: "Sede Central", fkTlvJornada: 12, jornada: "Tarde" },
    { fkTsede: 2012, sede: "Sede El Carmen", fkTlvJornada: 11, jornada: "Mañana" },
  ],
  202: [{ fkTsede: 2021, sede: "Sede Principal", fkTlvJornada: 11, jornada: "Mañana" }],
  203: [
    { fkTsede: 2031, sede: "Sede Única", fkTlvJornada: 11, jornada: "Mañana" },
    { fkTsede: 2031, sede: "Sede Única", fkTlvJornada: 12, jornada: "Tarde" },
  ],
}
