import { delay, http, HttpResponse } from "msw"

import type { ConvocatoriaPublica, EstadoEtapa } from "@/features/publico/convocatoria/api/convocatoria"

const FECHAS: [etapa: string, desde: string, hasta: string | null][] = [
  ["Convocatoria", "2027-05-03", null],
  ["Postulación", "2027-05-10", "2027-05-14"],
  ["Subsanación", "2027-05-17", null],
  ["Lista definitiva", "2027-05-20", null],
  ["Votación", "2027-05-27T07:00", "2027-05-27T15:00"],
  ["Reclamaciones", "2027-05-28", "2027-05-30"],
  ["Cierre", "2027-06-04", null],
]

const etapas = (enCurso: number) =>
  FECHAS.map(([etapa, desde, hasta], i) => ({
    etapa,
    desde,
    hasta,
    estado: (i < enCurso ? "FINALIZADA" : i === enCurso ? "EN_CURSO" : "PROXIMA") as EstadoEtapa,
  }))

const calendario = (enCurso: number) => ({ version: 2, cambio: "Se movió la votación del 26 al 27 de mayo.", etapas: etapas(enCurso) })

const BASE: ConvocatoriaPublica = {
  eleccion: 1,
  proceso: "Personero estudiantil 2027",
  nombre: "Personero estudiantil 2027",
  establecimiento: "IE Central",
  metodo: "VOTACION",
  estado: "ABIERTA",
  reglamentoUrl: "/api/files/convocatorias/1/reglamento",
  calendario: calendario(4),
  candidaturas: [
    { nombre: "Sara Gil", propuesta: "Más espacios de deporte y arte en el recreo.", fotoUrl: null },
    { nombre: "Ana Ruiz", propuesta: "Biblioteca abierta en las tardes.", fotoUrl: null },
  ],
  resultados: null,
  puedeVotar: true,
  puedeReclamar: false,
}

const PROVISIONALES: ConvocatoriaPublica = {
  ...BASE,
  estado: "PROVISIONALES",
  calendario: calendario(5),
  puedeVotar: false,
  puedeReclamar: true,
  resultados: {
    conteo: {
      habilitados: 420,
      votosAceptados: 312,
      participacion: 74.29,
      abstencion: 108,
      porCandidatura: [
        { nombre: "Sara Gil", votos: 150, porcentaje: 48.08 },
        { nombre: "Ana Ruiz", votos: 120, porcentaje: 38.46 },
      ],
      enBlanco: { nombre: "Voto en blanco", votos: 42, porcentaje: 13.46 },
    },
    acta: { version: 1, definitiva: false, url: "/api/comms/convocatorias/2/elecciones/1/acta" },
    reclamacionesHasta: "2027-05-30",
    elegidos: [],
  },
}

// Con mocks: /convocatoria/1 abierta, /2 resultados provisionales, /3 definitivos y /4 con dos elecciones.
const POR_ID: Record<string, ConvocatoriaPublica[]> = {
  "1": [BASE],
  "2": [PROVISIONALES],
  "3": [
    {
      ...PROVISIONALES,
      estado: "DEFINITIVOS",
      calendario: calendario(7),
      puedeReclamar: false,
      resultados: {
        ...PROVISIONALES.resultados!,
        acta: { version: 2, definitiva: true, url: "/api/comms/convocatorias/3/elecciones/1/acta" },
        reclamacionesHasta: null,
        elegidos: [
          { nombre: "Sara Gil", cargo: "TITULAR" },
          { nombre: "Ana Ruiz", cargo: "SUPLENTE" },
        ],
      },
    },
  ],
  "4": [
    { ...BASE, proceso: "Gobierno escolar 2027", nombre: "Personero", estado: "EN_ESCRUTINIO", calendario: calendario(5), puedeVotar: false },
    { ...BASE, eleccion: 2, proceso: "Gobierno escolar 2027", nombre: "Contralor", estado: "SUSPENDIDA", candidaturas: [], puedeVotar: false },
  ],
}

export const convocatoriaPublicaHandlers = [
  http.get("*/api/comms/convocatorias/:id", async ({ params }) => {
    await delay(200)
    const rows = POR_ID[String(params.id)]
    return rows ? HttpResponse.json({ rows }) : HttpResponse.json({ message: "No existe." }, { status: 404 })
  }),
]
