import { delay, http, HttpResponse } from "msw"

import { GENDERS } from "@/mocks/db/catalogs/genders"
import { employeesDb } from "@/mocks/db/employees"
import { establishmentsRowsDb } from "@/mocks/db/establishments"
import { ESTATUTOS_DOCENTES, GRADOS_ESCALAFON } from "@/mocks/handlers/academic-period/select-catalog"
import { registrarArchivoMaterial } from "@/mocks/db/planeador"

import type { Employee } from "@/features/establishment/employees/api/types/employee"

// Funcionarios por establecimiento (sso V579.x). El mock no modela establecimientos por
// funcionario: todos pertenecen al que se pida y el EE es Oficial. Soporte y anexos viven aquí.
const soporte = new Set<number>()
// Juan Carlos Ramírez Soto (id 1) trae los dos anexos del prototipo (E.3.DOC.2).
const anexos = new Map<number, { id: number; fileId: number; name: string; description: string; fileName: string; size: number; createdAt: string }[]>([
  [
    1,
    [
      { id: 1, fileId: 1, name: "Resolución de nombramiento", description: "Nombramiento en propiedad 2027", fileName: "resolucion-nombramiento.pdf", size: 845_000, createdAt: "2027-01-18T10:00:00.000Z" },
      { id: 2, fileId: 2, name: "Acta de posesión", description: "Posesión en el cargo docente", fileName: "acta-posesion.pdf", size: 612_000, createdAt: "2027-01-20T10:00:00.000Z" },
    ],
  ],
])
let siguienteAnexo = 3

// Regla 116 (sso V579.4): el último funcionario del mock fue agregado al EE y aún no le autoriza sus
// datos, así que el EE solo ve su nombre y roles. Exportado para los tests.
export const sinAutorizacion = new Set<number>(employeesDb.length > 0 ? [employeesDb[employeesDb.length - 1].id as number] : [])
const restringido = (e: Employee) => sinAutorizacion.has(e.id as number)

// E.3.FAC.1: cuentas con el segundo factor activo (opcional para los funcionarios). El mock lo tiene en los de id
// par; restablecerlo lo quita, como borra la fila de users_segundo_factor el SSO.
export const segundoFactorActivo = new Set<number>(
  employeesDb.map((e) => e.id as number).filter((id) => id % 2 === 0),
)
// E.3.AGR.2: el prototipo prueba «agregar uno que ya existe» con el 80123456, como funcionario de otro
// establecimiento que aún no autoriza sus datos a este (el mock no modela establecimientos por funcionario).
const PERSONAS_DE_OTRO_EE: Record<string, Record<string, unknown>> = {
  "80123456": {
    pk_tusuario: 9001,
    pk_funcionario: 9001,
    identificacion: "80123456",
    primer_nombre: "Juan",
    segundo_nombre: "Carlos",
    primer_apellido: "Ramírez",
    segundo_apellido: "Soto",
    fecha_nacimiento: "1980-05-12",
    fk_tlv_genero: null,
    genero_nombre: "Ma*******",
    correo_protegido: "ju****@gm***.com",
    telefono_protegido: "300***4567",
    correo_cuenta: null,
    fk_tarchivo_foto: null,
    vinculado: false,
    datos_restringidos: true,
  },
}
const oculto = <T,>(e: Employee, valor: T): T | null => (restringido(e) ? null : valor)

const nombreDe = (e: Employee) =>
  [e.person.firstName, e.person.middleName, e.person.lastName, e.person.secondLastName].filter(Boolean).join(" ")
const estadoDe = (e: Employee) => (e.permissions.some((p) => p.status === "ACTIVE") ? "A" : "I")
const enmascarar = (correo: string) => {
  const [local, dominio = ""] = correo.split("@")
  return `${local.slice(0, 2)}****@${dominio.slice(0, 2)}***.${dominio.split(".").pop()}`
}

function filaListado(e: Employee, total: number) {
  return {
    pk_empleado: e.id,
    tipo_documento: oculto(e, e.person.documentType?.code ?? "CC"),
    numero_documento: oculto(e, e.person.identification),
    nombre_completo: nombreDe(e),
    usuario_soporte: soporte.has(e.id as number),
    roles: [...new Map(e.permissions.map((p) => [p.role.id, { id: p.role.id, nombre: p.role.name }])).values()],
    designaciones: [],
    estado: estadoDe(e),
    estado_label: estadoDe(e) === "A" ? "Activo" : "Inactivo",
    datos_restringidos: restringido(e),
    total_count: total,
    puede_restablecer_segundo_factor: segundoFactorActivo.has(e.id as number),
  }
}

function estatutoDe(e: Employee) {
  const padre = GRADOS_ESCALAFON.find((g) => g.pk_lista_valor === e.grade?.id)?.fk_tlista_valor_padre
  return ESTATUTOS_DOCENTES.find(([pk]) => pk === padre)
}

function fichaDe(e: Employee) {
  return {
    pk_empleado: e.id,
    fk_tlv_tipo_documento: oculto(e, e.person.documentType?.id ?? null),
    tipo_documento_nombre: oculto(e, e.person.documentType?.name ?? null),
    tipo_documento: oculto(e, e.person.documentType?.code ?? null),
    identificacion: oculto(e, e.person.identification),
    primer_nombre: e.person.firstName,
    segundo_nombre: e.person.middleName ?? null,
    primer_apellido: e.person.lastName,
    segundo_apellido: e.person.secondLastName ?? null,
    fecha_nacimiento: oculto(e, e.person.birthDate?.slice(0, 10) ?? null),
    fk_tlv_genero: oculto(e, e.person.gender?.id ?? null),
    genero_nombre: oculto(e, e.person.gender?.name ?? null),
    correo_electronico: oculto(e, e.person.email),
    telefono: oculto(e, e.person.phone),
    contacto_protegido: restringido(e),
    usuario_soporte: soporte.has(e.id as number),
    fk_tarchivo_foto: oculto(e, e.person.photoArchivoId ?? null),
    estado: estadoDe(e),
    ee_oficial: true,
    fk_tlv_clase_funcionario: e.employeeClass?.id ?? null,
    clase_funcionario_nombre: e.employeeClass?.name ?? null,
    fk_tlv_nivel_esenanza: e.educationLevel?.id ?? null,
    nivel_esenanza_nombre: e.educationLevel?.name ?? null,
    // Estatuto docente: el padre del grado escalafón (2A y demás 95xx del 1278, ver `select-catalog.ts`).
    fk_tlv_estatuto_docente: estatutoDe(e)?.[0] ?? null,
    estatuto_docente_nombre: estatutoDe(e)?.[1] ?? null,
    fk_tlv_grado_escalafon: e.grade?.id ?? null,
    grado_escalafon_nombre: e.grade?.name ?? null,
    fk_tlv_nivel_educativo: e.highestEducationLevel?.id ?? null,
    nivel_educativo_nombre: e.highestEducationLevel?.name ?? null,
    fk_tlv_fuente_recurso: e.fundingSource?.id ?? null,
    fuente_recurso_nombre: e.fundingSource?.name ?? null,
    fk_tlv_tipo_vinculacion: e.employmentType?.id ?? null,
    tipo_vinculacion_nombre: e.employmentType?.name ?? null,
    direccion: oculto(e, e.address),
    designaciones: [],
    permisos: e.permissions.map((p, i) => ({
      id: p.id ?? i + 1,
      orden: p.order,
      role: p.role,
      campus: { id: p.campus.id, name: p.campus.name, dane: p.campus.dane },
      workSchedule: p.workSchedule,
      status: p.status,
      principalDe: null,
    })),
    archivos: anexos.get(e.id as number) ?? [],
    puede_editar: true,
    puede_corregir_identidad: !restringido(e),
    datos_restringidos: restringido(e),
  }
}

const buscar = (id: unknown) => employeesDb.find((e) => e.id === Number(id))
const noEncontrado = () => HttpResponse.json({ message: "No se encontró el funcionario." }, { status: 404 })

export const funcionariosHandlers = [
  http.post("*/api/eval-col/establecimientos/funcionarios/query", async ({ request }) => {
    await delay(200)
    const body = (await request.json()) as {
      filters?: { search?: string | null; statuses?: string[]; roles?: string[]; workSchedules?: string[]; campusId?: string | number | null }
      pageIndex?: number
      pageSize?: number
    }
    const texto = (body.filters?.search ?? "").toLowerCase()
    const estados = body.filters?.statuses ?? []
    const roles = body.filters?.roles ?? []
    const jornadas = body.filters?.workSchedules ?? []
    const sede = body.filters?.campusId ? Number(body.filters.campusId) : null
    const filtrados = employeesDb.filter(
      (e) =>
        (!texto || nombreDe(e).toLowerCase().includes(texto) || (!restringido(e) && e.person.identification.includes(texto))) &&
        (estados.length === 0 || estados.includes(estadoDe(e))) &&
        (roles.length === 0 || e.permissions.some((p) => roles.includes(p.role.code))) &&
        (jornadas.length === 0 || e.permissions.some((p) => jornadas.includes(p.workSchedule?.code))) &&
        (sede == null || e.permissions.some((p) => p.campus.id === sede)),
    )
    const size = body.pageSize || 10
    const page = body.pageIndex ?? 0
    const rows = filtrados.slice(page * size, page * size + size).map((e) => filaListado(e, filtrados.length))
    return HttpResponse.json({ rows })
  }),

  http.get("*/api/eval-col/establecimientos/funcionarios/establecimiento", async ({ request }) => {
    await delay(100)
    const id = Number(new URL(request.url).searchParams.get("establecimiento") ?? 1)
    const nombre = establishmentsRowsDb.find((ee) => ee.id === id)?.name ?? establishmentsRowsDb[0]?.name ?? "IE Central"
    return HttpResponse.json({ rows: [{ establecimiento_id: id, nombre, oficial: true }] })
  }),

  http.get("*/api/eval-col/establecimientos/funcionarios/por-documento", async ({ request }) => {
    await delay(200)
    const numero = new URL(request.url).searchParams.get("identificacion") ?? ""
    const e = employeesDb.find((x) => x.person.identification === numero)
    const deOtro = PERSONAS_DE_OTRO_EE[numero]
    if (deOtro) return HttpResponse.json({ rows: [{ ...deOtro, fk_tlv_tipo_documento: e?.person.documentType?.id ?? 1 }] })
    if (!e) return HttpResponse.json({ rows: [] })
    return HttpResponse.json({
      rows: [
        {
          pk_tusuario: e.person.id ?? e.id,
          pk_funcionario: e.id,
          fk_tlv_tipo_documento: e.person.documentType?.id,
          identificacion: e.person.identification,
          primer_nombre: e.person.firstName,
          segundo_nombre: e.person.middleName ?? null,
          primer_apellido: e.person.lastName,
          segundo_apellido: e.person.secondLastName ?? null,
          fecha_nacimiento: oculto(e, e.person.birthDate?.slice(0, 10) ?? null),
          fk_tlv_genero: oculto(e, e.person.gender?.id ?? null),
          genero_nombre: oculto(e, e.person.gender?.name ?? null),
          correo_protegido: oculto(e, enmascarar(e.person.email)),
          telefono_protegido: oculto(e, `${e.person.phone.slice(0, 3)}***${e.person.phone.slice(-4)}`),
          // Ya es funcionario: no se le devuelve el correo de la cuenta (V579.4).
          correo_cuenta: null,
          fk_tarchivo_foto: null,
          vinculado: true,
          datos_restringidos: restringido(e),
        },
      ],
    })
  }),

  http.get("*/api/eval-col/establecimientos/funcionarios/:id/ficha", async ({ params }) => {
    await delay(200)
    const e = buscar(params.id)
    return e ? HttpResponse.json({ rows: [fichaDe(e)] }) : noEncontrado()
  }),

  ...["*/api/eval-col/establecimientos/funcionarios/:id/ficha", "*/api/files/eval-col/establecimientos/funcionarios/:id/ficha"].map(
    (ruta) =>
      http.post(ruta, async ({ params, request }) => {
        await delay(300)
        const e = buscar(params.id)
        if (!e) return noEncontrado()
        const body = request.headers.get("content-type")?.includes("json")
          ? ((await request.json()) as Record<string, unknown>)
          : Object.fromEntries((await request.formData()).entries())
        const anterior = e.person.email
        if (restringido(e) && String(body.CON_CONTACTO) === "true") {
          return HttpResponse.json(
            { message: "El funcionario aún no autoriza el tratamiento de sus datos a este establecimiento: sus datos personales no se pueden consultar ni modificar." },
            { status: 400 },
          )
        }
        if (String(body.CON_CONTACTO) === "true") {
          e.person.email = String(body.CORREO ?? e.person.email)
          e.person.phone = String(body.TELEFONO ?? "")
          // Regla 93: el género se actualiza con el contacto; sin GENERO se conserva.
          const genero = GENDERS.find((g) => String(g.id) === String(body.GENERO ?? ""))
          if (genero) e.person.gender = genero
          // La foto nueva se registra donde la sirve `/files/view-token/:id`; LIMPIAR_FOTO la quita.
          if (body.FOTO instanceof File) e.person.photoArchivoId = registrarArchivoMaterial(body.FOTO)
          else if (String(body.LIMPIAR_FOTO) === "true") e.person.photoArchivoId = null
        }
        if (String(body.CON_COMPLEMENTARIA) === "true" && !restringido(e)) e.address = String(body.DIRECCION ?? "")
        const cambio = anterior.toLowerCase() !== e.person.email.toLowerCase()
        return HttpResponse.json({
          rows: [{ ficha: { pkFuncionario: e.id, correoCambio: cambio, correoAnterior: cambio ? anterior : null } }],
        })
      }),
  ),

  // E.3.FAC.1 (auth-center, fn_fun_segundo_factor_restablecer): motivo de 10 a 500 y segundo factor activo.
  http.post("*/api/auth/segundo-factor/funcionarios/:id/restablecer", async ({ params, request }) => {
    await delay(400)
    const id = Number(params.id)
    const { motivo } = (await request.json()) as { motivo?: string; establecimiento?: number }
    const largo = (motivo ?? "").trim().length
    if (largo < 10 || largo > 500) {
      return HttpResponse.json({ message: "El motivo debe tener entre 10 y 500 caracteres." }, { status: 400 })
    }
    if (!segundoFactorActivo.has(id)) {
      return HttpResponse.json({ message: "El funcionario no tiene el segundo factor activo." }, { status: 400 })
    }
    segundoFactorActivo.delete(id)
    return new HttpResponse(null, { status: 204 })
  }),

  http.put("*/api/eval-col/establecimientos/funcionarios/:id/usuario-soporte", async ({ params, request }) => {
    await delay(200)
    const { SOPORTE } = (await request.json()) as { SOPORTE: boolean }
    if (SOPORTE) soporte.add(Number(params.id))
    else soporte.delete(Number(params.id))
    return HttpResponse.json({ rows: [{ soporte: { pkFuncionario: Number(params.id), usuarioSoporte: SOPORTE } }] })
  }),

  http.post("*/api/files/eval-col/establecimientos/funcionarios/:id/corregir-identidad", async ({ params, request }) => {
    await delay(300)
    const e = buscar(params.id)
    if (!e) return noEncontrado()
    const form = await request.formData()
    e.person.firstName = String(form.get("PRIMER_NOMBRE") ?? e.person.firstName)
    e.person.lastName = String(form.get("PRIMER_APELLIDO") ?? e.person.lastName)
    e.person.identification = String(form.get("IDENTIFICACION") ?? e.person.identification)
    return HttpResponse.json({ rows: [{ correccion: { pkFuncionario: e.id, pkCorreccion: Date.now() } }] })
  }),

  http.post("*/api/files/eval-col/establecimientos/funcionarios/:id/archivos", async ({ params, request }) => {
    await delay(300)
    const form = await request.formData()
    const archivo = form.get("ARCHIVO")
    const lista = anexos.get(Number(params.id)) ?? []
    const id = siguienteAnexo++
    lista.unshift({
      id,
      fileId: id,
      name: String(form.get("NOMBRE") ?? ""),
      description: String(form.get("DESCRIPCION") ?? ""),
      fileName: archivo instanceof File ? archivo.name : "archivo",
      size: archivo instanceof File ? archivo.size : 0,
      createdAt: new Date().toISOString(),
    })
    anexos.set(Number(params.id), lista)
    return HttpResponse.json({ rows: [{ archivo: { id } }] })
  }),

  http.patch("*/api/eval-col/establecimientos/funcionarios/archivos/:id", async ({ params }) => {
    await delay(200)
    for (const [funcionario, lista] of anexos) {
      anexos.set(funcionario, lista.filter((a) => a.id !== Number(params.id)))
    }
    return HttpResponse.json({ rows: [{ archivo: { id: Number(params.id), eliminado: true } }] })
  }),
]
