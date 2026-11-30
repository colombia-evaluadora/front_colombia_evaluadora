/**
 * Registra los handlers de la outbox al arrancar (import por efecto). Sin
 * esto, una op guardada de una sesión anterior no se podría enviar hasta
 * abrir su pantalla (las rutas cargan lazy).
 */
import { toast } from "sonner"

import { configureOutbox } from "@/lib/offline/outbox/engine"

import "@/features/academic-management/asistencia/api/mutations/use-asistencia-registrar-mutation"
import "@/features/academic-management/asistencia/api/mutations/use-asistencia-editar-mutation"
import "@/features/planeador/api/mutations/use-calificar-celda"
import "@/features/planeador/api/mutations/use-calificar-bulk"
import "@/features/planeador/api/mutations/use-observar-estudiante"
import "@/features/planeador/api/mutations/use-estado-resultado"
import "@/features/planeador/api/mutations/use-asistencia-actividad"
import "@/features/planeador/api/mutations/use-observacion-soporte"
// Fase 3: pasos de las sagas de actividad/unidad (se reanudan tras recargar).
import "@/features/planeador/offline/saga-handlers"
// Fase 4 (`add-offline-rest`): referentes curriculares y observaciones de informes.
import "@/features/academic-management/curricular-references/api/mutations/use-statement-mutations"
import "@/features/academic-management/curricular-references/api/mutations/use-toggle-status"
import "@/features/academic-management/reports/api/mutations/use-observacion"
// Fase 2 (escritura offline por módulo): Observador.
import "@/features/gestion-estudiantil/observador/api/mutations/anotaciones"
import "@/features/gestion-estudiantil/observador/api/firmado"
// Fase 2: Matrícula.
import "@/features/coverage/matricula/api/mutations/create-matricula"
import "@/features/coverage/matricula/api/mutations/update-matricula"
import "@/features/coverage/matricula/api/mutations/save-matricula-asignaturas"
import "@/features/coverage/matricula/api/mutations/add-matricula-documento"
import "@/features/coverage/matricula/api/mutations/subir-hoja-firmada"
import "@/features/coverage/matricula/api/mutations/marcar-simpade"
// Fase 2: Gestión estudiantil (citaciones y compromisos, observaciones, reconocimientos, actividades).
import "@/features/gestion-estudiantil/citaciones/api/mutations/aceptacion-presencial"
import "@/features/gestion-estudiantil/citaciones/api/mutations/cancelar-citacion"
import "@/features/gestion-estudiantil/citaciones/api/mutations/crear-citacion"
import "@/features/gestion-estudiantil/citaciones/api/mutations/crear-compromiso"
import "@/features/gestion-estudiantil/citaciones/api/mutations/programar-citacion"
import "@/features/gestion-estudiantil/citaciones/api/mutations/registrar-asistencia"
import "@/features/gestion-estudiantil/citaciones/api/mutations/reprogramar-citacion"
import "@/features/gestion-estudiantil/citaciones/api/mutations/resultado-compromiso"
import "@/features/gestion-estudiantil/observaciones/api/mutations/crear-observacion"
import "@/features/gestion-estudiantil/observaciones/api/mutations/modificar-observacion"
import "@/features/gestion-estudiantil/observaciones/api/mutations/anular-observacion"
import "@/features/gestion-estudiantil/reconocimientos/api/mutations/crear-reconocimiento"
import "@/features/gestion-estudiantil/reconocimientos/api/mutations/modificar-reconocimiento"
import "@/features/gestion-estudiantil/reconocimientos/api/mutations/anular-reconocimiento"
import "@/features/gestion-estudiantil/reconocimientos/api/mutations/otorgar-sugerencia"
import "@/features/gestion-estudiantil/actividades-extracurriculares/api/mutations/actividades"

const SYNC_TOAST_ID = "outbox-sync"

/** Un solo toast por lote (§7.4); los problemas quedan persistentes hasta revisarlos. */
configureOutbox({
  onBatchEnd({ done, failed, conflicts, notes }) {
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return
    const problemas = failed + conflicts
    const action = { label: "Revisar", onClick: () => window.location.assign("/app/pendientes") }
    if (problemas > 0) {
      toast.warning(`Se sincronizaron ${done} cambios; ${problemas} necesitan tu revisión.`, {
        id: SYNC_TOAST_ID,
        duration: Number.POSITIVE_INFINITY,
        action,
      })
      return
    }
    const nota = [...new Set(notes)].join(" ")
    toast.success(`Se sincronizaron ${done} cambios.`, { id: SYNC_TOAST_ID, description: nota || undefined })
  },
})
