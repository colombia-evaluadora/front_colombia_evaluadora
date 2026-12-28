import { isWeekend, parseISO } from "date-fns"
import { z } from "zod"

import { formatDateTimeValue } from "@/lib/date-time-value"
import { fileTooLarge, invalidFileType, maxLength, required } from "@/lib/forms/messages"

import type { Etapa, TipoCompetencia, TipoEtapa, TipoEvaluado } from "@/features/evaluacion-desempeno/api/types"
import { validarEtapa } from "@/features/evaluacion-desempeno/lib/cronograma"
import {
  ACUERDOS_MAX,
  COMPROMISO_MAX,
  COMPROMISO_MIN,
  DESCRIPCION_EVIDENCIA_MAX,
  DESCRIPCION_EVIDENCIA_MIN,
  EVIDENCIA_ESPERADA_MAX,
  EVIDENCIA_ESPERADA_MIN,
  MAX_ARCHIVOS_EVIDENCIA,
  OBSERVACIONES_APOYO_MAX,
  OBSERVACIONES_APOYO_MIN,
  OBSERVACIONES_DECISION_MAX,
  OBSERVACIONES_DECISION_MIN,
  OBSERVACIONES_EVALUADOR_MAX,
  OBSERVACIONES_EVALUADOR_MIN,
  problemaArchivoEvidencia,
  OBSERVACIONES_EVALUADO_MAX,
} from "@/features/evaluacion-desempeno/lib/ficha"
import {
  CAUSAL_SOLICITUD_MAX,
  EXTENSIONES_SOPORTE_RECURSO,
  EXTENSIONES_SOPORTE_SOLICITUD,
  MAX_MB_SOPORTE_MI_EVALUACION,
  MAX_SOPORTES_RECURSO,
  MAX_SOPORTES_SOLICITUD,
  MOTIVOS_RECURSO_MAX,
} from "@/features/evaluacion-desempeno/lib/mi-evaluacion"
import { MOTIVO_MAX, MOTIVO_MIN, validarPeriodos } from "@/features/evaluacion-desempeno/lib/participantes"
import {
  MOTIVACION_RECURSO_MAX,
  MOTIVACION_SOLICITUD_MAX,
  problemasAjuste,
  type ValoracionAjuste,
} from "@/features/evaluacion-desempeno/lib/recursos"
import {
  ACCION_MAX,
  ACCION_MIN,
  AVANCE_MAX,
  AVANCE_MIN,
  LUGAR_MAX,
  LUGAR_MIN,
  OBSERVACIONES_GENERALES_MAX,
  PUNTAJE_MAX,
  PUNTAJE_MIN,
  RESPONSABLE_MAX,
  RESPONSABLE_MIN,
  SUSTENTO_MAX,
  SUSTENTO_MIN,
} from "@/features/evaluacion-desempeno/lib/valoracion"

// --- Búsquedas en la URL ------------------------------------------------------------------------------------

export const PESTANAS_CONFIGURACION = ["protocolos", "cronograma", "parametros"] as const
export type PestanaConfiguracion = (typeof PESTANAS_CONFIGURACION)[number]

/** Configuración (D.5): la pestaña y los filtros del listado de protocolos viven en la URL. */
export const configuracionDesempenoSearchSchema = z.object({
  pestana: z.enum(PESTANAS_CONFIGURACION).optional().catch(undefined),
  buscar: z.string().optional().catch(undefined),
  estado: z.enum(["ACTIVO", "INACTIVO"]).optional().catch(undefined),
  anio: z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
  calendario: z.string().optional().catch(undefined),
  page: z.coerce.number().int().min(0).catch(0).default(0),
  pageSize: z.coerce.number().int().min(1).catch(50).default(50),
})

/** Agregar protocolo: `desde` es el protocolo usado del que se crea la versión nueva (Regla 6). */
export const agregarProtocoloSearchSchema = z.object({
  desde: z.coerce.number().int().optional().catch(undefined),
})

// --- Formularios --------------------------------------------------------------------------------------------

export const protocoloFormSchema = z.object({
  nombre: z.string().trim().min(1, required("El nombre")).max(100, maxLength(100, "El nombre")),
  version: z.string().trim().min(1, required("La versión", { femenino: true })).max(20, maxLength(20, "La versión")),
  actoAdopcion: z.string().trim().min(1, required("El acto de adopción")).min(5, "Entre 5 y 200 caracteres.").max(200, maxLength(200, "El acto de adopción")),
  vigenteDesde: z.string().min(1, required("La fecha de vigencia", { femenino: true })),
})
export type ProtocoloFormValues = z.infer<typeof protocoloFormSchema>

export interface CompetenciaFormValues {
  nombre: string
  tipo: TipoCompetencia | ""
  aplicaA: string[]
  areaGestion: string
  descriptor: string
  peso: number
}

export const competenciaFormSchema = z
  .object({
    nombre: z.string().trim().min(1, required("El nombre")).min(3, "Entre 3 y 100 caracteres.").max(100, maxLength(100, "El nombre")),
    tipo: z.enum(["FUNCIONAL", "COMPORTAMENTAL", ""]),
    aplicaA: z.array(z.string()),
    areaGestion: z.string(),
    descriptor: z.string().trim().min(10, "Entre 10 y 1000 caracteres.").max(1000, maxLength(1000, "El descriptor")),
    peso: z.number({ error: required("El peso") }),
  })
  .superRefine((v, ctx) => {
    if (!v.tipo) ctx.addIssue({ code: "custom", path: ["tipo"], message: required("El tipo de competencia") })
    if (v.aplicaA.length === 0) ctx.addIssue({ code: "custom", path: ["aplicaA"], message: "Elija al menos un tipo de evaluado." })
    const soloOrientador = v.aplicaA.length === 1 && v.aplicaA[0] === "DOCENTE_ORIENTADOR"
    if (v.tipo === "FUNCIONAL" && !v.areaGestion && !soloOrientador)
      ctx.addIssue({ code: "custom", path: ["areaGestion"], message: required("El área de gestión") })
    if (Number.isNaN(v.peso)) ctx.addIssue({ code: "custom", path: ["peso"], message: required("El peso") })
    else if (!Number.isInteger(v.peso) || v.peso < 1 || v.peso > 100) ctx.addIssue({ code: "custom", path: ["peso"], message: "Entre 1 y 100." })
  })

export interface EtapaFormValues {
  /** Código de `ED_TIPO_ETAPA`, o vacío mientras no se elige. */
  tipo: string
  nombre: string
  inicio: string
  fin: string
  peso: number
}

/** Etapa del cronograma: las reglas que miran las demás etapas (cupo por tipo, cruces) salen de `validarEtapa`. */
export const makeEtapaFormSchema = (otras: Etapa[], etiquetas: Partial<Record<TipoEtapa, string>>) =>
  z
    .object({
      tipo: z.string(),
      nombre: z.string(),
      inicio: z.string(),
      fin: z.string(),
      // Vacío es NaN: las etapas sin peso lo envían así; si es obligatorio lo dice validarEtapa.
      peso: z.number().or(z.nan()),
    })
    .superRefine((v, ctx) => {
      if (!v.tipo) {
        ctx.addIssue({ code: "custom", path: ["tipo"], message: required("La etapa", { femenino: true }) })
        return
      }
      const etapa: Etapa = {
        id: null,
        tipo: v.tipo as TipoEtapa,
        nombre: v.nombre,
        inicio: v.inicio,
        fin: v.fin,
        peso: Number.isNaN(v.peso) ? null : v.peso,
      }
      for (const [campo, mensaje] of Object.entries(validarEtapa(etapa, otras, etiquetas))) {
        ctx.addIssue({ code: "custom", path: [campo], message: mensaje })
      }
    })

const dias = (etiqueta: string) =>
  z.number({ error: required(etiqueta) }).int("Debe ser un número entero.").min(1, "Debe ser mayor que cero.").max(30, "Hasta 30 días.")

export const parametrosFormSchema = z.object({
  diasResolverRecursos: dias("Los días para resolver recursos"),
  diasDecidirImpedimento: dias("Los días para decidir un impedimento"),
  diasDecidirRecusacion: dias("Los días para decidir una recusación"),
  plazoInterponerRecursos: dias("El plazo para interponer recursos"),
  diasAbrirNotificacionElectronica: dias("Los días para abrir la notificación electrónica").max(15, "Hasta 15 días."),
  diasFijacionEdicto: dias("Los días de fijación del edicto"),
  diasRecordatorioRecurso: dias("Los días del recordatorio de recurso"),
  grupoMinimoResultados: z.number({ error: required("El grupo mínimo") }).int().min(3, "Entre 3 y 20.").max(20, "Entre 3 y 20."),
})
  .refine((v) => v.diasRecordatorioRecurso <= v.diasResolverRecursos, {
    path: ["diasRecordatorioRecurso"],
    message: "No puede superar los días para resolver recursos.",
  })

// --- Ciclos y participantes (D.1) ---------------------------------------------------------------------------

export const PESTANAS_CICLOS = ["establecimientos", "rectores"] as const
export type PestanaCiclos = (typeof PESTANAS_CICLOS)[number]

const ESTADOS_CICLO = ["PROGRAMADO", "ABIERTO", "CERRADO"] as const
const ESTADOS_EVALUACION = ["EN_SEGUIMIENTO", "VALORADA", "NOTIFICADA", "EN_RECURSO", "EN_FIRME", "EXCLUIDA", "ANULADA"] as const
const TIPOS_EVALUADO = ["DOCENTE", "DOCENTE_ORIENTADOR", "COORDINADOR", "RECTOR"] as const

/**
 * Ciclos (D.1.CIC.1; territorial D.1.REC.1 y 2): pestaña de la vista territorial y filtros en la URL. `estado` filtra
 * el estado del ciclo; `estadoEvaluacion` y `evaluador`, la pestaña Ciclo de rectores.
 */
export const ciclosDesempenoSearchSchema = z.object({
  pestana: z.enum(PESTANAS_CICLOS).optional().catch(undefined),
  buscar: z.string().optional().catch(undefined),
  anio: z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
  calendario: z.string().optional().catch(undefined),
  estado: z.enum(ESTADOS_CICLO).optional().catch(undefined),
  estadoEvaluacion: z.enum(ESTADOS_EVALUACION).optional().catch(undefined),
  evaluador: z.coerce.number().int().optional().catch(undefined),
  page: z.coerce.number().int().min(0).catch(0).default(0),
  pageSize: z.coerce.number().int().min(1).catch(50).default(50),
})

export const PESTANAS_CICLO = ["avance", "participantes"] as const
export type PestanaCiclo = (typeof PESTANAS_CICLO)[number]

/** Detalle del ciclo (D.1.CIC.5) con la pestaña Participantes (D.1.PAR.1) y sus filtros. */
export const cicloDetalleSearchSchema = z.object({
  pestana: z.enum(PESTANAS_CICLO).optional().catch(undefined),
  buscar: z.string().optional().catch(undefined),
  tipo: z.enum(TIPOS_EVALUADO).optional().catch(undefined),
  elegible: z.enum(["S", "N"]).optional().catch(undefined),
  page: z.coerce.number().int().min(0).catch(0).default(0),
  pageSize: z.coerce.number().int().min(1).catch(50).default(50),
})

const motivoLibre = (etiqueta: string) =>
  z
    .string()
    .trim()
    .min(1, required(etiqueta))
    .min(MOTIVO_MIN, `${etiqueta} debe tener al menos ${MOTIVO_MIN} caracteres.`)
    .max(MOTIVO_MAX, maxLength(MOTIVO_MAX, etiqueta))

export const MAX_SOPORTES = 3
export const MAX_MB_SOPORTE = 10
export const EXTENSIONES_SOPORTE = ["pdf", "jpg", "jpeg", "png"]

/** Soporte de excluir y reincorporar: de 1 a 3 archivos de 10 MB, PDF e imágenes (D.1.PAR.4 y 6). */
export const soportesSchema = (etiqueta: string) =>
  z
    .array(z.custom<File>())
    .min(1, `Adjunte ${etiqueta}.`)
    .max(MAX_SOPORTES, `Puede adjuntar hasta ${MAX_SOPORTES} archivos.`)
    .refine((fs) => fs.every((f) => EXTENSIONES_SOPORTE.includes(f.name.split(".").pop()?.toLowerCase() ?? "")), invalidFileType("PDF, JPG o PNG"))
    .superRefine((fs, ctx) => {
      const grande = fs.find((f) => f.size > MAX_MB_SOPORTE * 1024 * 1024)
      if (grande) ctx.addIssue({ code: "custom", message: fileTooLarge(MAX_MB_SOPORTE, grande.size) })
    })

export interface AbrirCicloFormValues {
  establecimientoId: number
  anio: string
  calendario: string
}

export const abrirCicloFormSchema = z.object({
  establecimientoId: z.number().min(1, required("El establecimiento")),
  anio: z.string().regex(/^\d{4}$/, "Escriba el año con cuatro dígitos."),
  calendario: z.string().min(1, required("El calendario")),
})

export const reabrirCicloFormSchema = z.object({ motivo: motivoLibre("El motivo") })

export const excluirFormSchema = z.object({
  motivo: z.string().min(1, required("El motivo de exclusión")),
  soportes: soportesSchema("el soporte de la exclusión"),
})

export const reincorporarFormSchema = z.object({
  motivo: motivoLibre("El motivo de la reincorporación"),
  soportes: soportesSchema("el soporte de la reincorporación"),
})

export interface PeriodoFormValues {
  /** Clave estable de la fila del constructor (no viaja). */
  clave: number
  inicio: string
  fin: string
  tipo: string
}

export interface AgregarParticipanteFormValues {
  funcionarioId: number
  condicion: string
  periodos: PeriodoFormValues[]
  motivo: string
}

/** Agregar participante (D.1.PAR.3): los períodos se validan contra el año escolar del ciclo. */
export const makeAgregarParticipanteSchema = (rango: { desde: string; hasta: string }) =>
  z
    .object({
      funcionarioId: z.number().min(1, required("El funcionario")),
      condicion: z.string().min(1, required("La condición de vinculación", { femenino: true })),
      periodos: z.array(z.object({ clave: z.number(), inicio: z.string(), fin: z.string(), tipo: z.string() })),
      motivo: motivoLibre("El motivo de la inclusión"),
    })
    .superRefine((v, ctx) => {
      if (v.periodos.length === 0) ctx.addIssue({ code: "custom", path: ["periodos"], message: "Agregue al menos un período de servicio." })
      validarPeriodos(
        v.periodos.map((p) => ({ inicio: p.inicio, fin: p.fin, tipo: (p.tipo || undefined) as TipoEvaluado | undefined })),
        rango,
      ).forEach((errores, i) => {
        for (const [campo, mensaje] of Object.entries(errores)) ctx.addIssue({ code: "custom", path: ["periodos", i, campo], message: mensaje })
      })
    })

export const designarApoyoFormSchema = z
  .object({
    funcionarios: z.array(z.number()).min(1, "Elija al menos un funcionario."),
    alcance: z.enum(["CICLO", "EVALUACION", "SEDE_JORNADA"]),
    sedeJornada: z.string(),
  })
  .refine((v) => v.alcance !== "SEDE_JORNADA" || v.sedeJornada !== "", {
    path: ["sedeJornada"],
    message: required("La sede y jornada", { femenino: true }),
  })

export const evaluadorRectoresFormSchema = z
  .object({
    asignarPor: z.enum(["GRUPO", "RECTOR"]),
    establecimientos: z.array(z.number()),
    evaluaciones: z.array(z.number()),
    usuarioId: z.number().min(1, required("El evaluador de rectores")),
    acto: z.string().max(200, maxLength(200, "El acto de designación")).refine((v) => !v.trim() || v.trim().length >= 5, "Entre 5 y 200 caracteres."),
  })
  .superRefine((v, ctx) => {
    if (v.asignarPor === "GRUPO" && v.establecimientos.length === 0) {
      ctx.addIssue({ code: "custom", path: ["establecimientos"], message: "Elija al menos un establecimiento." })
    }
    if (v.asignarPor === "RECTOR" && v.evaluaciones.length === 0) {
      ctx.addIssue({ code: "custom", path: ["evaluaciones"], message: "Elija al menos un rector." })
    }
  })

export const superiorJerarquicoFormSchema = z.object({
  aplicaA: z.enum(["CICLO_RECTORES", "ESTABLECIMIENTOS"]),
  usuarioId: z.number().min(1, required("El superior jerárquico")),
  acto: z.string().max(200, maxLength(200, "El acto de designación")).refine((v) => !v.trim() || v.trim().length >= 5, "Entre 5 y 200 caracteres."),
})

// --- Evaluaciones y ficha (D.2) -------------------------------------------------------------------------------

/** Evaluaciones (D.2.LIS.1 y 2): filtros Ciclo, Estado, Tipo de evaluado y Con pendientes en la URL. */
export const evaluacionesSearchSchema = z.object({
  buscar: z.string().optional().catch(undefined),
  ciclo: z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
  estado: z.enum(ESTADOS_EVALUACION).optional().catch(undefined),
  tipo: z.enum(TIPOS_EVALUADO).optional().catch(undefined),
  pendientes: z.enum(["S", "N"]).optional().catch(undefined),
  page: z.coerce.number().int().min(0).catch(0).default(0),
  pageSize: z.coerce.number().int().min(1).catch(50).default(50),
})

/** Pestañas de la ficha en la URL (`?pestana=`): la que no recibe la función cae en el Resumen. */
export const PESTANAS_FICHA_URL = [
  "resumen",
  "compromisos",
  "evidencias",
  "seguimientos",
  "valoracion-preliminar",
  "valoracion",
  "notificacion",
  "plan",
  "anteriores",
] as const
export type PestanaFichaUrl = (typeof PESTANAS_FICHA_URL)[number]

export const fichaEvaluacionSearchSchema = z.object({
  pestana: z.enum(PESTANAS_FICHA_URL).optional().catch(undefined),
})

/** Anular (D.2.LIS.4): motivo con contador. */
export const anularFormSchema = z.object({ motivo: motivoLibre("El motivo") })

/** Anular por decisión de autoridad (D.2.LIS.6): motivo y soporte de la decisión (de 1 a 3 archivos). */
export const anularAutoridadFormSchema = z.object({
  motivo: motivoLibre("El motivo"),
  soportes: soportesSchema("el soporte de la decisión"),
})

/** Reasignar al evaluador (D.2.FIC.9). */
export const reasignarFormSchema = z.object({
  evaluadorId: z.number().min(1, required("El evaluador sustituto")),
  motivo: motivoLibre("El motivo"),
})

const textoEntre = (etiqueta: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(1, required(etiqueta))
    .min(min, `${etiqueta} debe tener al menos ${min} caracteres.`)
    .max(max, maxLength(max, etiqueta))

/** Proponer compromiso (D.2.FIC.10). La fecha de revisión es opcional y va dentro del año escolar del ciclo. */
export const makeCompromisoFormSchema = (rango: { desde: string; hasta: string }) =>
  z
    .object({
      competenciaId: z.number().min(1, required("La competencia", { femenino: true })),
      fechaRevision: z.string(),
      compromiso: textoEntre("El compromiso", COMPROMISO_MIN, COMPROMISO_MAX),
      evidenciaEsperada: textoEntre("La evidencia esperada", EVIDENCIA_ESPERADA_MIN, EVIDENCIA_ESPERADA_MAX),
    })
    .superRefine((v, ctx) => {
      if (v.fechaRevision && (v.fechaRevision < rango.desde || v.fechaRevision > rango.hasta)) {
        ctx.addIssue({ code: "custom", path: ["fechaRevision"], message: "La fecha de revisión va dentro del año escolar del ciclo." })
      }
    })

/** Aceptar o devolver un compromiso (D.2.FIC.11): las observaciones solo se piden al devolver. */
export const decisionCompromisoFormSchema = z
  .object({ decision: z.enum(["ACEPTAR", "DEVOLVER", ""]), observaciones: z.string() })
  .superRefine((v, ctx) => {
    if (!v.decision) ctx.addIssue({ code: "custom", path: ["decision"], message: required("La decisión", { femenino: true }) })
    if (v.decision !== "DEVOLVER") return
    const r = textoEntre("Las observaciones", OBSERVACIONES_DECISION_MIN, OBSERVACIONES_DECISION_MAX).safeParse(v.observaciones)
    if (!r.success) ctx.addIssue({ code: "custom", path: ["observaciones"], message: r.error.issues[0].message })
  })

/** Aportar evidencia (D.2.FIC.12): fecha dentro del año escolar y no futura, una o más competencias, hasta 5 archivos. */
export const makeEvidenciaFormSchema = (rango: { desde: string; hasta: string }, hoy: string) =>
  z
    .object({
      tipo: z.string().min(1, required("El tipo de evidencia")),
      fecha: z.string().min(1, required("La fecha de la evidencia", { femenino: true })),
      competencias: z.array(z.number()).min(1, "Elija al menos una competencia."),
      descripcion: textoEntre("La descripción", DESCRIPCION_EVIDENCIA_MIN, DESCRIPCION_EVIDENCIA_MAX),
      archivos: z.array(z.custom<File>()).max(MAX_ARCHIVOS_EVIDENCIA, `Puede adjuntar hasta ${MAX_ARCHIVOS_EVIDENCIA} archivos.`),
    })
    .superRefine((v, ctx) => {
      if (v.fecha && (v.fecha < rango.desde || v.fecha > rango.hasta)) {
        ctx.addIssue({ code: "custom", path: ["fecha"], message: "La fecha va dentro del año escolar del ciclo." })
      } else if (v.fecha && v.fecha > hoy) {
        ctx.addIssue({ code: "custom", path: ["fecha"], message: "La fecha no puede ser futura." })
      }
      const malo = v.archivos.map(problemaArchivoEvidencia).find(Boolean)
      if (malo) ctx.addIssue({ code: "custom", path: ["archivos"], message: malo })
    })

/**
 * Registrar seguimiento (D.2.FIC.14 y 14a): el evaluador escribe sus observaciones (20 a 2000) y los acuerdos; el apoyo,
 * solo sus observaciones. La fecha va desde el inicio de la etapa hasta hoy.
 */
export const makeSeguimientoFormSchema = (funcion: "EVALUADOR" | "APOYO", desde: string, hoy: string) =>
  z
    .object({ fecha: z.string(), observaciones: z.string(), acuerdos: z.string() })
    .superRefine((v, ctx) => {
      if (!v.fecha) ctx.addIssue({ code: "custom", path: ["fecha"], message: required("La fecha", { femenino: true }) })
      else if (v.fecha < desde) ctx.addIssue({ code: "custom", path: ["fecha"], message: "La fecha no puede ser anterior al inicio de la etapa." })
      else if (v.fecha > hoy) ctx.addIssue({ code: "custom", path: ["fecha"], message: "La fecha no puede ser futura." })
      const obs =
        funcion === "EVALUADOR"
          ? textoEntre("Las observaciones del evaluador", OBSERVACIONES_EVALUADOR_MIN, OBSERVACIONES_EVALUADOR_MAX)
          : textoEntre("Las observaciones del apoyo", OBSERVACIONES_APOYO_MIN, OBSERVACIONES_APOYO_MAX)
      const r = obs.safeParse(v.observaciones)
      if (!r.success) ctx.addIssue({ code: "custom", path: ["observaciones"], message: r.error.issues[0].message })
      if (funcion === "EVALUADOR" && v.acuerdos.trim().length > ACUERDOS_MAX) {
        ctx.addIssue({ code: "custom", path: ["acuerdos"], message: maxLength(ACUERDOS_MAX, "Los acuerdos") })
      }
    })

// --- Valoración, preliminar, notificación y plan (D.2.FIC.5 a 20) -------------------------------------------

const competenciaEscritaSchema = z.object({
  competenciaId: z.number(),
  puntaje: z.string(),
  sustento: z.string(),
  evidencias: z.array(z.number()),
})

/**
 * Puntajes y sustentos de una valoración (D.2.FIC.5) o de la preliminar del apoyo (D.2.FIC.20). Al guardar el borrador
 * se admite lo incompleto, pero lo escrito debe estar en rango; al registrar (o al enviar la preliminar) cada
 * competencia necesita puntaje de 1 a 100 y sustento de 20 a 1000. `modo` se lee al validar: el mismo formulario
 * tiene «Guardar borrador» y «Registrar».
 */
export const makeCompetenciasFormSchema = (modo: () => "borrador" | "completo", etiquetaPuntaje = "El puntaje") =>
  z
    .object({ competencias: z.array(competenciaEscritaSchema), observaciones: z.string() })
    .superRefine((v, ctx) => {
      const completo = modo() === "completo"
      v.competencias.forEach((c, i) => {
        const n = Number(c.puntaje)
        if (c.puntaje === "") {
          if (completo) ctx.addIssue({ code: "custom", path: ["competencias", i, "puntaje"], message: required(etiquetaPuntaje) })
        } else if (!Number.isInteger(n) || n < PUNTAJE_MIN || n > PUNTAJE_MAX) {
          ctx.addIssue({ code: "custom", path: ["competencias", i, "puntaje"], message: `${etiquetaPuntaje} va de ${PUNTAJE_MIN} a ${PUNTAJE_MAX}.` })
        }
        const largo = c.sustento.trim().length
        if (largo > SUSTENTO_MAX) ctx.addIssue({ code: "custom", path: ["competencias", i, "sustento"], message: maxLength(SUSTENTO_MAX, "El sustento") })
        else if (completo && largo === 0) ctx.addIssue({ code: "custom", path: ["competencias", i, "sustento"], message: required("El sustento") })
        else if (completo && largo < SUSTENTO_MIN) {
          ctx.addIssue({ code: "custom", path: ["competencias", i, "sustento"], message: `El sustento debe tener al menos ${SUSTENTO_MIN} caracteres.` })
        }
      })
      if (v.observaciones.trim().length > OBSERVACIONES_GENERALES_MAX) {
        ctx.addIssue({ code: "custom", path: ["observaciones"], message: maxLength(OBSERVACIONES_GENERALES_MAX, "Las observaciones generales") })
      }
    })

/**
 * Notificar (D.2.FIC.7 a 7b): cada tipo pide lo suyo. La desfijación del edicto la calcula el back, que también rechaza
 * los festivos.
 */
export const makeNotificarFormSchema = (ahora: () => string) =>
  z
    .object({ tipo: z.enum(["PERSONAL", "ELECTRONICA", "EDICTO", ""]), fechaHora: z.string(), lugar: z.string(), fijacion: z.string() })
    .superRefine((v, ctx) => {
      if (!v.tipo) ctx.addIssue({ code: "custom", path: ["tipo"], message: required("El tipo de notificación") })
      if (v.tipo === "PERSONAL") {
        if (!v.fechaHora) ctx.addIssue({ code: "custom", path: ["fechaHora"], message: required("La fecha y hora de la citación", { femenino: true }) })
        else if (v.fechaHora <= ahora()) {
          ctx.addIssue({ code: "custom", path: ["fechaHora"], message: "La citación debe ser posterior a la fecha y hora actuales." })
        } else if (isWeekend(parseISO(v.fechaHora))) {
          ctx.addIssue({ code: "custom", path: ["fechaHora"], message: "La citación debe ser en día hábil." })
        }
        const r = textoEntre("El lugar", LUGAR_MIN, LUGAR_MAX).safeParse(v.lugar)
        if (!r.success) ctx.addIssue({ code: "custom", path: ["lugar"], message: r.error.issues[0].message })
      }
      if (v.tipo === "EDICTO" && !v.fijacion) {
        ctx.addIssue({ code: "custom", path: ["fijacion"], message: required("La fecha de fijación del edicto", { femenino: true }) })
      }
    })

export const notificarFormSchema = makeNotificarFormSchema(() => formatDateTimeValue(new Date()))

/** Proponer acción (D.2.FIC.17): la fecha límite va después de la notificación. */
export const makeAccionFormSchema = (fechaMinima: string) =>
  z
    .object({
      competenciaId: z.number().min(1, required("La competencia a fortalecer", { femenino: true })),
      fechaLimite: z.string().min(1, required("La fecha límite", { femenino: true })),
      accion: textoEntre("La acción", ACCION_MIN, ACCION_MAX),
      responsable: textoEntre("El responsable", RESPONSABLE_MIN, RESPONSABLE_MAX),
    })
    .superRefine((v, ctx) => {
      if (v.fechaLimite && v.fechaLimite <= fechaMinima) {
        ctx.addIssue({ code: "custom", path: ["fechaLimite"], message: "La fecha límite va después de la notificación." })
      }
    })

/** Registrar avance (D.2.FIC.18): fecha desde la creación de la acción hasta hoy. */
export const makeAvanceFormSchema = (desde: string, hoy: string) =>
  z
    .object({
      fecha: z.string().min(1, required("La fecha", { femenino: true })),
      estado: z.string().min(1, required("El estado de la acción")),
      avance: textoEntre("El avance", AVANCE_MIN, AVANCE_MAX),
    })
    .superRefine((v, ctx) => {
      if (v.fecha && v.fecha < desde) ctx.addIssue({ code: "custom", path: ["fecha"], message: "La fecha no puede ser anterior a la acción." })
      else if (v.fecha && v.fecha > hoy) ctx.addIssue({ code: "custom", path: ["fecha"], message: "La fecha no puede ser futura." })
    })

// --- Mi evaluación (D.6; contrato §7) ---------------------------------------------------------------------------

/** Mi evaluación usa las mismas pestañas de la ficha en la URL (`?pestana=`); la que no recibe cae en el Resumen. */
export const miEvaluacionSearchSchema = fichaEvaluacionSearchSchema

/** Soportes opcionales: hasta `max` archivos de 10 MB de los tipos admitidos. */
const soportesOpcionales = (max: number, extensiones: string[], tipos: string) =>
  z
    .array(z.custom<File>())
    .max(max, `Puede adjuntar hasta ${max} archivos.`)
    .refine((fs) => fs.every((f) => extensiones.includes(f.name.split(".").pop()?.toLowerCase() ?? "")), invalidFileType(tipos))
    .superRefine((fs, ctx) => {
      const grande = fs.find((f) => f.size > MAX_MB_SOPORTE_MI_EVALUACION * 1024 * 1024)
      if (grande) ctx.addIssue({ code: "custom", message: fileTooLarge(MAX_MB_SOPORTE_MI_EVALUACION, grande.size) })
    })

/** Presentar recurso (D.6.MIE.3): tipo, motivos (hasta 3000) y hasta 5 soportes (PDF, imágenes y documentos de oficina). */
export const recursoFormSchema = z.object({
  tipo: z.enum(["REPOSICION", "APELACION", ""]).refine((v) => v !== "", required("El tipo de recurso")),
  motivos: z.string().trim().min(1, "Escriba los motivos del recurso.").min(20, "Mínimo 20 caracteres.").max(MOTIVOS_RECURSO_MAX, maxLength(MOTIVOS_RECURSO_MAX)),
  soportes: soportesOpcionales(MAX_SOPORTES_RECURSO, EXTENSIONES_SOPORTE_RECURSO, "PDF, imágenes o documentos de oficina"),
})

/** Presentar solicitud sobre el evaluador (recusación, D.6.MIE.4): causal y hechos (hasta 1000) y hasta 3 soportes. */
export const recusacionFormSchema = z.object({
  causal: z.string().trim().min(1, "Escriba la causal y los hechos.").min(20, "Mínimo 20 caracteres.").max(CAUSAL_SOLICITUD_MAX, maxLength(CAUSAL_SOLICITUD_MAX)),
  soportes: soportesOpcionales(MAX_SOPORTES_SOLICITUD, EXTENSIONES_SOPORTE_SOLICITUD, "PDF, JPG o PNG"),
})

/** Observaciones del evaluado sobre un seguimiento (D.6.MIE.12): hasta 1000. */
export const observacionesEvaluadoFormSchema = z.object({
  observaciones: z
    .string()
    .trim()
    .min(1, "Escriba sus observaciones.")
    .max(OBSERVACIONES_EVALUADO_MAX, maxLength(OBSERVACIONES_EVALUADO_MAX)),
})

// --- Recursos y solicitudes sobre el evaluador (D.3; contrato §5) -----------------------------------------------

export const PESTANAS_RECURSOS = ["recursos", "solicitudes"] as const
export type PestanaRecursos = (typeof PESTANAS_RECURSOS)[number]

/**
 * Recursos y solicitudes (D.3.REC.1 y D.3.SOL.1): la pestaña y los filtros de cada una en la URL. `estado` filtra los
 * recursos (Presentado, Resuelto); `tipo` y `estadoSolicitud`, las solicitudes.
 */
export const recursosSolicitudesSearchSchema = z.object({
  pestana: z.enum(PESTANAS_RECURSOS).optional().catch(undefined),
  buscar: z.string().optional().catch(undefined),
  estado: z.enum(["PRESENTADO", "RESUELTO"]).optional().catch(undefined),
  tipo: z.enum(["IMPEDIMENTO", "RECUSACION"]).optional().catch(undefined),
  estadoSolicitud: z.enum(["PRESENTADA", "DECIDIDA"]).optional().catch(undefined),
  /** Recurso abierto en el modal de Ver detalle (la ruta vieja `detalle/$id` redirige aquí). */
  recurso: z.coerce.number().int().positive().optional().catch(undefined),
  page: z.coerce.number().int().min(0).catch(0).default(0),
  pageSize: z.coerce.number().int().min(1).catch(50).default(50),
})

const motivacion = (max: number) =>
  z.string().trim().min(1, "Escriba la motivación de la decisión.").min(20, "Mínimo 20 caracteres.").max(max, maxLength(max, "La motivación"))

/** Resolver recurso (D.3.REC.2 y 2a): ninguna decisión marcada al abrir; motivación hasta 3000. */
export const resolverRecursoFormSchema = z.object({
  decision: z.enum(["CONFIRMA", "MODIFICA", ""]).refine((v) => v !== "", required("La decisión del recurso", { femenino: true })),
  motivacion: motivacion(MOTIVACION_RECURSO_MAX),
})

export interface AjusteFormValues {
  /** Ids de las valoraciones que se ajustan (de una a tres). */
  seleccion: number[]
  /** Todas las valoraciones registradas, con los puntajes de la versión vigente como punto de partida. */
  ajustes: { valoracionId: number; competencias: { competenciaId: number; puntaje: string; sustento: string }[] }[]
  motivacion: string
}

/**
 * Valoración ajustada (D.3.REC.4): de una a tres valoraciones, puntaje de 1 a 100 y sustento en cada competencia que
 * cambia, al menos un cambio y la motivación. Las reglas son las de `problemasAjuste` (las mismas del mock); cada
 * problema va al campo que lo causa.
 */
export const makeAjusteFormSchema = (valoraciones: ValoracionAjuste[]) =>
  z
    .object({
      seleccion: z.array(z.number()),
      ajustes: z.array(
        z.object({
          valoracionId: z.number(),
          competencias: z.array(z.object({ competenciaId: z.number(), puntaje: z.string(), sustento: z.string() })),
        }),
      ),
      motivacion: motivacion(MOTIVACION_RECURSO_MAX),
    })
    .superRefine((v, ctx) => {
      const elegidas = v.ajustes.map((a, i) => ({ a, i })).filter(({ a }) => v.seleccion.includes(a.valoracionId))
      const problemas = problemasAjuste(
        valoraciones,
        elegidas.map(({ a }) => ({
          valoracionId: a.valoracionId,
          competencias: a.competencias.map((c) => ({ id: c.competenciaId, puntaje: c.puntaje.trim() === "" ? null : Number(c.puntaje), sustento: c.sustento })),
        })),
      )
      for (const p of problemas) {
        if (p.ajuste == null) ctx.addIssue({ code: "custom", message: p.mensaje, path: ["seleccion"] })
        else ctx.addIssue({ code: "custom", message: p.mensaje, path: ["ajustes", elegidas[p.ajuste].i, "competencias", p.competencia!, p.campo!] })
      }
    })

/** Presentar impedimento (D.3.SOL.3): evaluación de su lista, causal y hechos hasta 1000 y hasta 3 soportes. */
export const impedimentoFormSchema = z.object({
  evaluacionId: z.number().min(1, required("La evaluación", { femenino: true })),
  causal: z.string().trim().min(1, "Escriba la causal y los hechos.").min(20, "Mínimo 20 caracteres.").max(CAUSAL_SOLICITUD_MAX, maxLength(CAUSAL_SOLICITUD_MAX)),
  soportes: soportesOpcionales(MAX_SOPORTES_SOLICITUD, EXTENSIONES_SOPORTE_SOLICITUD, "PDF, JPG o PNG"),
})

/** Decidir la solicitud (D.3.SOL.2): Aceptada pide el evaluador sustituto; motivación hasta 1000. */
export const decidirSolicitudFormSchema = z
  .object({
    decision: z.enum(["ACEPTADA", "RECHAZADA", ""]),
    sustitutoId: z.number(),
    motivacion: motivacion(MOTIVACION_SOLICITUD_MAX),
  })
  .superRefine((v, ctx) => {
    if (v.decision === "") ctx.addIssue({ code: "custom", message: required("La decisión", { femenino: true }), path: ["decision"] })
    if (v.decision === "ACEPTADA" && !v.sustitutoId) ctx.addIssue({ code: "custom", message: required("El evaluador sustituto"), path: ["sustitutoId"] })
  })

// --- Consolidado (D.4; contrato §6) ------------------------------------------------------------------------------

export const PESTANAS_CONSOLIDADO = ["avance", "resultados"] as const
export type PestanaConsolidado = (typeof PESTANAS_CONSOLIDADO)[number]

/**
 * Consolidado (D.4.CON.1 y 2): la pestaña, el texto («Buscar por establecimiento»), el Ciclo (año) y «Agrupar por»
 * de los resultados en la URL. Sin Ciclo se ven todos los ciclos del alcance.
 */
export const consolidadoSearchSchema = z.object({
  pestana: z.enum(PESTANAS_CONSOLIDADO).optional().catch(undefined),
  buscar: z.string().optional().catch(undefined),
  ciclo: z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
  agrupar: z.enum(["ESTABLECIMIENTO", "SEDE", "TIPO_EVALUADO", "AREA_GESTION"]).optional().catch(undefined),
  page: z.coerce.number().int().min(0).catch(0).default(0),
  pageSize: z.coerce.number().int().min(1).catch(50).default(50),
})

/** Encuestas del ciclo (D.7.ENC.1): `?ciclo=` elige el ciclo; sin él, el más reciente. */
export const encuestasCicloSearchSchema = z.object({
  ciclo: z.coerce.number().optional().catch(undefined),
  buscar: z.string().optional().catch(undefined),
  estado: z.enum(["ABIERTO", "CERRADO"]).optional().catch(undefined),
  page: z.coerce.number().catch(0).default(0),
  pageSize: z.coerce.number().catch(10).default(10),
})

/** Respuesta en el portal (D.7.ENC.3 y 4): el estudiante por quien se responde. */
export const portalEncuestaSearchSchema = z.object({
  estudiante: z.coerce.number().optional().catch(undefined),
})
