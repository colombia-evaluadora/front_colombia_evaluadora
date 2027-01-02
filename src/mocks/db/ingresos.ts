import type { EstadoIngreso, UsuarioIngreso } from "@/features/administration/ingresos/api/types/ingreso"

export interface UsuarioIngresoDb extends UsuarioIngreso {
  codigosRol: string[]
  establecimientoId: number | null
}

const ROLES: Record<string, string> = {
  "CEVAL-SUPER_ADMINISTRADOR": "Administrador",
  "CEVAL-RECTOR": "Administrador del establecimiento",
  "CEVAL-JEFE_SISTEMA_ESTABLECIMIENTO": "Gestor administrativo",
  "CEVAL-COORDINADOR": "Supervisor de sede",
  "CEVAL-DOCENTE": "Responsable de enseñanza",
  "CEVAL-ACUDIENTE": "Acudiente",
  "CEVAL-ESTUDIANTE": "Estudiante",
}
export const nombreDeRol = (codigo: string) => ROLES[codigo] ?? codigo

const ESTABLECIMIENTOS: Record<number, string> = { 1: "IE Central", 2: "IE San José" }

const DIA = 86_400_000
const DIAS_AUSENTE = 30
const hace = (dias: number, hora = 7, minuto = 0) => {
  const d = new Date(Date.now() - dias * DIA)
  if (dias >= 1) d.setHours(hora, minuto, 0, 0)
  return d.toISOString()
}

type Ingresos = { primero: number; ultimo: number } | "NUNCA" | "SIN_CUENTA" | "SIN_REGISTRO"

/** [nombre, documento, correo, teléfono, roles, establecimiento, días desde el primer y el último ingreso] */
type Semilla = [string, string, string, string | null, string[], number | null, Ingresos]

const SEMILLAS: Semilla[] = [
  ["Admin Demo", "1020304050", "admin@example.com", null, ["CEVAL-SUPER_ADMINISTRADOR"], null, { primero: 210, ultimo: 0 }],
  ["Hernando Suárez Pinto", "91234567", "rector@iecentral.edu.co", "3157654321", ["CEVAL-RECTOR"], 1, { primero: 200, ultimo: 0.1 }],
  ["Gloria Inés Mantilla Ardila", "63456789", "secretaria@iecentral.edu.co", "3186543210", ["CEVAL-JEFE_SISTEMA_ESTABLECIMIENTO"], 1, { primero: 198, ultimo: 1 }],
  ["Sandra Rojas Gil", "37845123", "sandra.rojas@iecentral.edu.co", "3134567890", ["CEVAL-COORDINADOR"], 1, { primero: 190, ultimo: 2 }],
  ["Juan Carlos Ramírez Soto", "80123456", "juan.ramirez@iecentral.edu.co", "3204567812", ["CEVAL-COORDINADOR", "CEVAL-DOCENTE"], 1, { primero: 188, ultimo: 1 }],
  ["María López Díaz", "52345678", "maria.lopez@iecentral.edu.co", "3112345678", ["CEVAL-DOCENTE"], 1, { primero: 180, ultimo: 3 }],
  ["Luis Castro Mejía", "79345612", "luis.castro@iecentral.edu.co", "3123456789", ["CEVAL-DOCENTE"], 1, { primero: 175, ultimo: 46 }],
  ["Carlos Andrés Peña Ortiz", "1098234567", "carlos.pena@iecentral.edu.co", "3145678901", ["CEVAL-DOCENTE"], 1, "NUNCA"],
  ["Laura Marcela Quintero Rincón", "1098456789", "laura.quintero@iecentral.edu.co", "3156789012", ["CEVAL-DOCENTE"], 1, "SIN_CUENTA"],
  ["Diana Patricia Vargas León", "1098567890", "diana.vargas@iecentral.edu.co", "3167890123", ["CEVAL-DOCENTE"], 1, { primero: 160, ultimo: 4 }],
  ["Carolina Pérez", "1077889900", "carolina.perez@example.com", "3001112233", ["CEVAL-ACUDIENTE"], 1, { primero: 120, ultimo: 5 }],
  ["Pedro Gil", "1088990011", "pedro.gil@example.com", "3002223344", ["CEVAL-ACUDIENTE"], 1, { primero: 118, ultimo: 62 }],
  ["Marta Rincón", "1012131415", "marta.rincon@example.com", "3003334455", ["CEVAL-ACUDIENTE"], 1, "NUNCA"],
  ["Julio César Ospina", "1013141516", "julio.ospina@example.com", null, ["CEVAL-ACUDIENTE"], 1, "SIN_CUENTA"],
  ["Ángela Duarte Mora", "1014151617", "angela.duarte@example.com", "3005556677", ["CEVAL-ACUDIENTE"], 1, "SIN_REGISTRO"],
  ["Samuel Torres Gil", "1055667788", "samuel.torres@example.com", null, ["CEVAL-ESTUDIANTE"], 1, { primero: 90, ultimo: 1 }],
  ["Valentina Duarte Ruiz", "1055667799", "valentina.duarte@example.com", null, ["CEVAL-ESTUDIANTE"], 1, "NUNCA"],
  ["Beatriz Helena Cano", "43567890", "rectoria@iesanjose.edu.co", "3176543210", ["CEVAL-RECTOR"], 2, { primero: 170, ultimo: 38 }],
  ["Óscar Iván Lozano", "71234509", "oscar.lozano@iesanjose.edu.co", "3187654321", ["CEVAL-DOCENTE"], 2, "NUNCA"],
  ["Nubia Stella Franco", "39876512", "nubia.franco@iesanjose.edu.co", "3198765432", ["CEVAL-DOCENTE"], 2, { primero: 150, ultimo: 6 }],
]

function estadoDe(ingresos: Ingresos): EstadoIngreso {
  if (typeof ingresos === "object") return ingresos.ultimo > DIAS_AUSENTE ? "AUSENTE" : "RECIENTE"
  return ingresos === "SIN_REGISTRO" ? "SIN_REGISTRO" : "NUNCA"
}

export const ingresosDb: UsuarioIngresoDb[] = SEMILLAS.map(
  ([nombre, documento, correo, telefono, codigosRol, establecimientoId, ingresos], i) => ({
    id: i + 1,
    nombre,
    documento,
    correo,
    telefono,
    codigosRol,
    roles: codigosRol.map(nombreDeRol).join(", "),
    establecimientoId,
    establecimientos: establecimientoId ? ESTABLECIMIENTOS[establecimientoId] : null,
    cuentaActivada: ingresos !== "SIN_CUENTA",
    primerIngreso: typeof ingresos === "object" ? hace(ingresos.primero, 8, (i * 7) % 60) : null,
    ultimoIngreso: typeof ingresos === "object" ? hace(ingresos.ultimo, 6 + (i % 9), (i * 13) % 60) : null,
    estado: estadoDe(ingresos),
  }),
)
