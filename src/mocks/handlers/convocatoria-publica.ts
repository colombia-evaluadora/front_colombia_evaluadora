import { delay, http, HttpResponse } from "msw"

import type { ConvocatoriaPublica } from "@/features/publico/convocatoria/api/convocatoria"

const ETAPAS = (estados: ConvocatoriaPublica["calendario"]["etapas"][number]["estado"][]): ConvocatoriaPublica["calendario"]["etapas"] =>
  ["Postulación", "Revisión de candidaturas", "Votación", "Escrutinio", "Reclamaciones"].map((etapa, i) => ({
    etapa,
    fecha: ["2026-11-20", "2026-11-27", "2026-12-04", "2026-12-04", "2026-12-18"][i],
    estado: estados[i],
  }))

const BASE: ConvocatoriaPublica = {
  nombre: "Personero estudiantil 2027",
  establecimiento: "IE Central",
  modalidad: "Elección por votación secreta",
  estado: "ABIERTA",
  reglamentoUrl: "https://example.org/reglamento-personero.pdf",
  calendario: { version: 2, cambio: "Se movió la votación del 3 al 4 de diciembre.", etapas: ETAPAS(["FINALIZADA", "FINALIZADA", "EN_CURSO", "PROXIMA", "PROXIMA"]) },
  candidaturas: [
    { nombre: "Sara Gil", propuesta: "Más espacios de deporte y arte en el recreo.", fotoUrl: null },
    { nombre: "Ana Ruiz", propuesta: "Biblioteca abierta en las tardes.", fotoUrl: null },
    { nombre: "Luis Peña", propuesta: "Un buzón digital de sugerencias.", fotoUrl: null },
  ],
  resultados: null,
}

const RESULTADOS: NonNullable<ConvocatoriaPublica["resultados"]> = {
  habilitados: 480,
  votosAceptados: 312,
  participacion: 65,
  abstencion: 168,
  porCandidatura: [
    { nombre: "Sara Gil", votos: 120, porcentaje: 38.5 },
    { nombre: "Ana Ruiz", votos: 30, porcentaje: 9.6 },
    { nombre: "Luis Peña", votos: 12, porcentaje: 3.8 },
  ],
  enBlanco: { votos: 150, porcentaje: 48.1 },
  acta: { nombre: "Acta de escrutinio", version: 1, url: "https://example.org/acta-escrutinio.pdf" },
  reclamacionesHasta: "2099-12-31",
}

// Con mocks: /convocatoria/1 abierta, /convocatoria/2 con resultados provisionales, /convocatoria/3 con definitivos.
const POR_ID: Record<string, ConvocatoriaPublica> = {
  "1": BASE,
  "2": {
    ...BASE,
    estado: "PROVISIONALES",
    calendario: { ...BASE.calendario, etapas: ETAPAS(["FINALIZADA", "FINALIZADA", "FINALIZADA", "FINALIZADA", "EN_CURSO"]) },
    resultados: RESULTADOS,
  },
  "3": {
    ...BASE,
    estado: "DEFINITIVOS",
    calendario: { ...BASE.calendario, etapas: ETAPAS(["FINALIZADA", "FINALIZADA", "FINALIZADA", "FINALIZADA", "FINALIZADA"]) },
    resultados: {
      ...RESULTADOS,
      reclamacionesHasta: "2026-12-18",
      acta: { nombre: "Acta de escrutinio", version: 2, url: "https://example.org/acta-definitiva.pdf" },
      elegidos: [
        { nombre: "Sara Gil", cargo: "TITULAR" },
        { nombre: "Ana Ruiz", cargo: "SUPLENTE" },
      ],
    },
  },
}

export const convocatoriaPublicaHandlers = [
  http.get("*/api/eval-col/comunicaciones/procesos/publico/:id", async ({ params }) => {
    await delay(200)
    const proceso = POR_ID[String(params.id)]
    return proceso ? HttpResponse.json({ rows: [proceso] }) : HttpResponse.json({ message: "No existe." }, { status: 404 })
  }),
]
