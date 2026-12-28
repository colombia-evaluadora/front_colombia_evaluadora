import { z } from "zod"

export const asistenciaSearchSchema = z.object({
  sede: z.coerce.number().optional().catch(undefined),
  // Día visible del calendario (YYYY-MM-DD): al volver se conserva el mes.
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
  // Pestaña "Asistencia por grupo" y sus filtros (Sección 7).
  vista: z.enum(["calendario", "grupo"]).optional().catch(undefined),
  grupo: z.coerce.number().optional().catch(undefined),
  // Id de la asignatura o "todas".
  asignatura: z.union([z.literal("todas"), z.coerce.number()]).optional().catch(undefined),
  periodo: z.coerce.number().optional().catch(undefined),
})
export type AsistenciaSearch = z.infer<typeof asistenciaSearchSchema>

// Ambas son necesarias para la pantalla, pero una URL inválida no debe tirar:
// si faltan, `AsistenciaManualPage` redirige al calendario.
export const asistenciaManualSearchSchema = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
  sede: z.coerce.number().optional().catch(undefined),
  // "Registrar sesión": la clase que se abre primero.
  grupo: z.coerce.number().optional().catch(undefined),
  asignatura: z.coerce.number().optional().catch(undefined),
  // La clase exacta cuando el [Área] tiene varias el mismo día (bloque, o actividad en preescolar).
  bloque: z.coerce.number().optional().catch(undefined),
  formativa: z.coerce.number().optional().catch(undefined),
  // Sección 7: Volver regresa a la pestaña desde la que se abrió la planilla.
  // "seguimiento": abierta desde «Ver agenda», siempre solo lectura.
  desde: z.enum(["calendario", "grupo", "seguimiento"]).optional().catch(undefined),
  periodo: z.coerce.number().optional().catch(undefined),
})
export type AsistenciaManualSearch = z.infer<typeof asistenciaManualSearchSchema>



// Planilla diaria (Regla 115): sin grupo o fecha vuelve al calendario.
export const asistenciaDiariaSearchSchema = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
  sede: z.coerce.number().optional().catch(undefined),
  grupo: z.coerce.number().optional().catch(undefined),
  desde: z.enum(["calendario", "grupo"]).optional().catch(undefined),
  periodo: z.coerce.number().optional().catch(undefined),
})
export type AsistenciaDiariaSearch = z.infer<typeof asistenciaDiariaSearchSchema>

// A.2.APR.3: la sesión con cambios por aprobar se identifica como en agruparPorSesion.
export const asistenciaRevisionSearchSchema = z.object({
  grupo: z.coerce.number().optional().catch(undefined),
  asignatura: z.coerce.number().optional().catch(undefined),
  // Actividad de la sesión formativa (preescolar); no se llama `actividad` para no chocar con la del Planeador (texto).
  formativa: z.coerce.number().optional().catch(undefined),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
  registro: z.enum(["clase", "diaria"]).optional().catch(undefined),
})
export type AsistenciaRevisionSearch = z.infer<typeof asistenciaRevisionSearchSchema>
