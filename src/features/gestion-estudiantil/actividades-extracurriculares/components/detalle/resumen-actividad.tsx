import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"

import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import type { ActividadDetalle } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { textoCupos } from "@/features/gestion-estudiantil/actividades-extracurriculares/utils/formatos-actividad"

/**
 * Resumen de la actividad (G.5.ACT.DET.1) en `FichaDatos` (etiqueta gris y valor, dos pares por fila; CLAUDE.md §13):
 * responsable, sede, jornada, grados, cupos, horario, fechas y asistencia; la entidad y el supervisor externos si los
 * hay, y la descripción a todo el ancho.
 */
export function ResumenActividad({ actividad: a }: { actividad: ActividadDetalle }) {
  const datos: DatoFicha[] = [
    { etiqueta: "Responsable", valor: a.responsable_nombre },
    { etiqueta: "Cupos", valor: <strong className="font-semibold">{textoCupos(a)}</strong> },
    { etiqueta: "Sede", valor: a.sede_nombre },
    { etiqueta: "Jornada", valor: a.jornada_nombre },
    { etiqueta: "Grados", valor: a.grados.map((g) => g.nombre).join(", ") || "—" },
    { etiqueta: "Registra asistencia", valor: a.registra_asistencia ? "Sí" : "No" },
    // Fechas antes que Horario: el horario (el texto más largo) queda en la celda que se estira al final de la fila.
    { etiqueta: "Fechas", valor: `${formatFecha(a.fecha_inicio)} a ${formatFecha(a.fecha_fin)}` },
    { etiqueta: "Horario", valor: a.horario || "—" },
  ]
  if (a.entidad_externa || a.supervisor_externo)
    datos.push(
      { etiqueta: "Entidad externa", valor: a.entidad_externa || "—" },
      { etiqueta: "Supervisor externo", valor: a.supervisor_externo || "—" },
    )
  if (a.descripcion) datos.push({ etiqueta: "Descripción", valor: a.descripcion, ancho: true })

  return (
    <section aria-label="Resumen de la actividad">
      <FichaDatos datos={datos} pares={3} compacta />
    </section>
  )
}
