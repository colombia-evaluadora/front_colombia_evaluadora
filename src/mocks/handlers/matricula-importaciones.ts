import { http, HttpResponse, delay } from "msw"

import type {
  Diferencia,
  FilaValidacion,
  Importacion,
  ResultadoFila,
  TipoImportacion,
  Validacion,
} from "@/features/coverage/matricula/api/importaciones"
import { findUserByToken } from "@/mocks/db/auth"

// Importaciones de Matrícula (C.1.IMP). Contrato: docs/matricula/pendientes-back.md, tarea 31.
const BASE = "*/api/eval-col/cobertura-academica/matricula/importaciones"
const FILES = "*/api/files/eval-col/cobertura-academica/matricula/importaciones"

export const importacionesDb: Importacion[] = [
  { id: 4, fecha: "2027-05-20T07:50:00", tipo: "SIMAT", archivo: "simat-contratada-2027.xlsx", usuario: "M. Pardo (Administrador territorial)", filas: 497, creadas: null, actualizadas: null, errores: 3 },
  { id: 3, fecha: "2027-05-12T09:14:00", tipo: "MATRICULAS", archivo: "matriculas-2027.xlsx", usuario: "M. Pardo (Administrador territorial)", filas: 318, creadas: 214, actualizadas: 29, errores: 14 },
  { id: 2, fecha: "2027-05-10T15:40:00", tipo: "BARRERAS", archivo: "barreras-2027.xlsx", usuario: "M. Gómez (Administrador del establecimiento)", filas: 46, creadas: 0, actualizadas: 41, errores: 5 },
  { id: 1, fecha: "2027-05-05T08:02:00", tipo: "MATRICULAS", archivo: "matriculas-ie-central.csv", usuario: "M. Gómez (Administrador del establecimiento)", filas: 120, creadas: 96, actualizadas: 18, errores: 6 },
]

const PERIODOS = [
  { clave: "2027-ANUAL-1", nombre: "2027 · Anual · Ciclo 1" },
  { clave: "2027-SEMESTRAL-1", nombre: "2027 · Semestral · Ciclo 1" },
]

// Validaciones en curso: el confirmar las aplica.
const pendientes = new Map<number, Validacion>()
let siguienteId = 100

const conDatos = (datos: unknown) => HttpResponse.json({ rows: [{ datos }] })
const error = (status: number, message: string) => HttpResponse.json({ message }, { status })

// El back decide el alcance por el rol; el mock lo lee del token.
const esTerritorial = (request: Request) =>
  findUserByToken(request.headers.get("Authorization")?.replace(/^Bearer /i, "") ?? "")?.roles.includes("CEVAL-ADM_TER") ?? false

const fila = (
  n: number | null,
  documento: string,
  estudiante: string,
  resultado: ResultadoFila,
  detalle: string | null,
  extra: Partial<FilaValidacion> = {},
): FilaValidacion => ({ fila: n, documento, estudiante, resultado, detalle, advertencia: null, ...extra })

function filasMatriculas(): FilaValidacion[] {
  return [
    fila(5, "1098765432", "Ana Sofía Pérez Gómez", "NUEVO", "Se creará la matrícula en 6°A."),
    fila(6, "1098765433", "Luis Felipe Díaz Ruiz", "SIN_CAMBIOS", null),
    fila(7, "1098765434", "María José Torres Ardila", "CON_DIFERENCIAS", "Dirección distinta."),
    fila(8, "1101234590", "Samuel Andrés Rojas Peña", "CON_DIFERENCIAS", "Teléfono distinto."),
    fila(9, "1098765435", "Juan Esteban Ríos Vega", "CON_ERROR", "Sin cupo disponible en el grupo."),
    fila(10, "1098765501", "Carlos Ruiz Mejía", "CON_DIFERENCIAS", "Correo distinto."),
    fila(12, "1101234567", "Valentina Mora Quintero", "CON_ERROR", "Ya tiene una matrícula en ese mismo grado y período."),
    fila(14, "1101234591", "Tomás Rojas Peña", "CON_ERROR", "La matrícula no está Cursando."),
    fila(18, "1098765510", "Laura Gil Santos", "NUEVO", "Se creará la matrícula en 6°B.", { advertencia: "Posible duplicado de 1098765501." }),
    fila(21, "1098765512", "Pedro Nel Ardila Ruiz", "NUEVO", "Se creará la matrícula en 7°A.", { advertencia: "El grado no corresponde al resultado del año anterior." }),
    fila(23, "1098765515", "Daniela Quintero Mesa", "NUEVO", "Se creará la matrícula en 6°A.", { advertencia: "Datos del estudiante no actualizados." }),
  ]
}

const DIFERENCIAS: Diferencia[] = [
  { id: "7-DIRECCION", documento: "1098765434", estudiante: "María José Torres Ardila", dato: "Dirección", enPlataforma: "Cra 27 # 45-10", enArchivo: "Cra 27 # 45-18" },
  { id: "8-TELEFONO", documento: "1101234590", estudiante: "Samuel Andrés Rojas Peña", dato: "Teléfono", enPlataforma: "300 123 4567", enArchivo: "300 765 4321" },
  { id: "10-CORREO", documento: "1098765501", estudiante: "Carlos Ruiz Mejía", dato: "Correo", enPlataforma: "carlos.ruiz@correo.edu.co", enArchivo: "cruiz@correo.edu.co" },
]

function filasBarreras(veSensible: boolean): FilaValidacion[] {
  const c = (v: string) => (veSensible ? { condicion: v } : {})
  return [
    fila(3, "1098765432", "Ana Sofía Pérez Gómez", "CON_DIFERENCIAS", "La condición del archivo es distinta de la registrada.", c("Discapacidad visual")),
    fila(4, "1098765433", "Luis Felipe Díaz Ruiz", "NUEVO", "Quedará como Reportada, con la fuente Importación.", c("Trastorno específico del aprendizaje")),
    fila(8, "1101234567", "Valentina Mora Quintero", "SIN_CAMBIOS", null, c("Talento excepcional")),
    fila(11, "1098765435", "Juan Esteban Ríos Vega", "CON_ERROR", "Sin matrícula en el período.", c("Discapacidad auditiva")),
    fila(15, "1101234590", "Samuel Andrés Rojas Peña", "CON_ERROR", "La matrícula no está Cursando.", c("Discapacidad cognitiva")),
  ]
}

function filasSimat(): FilaValidacion[] {
  return [
    fila(2, "1098765432", "Ana Sofía Pérez Gómez", "CONCUERDA", null, { segunSimat: "Col. Nuevo Horizonte · Sede 2 · 6°", segunPlataforma: "Col. Nuevo Horizonte · Sede 2 · 6°" }),
    fila(3, "1101234567", "Valentina Mora Quintero", "DISCORDANTE", "Otro oferente", { segunSimat: "Inst. San Judas · Sede principal · 7°", segunPlataforma: "Fund. Educativa del Caribe · Sede 2 · 7°" }),
    fila(4, "1098765510", "Laura Gil Santos", "SOLO_SIMAT", null, { segunSimat: "Fund. Educativa del Caribe · Sede 2 · 6°", segunPlataforma: null }),
    fila(5, "1098765433", "Luis Felipe Díaz Ruiz", "DISCORDANTE", "Otro grado", { segunSimat: "Col. Nuevo Horizonte · Sede 2 · 8°", segunPlataforma: "Col. Nuevo Horizonte · Sede 2 · 7°" }),
    fila(6, "1098765435", "Juan Esteban Ríos Vega", "CON_ERROR", "Documento inválido", { segunSimat: null, segunPlataforma: null }),
    fila(null, "1098765520", "Mateo Salas Rincón", "SOLO_PLATAFORMA", null, { segunSimat: null, segunPlataforma: "Col. Nuevo Horizonte · Sede 1 · 9°" }),
  ]
}

const contar = (filas: FilaValidacion[]) =>
  filas.reduce<Partial<Record<ResultadoFila, number>>>((acc, f) => {
    acc[f.resultado] = (acc[f.resultado] ?? 0) + 1
    return acc
  }, {})

export const importacionesHandlers = [
  http.get(BASE, async ({ request }) => {
    await delay(200)
    // La carga del SIMAT es del Administrador territorial: los demás no la ven (C.1.IMP.1 y 1b).
    return conDatos(esTerritorial(request) ? importacionesDb : importacionesDb.filter((i) => i.tipo !== "SIMAT"))
  }),

  http.get(`${BASE}/periodos`, async () => {
    await delay(150)
    return conDatos(PERIODOS)
  }),

  // El back da las columnas y las filas con error como datos; el front arma el .csv.
  http.get(`${BASE}/plantilla/:tipo`, async ({ params }) =>
    conDatos({
      archivo: `plantilla-${String(params.tipo).toLowerCase()}.csv`,
      columnas: ["NUMERO DE DOCUMENTO", "TIPO DE DOCUMENTO", "APELLIDO 1", "NOMBRE 1", "GRADO", "GRUPO/CURSO"],
    }),
  ),

  http.get(`${BASE}/:id/errores`, async () =>
    conDatos([{ fila: 9, documento: "1098765435", estudiante: "Juan Esteban Ríos Vega", motivo: "Sin cupo disponible en el grupo." }]),
  ),

  http.post(`${FILES}/validar`, async ({ request }) => {
    await delay(600)
    const form = await request.formData()
    const tipo = form.get("TIPO") as TipoImportacion
    const archivo = form.get("ARCHIVO")
    if (!(archivo instanceof File)) return error(400, "Cargue el archivo .xlsx, .csv o .txt.")
    if (!/\.(xlsx|csv|txt)$/i.test(archivo.name)) return error(400, "El archivo debe ser .xlsx, .csv o .txt.")
    if (tipo !== "SIMAT" && !form.get("PERIODO")) return error(400, "Elija el Período Académico.")
    // Para probar el rechazo: un archivo con «sin-documento» en el nombre.
    if (/sin-documento/i.test(archivo.name))
      return error(400, "Falta la columna obligatoria «Número de documento». El archivo no se cargó.")
    const veSensible = !(tipo === "BARRERAS" && esTerritorial(request))
    const filas =
      tipo === "MATRICULAS" ? filasMatriculas() : tipo === "BARRERAS" ? filasBarreras(veSensible) : filasSimat()
    const v: Validacion = {
      id: siguienteId++,
      tipo,
      archivo: archivo.name,
      tamanoBytes: archivo.size,
      columnasIgnoradas: tipo === "SIMAT" || !veSensible ? [] : ["Observaciones", "Código interno"],
      resumen: contar(filas),
      conAdvertencia: filas.filter((f) => f.advertencia).length,
      filas: veSensible ? filas : filas.filter((f) => f.resultado === "CON_ERROR"),
      diferencias:
        tipo === "MATRICULAS"
          ? DIFERENCIAS
          : tipo === "BARRERAS" && veSensible
            ? [{ id: "3-CONDICION", documento: "1098765432", estudiante: "Ana Sofía Pérez Gómez", dato: "Condición especial", enPlataforma: "Discapacidad física", enArchivo: "Discapacidad visual" }]
            : [],
      veSensible,
    }
    pendientes.set(v.id, v)
    return conDatos(v)
  }),

  http.post(`${BASE}/:id/confirmar`, async ({ params }) => {
    await delay(500)
    const v = pendientes.get(Number(params.id))
    if (!v) return error(404, "La validación ya no está disponible: vuelva a cargar el archivo.")
    pendientes.delete(v.id)
    const r = v.resumen
    const resultado =
      v.tipo === "SIMAT"
        ? {
            creadas: 0,
            actualizadas: 0,
            sinCambios: 0,
            rechazadas: r.CON_ERROR ?? 0,
            concuerdan: r.CONCUERDA ?? 0,
            discordantes: r.DISCORDANTE ?? 0,
            soloSimat: r.SOLO_SIMAT ?? 0,
            soloPlataforma: r.SOLO_PLATAFORMA ?? 0,
            fecha: new Date().toISOString().slice(0, 10),
          }
        : {
            creadas: r.NUEVO ?? 0,
            actualizadas: r.CON_DIFERENCIAS ?? 0,
            sinCambios: r.SIN_CAMBIOS ?? 0,
            rechazadas: r.CON_ERROR ?? 0,
          }
    const total = v.filas.length
    importacionesDb.unshift({
      id: Math.max(0, ...importacionesDb.map((i) => i.id)) + 1,
      fecha: new Date().toISOString().slice(0, 19),
      tipo: v.tipo,
      archivo: v.archivo,
      usuario: "Usuario de prueba",
      filas: v.tipo === "SIMAT" ? total - (r.SOLO_PLATAFORMA ?? 0) : total,
      creadas: v.tipo === "SIMAT" ? null : resultado.creadas,
      actualizadas: v.tipo === "SIMAT" ? null : resultado.actualizadas,
      errores: resultado.rechazadas,
    })
    return conDatos(resultado)
  }),
]
