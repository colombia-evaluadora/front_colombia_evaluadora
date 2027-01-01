// @vitest-environment jsdom
import { AxiosError, AxiosHeaders, type AxiosResponse } from "axios"
import { beforeEach, describe, expect, it, vi } from "vitest"

const postMultipart = vi.fn()
const patchMultipart = vi.fn()
vi.mock("@/lib/files", () => ({
  postMultipart: (...a: unknown[]) => postMultipart(...a),
  patchMultipart: (...a: unknown[]) => patchMultipart(...a),
}))
vi.mock("@/features/establishment/academic-period/api/query/use-sede-options", () => ({
  fetchSedeOptions: async () => [{ pk_sede: 1, nombre: "Principal" }],
}))
vi.mock("@/features/coverage/matricula/utils/sede-matricula", () => ({
  resolverSede: () => ({ sede: { pk_sede: 1 }, ambigua: false }),
}))
vi.mock("@/features/establishment/employees/api/query/use-sede-jornadas", () => ({
  fetchSedeJornadasActivas: async () => [{ id: 2, nombre: "Mañana" }],
}))
vi.mock("@/features/coverage/matricula/api/query/use-periodo-resolver-matricula", () => ({ fetchPeriodoResolverMatricula: async () => 3 }))
vi.mock("@/features/coverage/matricula/api/query/use-matricula-dependent-catalogs-query", () => ({
  fetchGrados: async () => [{ id: 4, valor: 6 }],
}))
vi.mock("@/features/coverage/matricula/api/query/use-matricula-usuario-por-documento", () => ({
  findMatriculaUsuarioPorDocumento: async () => ({ pkTusuario: 99, phone: "300", email: "ana@example.com" }),
}))
vi.mock("@/features/coverage/matricula/api/mutations/to-create-matricula-body", () => ({ toCreateMatriculaBody: () => ({ X: 1 }) }))
const addMatriculaDocumento = vi.fn()
vi.mock("@/features/coverage/matricula/api/mutations/add-matricula-documento", () => ({
  addMatriculaDocumento: (...a: unknown[]) => addMatriculaDocumento(...a),
}))
vi.mock("@/features/coverage/matricula/api/solicitud-retiro", () => ({ solicitarRetiro: vi.fn() }))

import { ALTA_YA_REGISTRADA } from "@/features/coverage/matricula/api/mutations/create-matricula"
import "@/features/coverage/matricula/api/mutations/update-matricula"
import { matriculaKeys } from "@/features/coverage/matricula/api/query-keys"
import { getOutboxHandler } from "@/lib/offline/outbox/registry"
import type { SendCtx } from "@/lib/offline/outbox/types"
import { QueryClient } from "@tanstack/react-query"

const values = {
  student: { documentType: "1", documentNumber: "123", firstName: "Ana", lastName: "Paz" },
  guardian: { documentType: "1", documentNumber: "456", firstName: "Luis", lastName: "Paz" },
  studentContact: { phone: "", email: "" },
  guardianContact: { phone: "", email: "" },
  academic: { campus: "Principal", shift: "Mañana", grade: "6", group: "A" },
} as never

const doc = new File(["x"], "otro.pdf")
const payload = {
  values,
  pkUsuarioEstudiante: null,
  pkUsuarioAcudiente: null,
  archivos: { studentIdDocument: null, previousYearCertificate: null, medicalCertificate: null, studentPhoto: null },
  otros: ["otro-0"],
  retiro: null,
}
const ctx = (clave: string) =>
  ({ idempotencyKey: clave, background: true, getFile: async () => doc, resolveFile: async () => 0 }) as unknown as SendCtx

beforeEach(() => {
  localStorage.clear()
  postMultipart.mockReset()
  patchMultipart.mockReset()
  addMatriculaDocumento.mockReset()
})

describe("Matrícula sin conexión: alta compuesta", () => {
  it("de una persona que ya existía solo actualiza el contacto que cambió", async () => {
    const h = getOutboxHandler("matricula.crear")!
    postMultipart.mockResolvedValue({ rows: [{ pk_tmatricula: 51 }] })
    const conContacto = {
      ...payload,
      otros: [],
      values: {
        ...(values as object),
        studentContact: { phone: "300", email: "nuevo@example.com" },
        guardianContact: { phone: "", email: "ANA@example.com" },
      },
    }
    const r = (await h.send(conContacto as never, ctx("k-contacto"))) as { contactoError?: string }
    expect(r.contactoError).toBeUndefined()
    expect(patchMultipart).toHaveBeenCalledTimes(1)
    expect(patchMultipart.mock.calls[0][0]).toBe("/eval-col/usuarios/99")
    expect(patchMultipart.mock.calls[0][1]).toMatchObject({ CORREO_ELECTRONICO: "nuevo@example.com", TELEFONO: null })
  })

  it("un reintento no repite la matrícula ya creada: sigue con los documentos que faltaban", async () => {
    const h = getOutboxHandler("matricula.crear")!
    postMultipart.mockResolvedValue({ rows: [{ pk_tmatricula: 50 }] })
    addMatriculaDocumento.mockRejectedValueOnce(new Error("corte"))
    const primera = (await h.send(payload, ctx("k1"))) as { failedOtherDocuments: File[] }
    expect(primera.failedOtherDocuments).toHaveLength(1)

    addMatriculaDocumento.mockResolvedValue({})
    const segunda = (await h.send(payload, ctx("k1"))) as { matricula: { id: string }; failedOtherDocuments: File[] }
    expect(postMultipart).toHaveBeenCalledTimes(1)
    expect(addMatriculaDocumento).toHaveBeenLastCalledWith("50", doc)
    expect(segunda.matricula.id).toBe("50")
    expect(segunda.failedOtherDocuments).toHaveLength(0)
  })

  it("si el alta llegó pero se perdió la respuesta, el duplicado del reintento queda como hecho con nota", async () => {
    const h = getOutboxHandler("matricula.crear")!
    postMultipart.mockRejectedValueOnce(new Error("Network Error"))
    await expect(h.send(payload, ctx("k2"))).rejects.toThrow()
    const dup = new AxiosError("x", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 409,
      data: { message: "No se puede matricular a Ana en 6: ya tiene una matrícula en ese mismo grado y período, en estado Cursando, en X." },
      headers: {},
      statusText: "",
      config: { headers: new AxiosHeaders() },
    } as AxiosResponse)
    postMultipart.mockRejectedValueOnce(dup)
    const r = await h.send(payload, ctx("k2"))
    expect(h.noteOf?.(r)).toBe(ALTA_YA_REGISTRADA)
  })

  it("editar se fusiona en el último guardado y el detalle muestra los valores nuevos", () => {
    const h = getOutboxHandler<{ id: string; values: unknown; guardianReplaced: boolean }>("matricula.editar")!
    expect(h.entityKey({ id: "7", values, guardianReplaced: false })).toBe("matricula:7")
    expect(h.coalesce?.({ id: "7", values: 1, guardianReplaced: true }, { id: "7", values: 2, guardianReplaced: false })).toMatchObject({
      values: 2,
      guardianReplaced: true,
    })
    const qc = new QueryClient()
    qc.setQueryData(matriculaKeys.detalle("7"), { details: { status: "Cursando", student: { firstName: "Vieja" } } })
    h.applyOptimistic!(qc, { id: "7", values, guardianReplaced: false })
    expect(qc.getQueryData<{ details: { student: { firstName: string }; status: string } }>(matriculaKeys.detalle("7"))?.details).toMatchObject({
      status: "Cursando",
      student: { firstName: "Ana" },
    })
  })
})
