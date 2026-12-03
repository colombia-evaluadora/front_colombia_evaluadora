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
// Fase 2: Gestión estudiantil, parte 2.
import "@/features/gestion-estudiantil/convivencia/api/mutations/casos"
import "@/features/gestion-estudiantil/convivencia/api/mutations/comite"
import "@/features/gestion-estudiantil/convivencia/api/mutations/procesos-etapas"
import "@/features/gestion-estudiantil/convivencia/api/mutations/procesos"
import "@/features/gestion-estudiantil/convivencia/api/mutations/soportes"
import "@/features/gestion-estudiantil/inclusion/orientacion/api/mutations/atenciones"
import "@/features/gestion-estudiantil/inclusion/piar/api/mutations/piar"
import "@/features/gestion-estudiantil/prevencion/api/mutations/acompanamientos"
import "@/features/gestion-estudiantil/prevencion/api/mutations/caracterizacion"
import "@/features/gestion-estudiantil/prevencion/api/mutations/caso-convivencia"
import "@/features/gestion-estudiantil/prevencion/api/mutations/estrategias"
import "@/features/gestion-estudiantil/prevencion/api/mutations/gestion-alertas"
import "@/features/gestion-estudiantil/prevencion/api/mutations/parametros"
import "@/features/gestion-estudiantil/prevencion/api/mutations/planes"
import "@/features/gestion-estudiantil/prevencion/api/mutations/salud-mental"
import "@/features/gestion-estudiantil/prevencion/api/mutations/valoraciones"
import "@/features/gestion-estudiantil/reintegracion/api/mutations/casos"
import "@/features/gestion-estudiantil/reintegracion/api/mutations/intervenciones"
import "@/features/gestion-estudiantil/reintegracion/api/mutations/remisiones"
import "@/features/gestion-estudiantil/configuracion/api/mutations/niveles"
import "@/features/gestion-estudiantil/configuracion/api/mutations/proceso"
import "@/features/gestion-estudiantil/configuracion/api/mutations/riesgo-servicio"
import "@/features/gestion-estudiantil/catalogo-anotaciones/api/mutations/codigos"
// Fase 2: Comunicaciones (chat, comunicados, espacios, procesos).
import "@/features/comunicaciones/chat/api/mutations/use-enviar-mensaje"
import "@/features/comunicaciones/chat/api/mutations/use-crear-comunicado"
import "@/features/comunicaciones/espacios/api/mutations/use-acciones-espacio"
import "@/features/comunicaciones/procesos/api/procesos"
// Fase 2: Cobertura (además de Matrícula).
import "@/features/coverage/enrollments/api/mutations/delete-enrollment"
import "@/features/coverage/enrollments/api/mutations/update-enrollment"
import "@/features/coverage/inscripcion-reservas/api/mutations/asignar-grupo-reserva"
import "@/features/coverage/inscripcion-reservas/api/mutations/configuracion"
import "@/features/coverage/inscripcion-reservas/api/mutations/editar-inscripcion"
import "@/features/coverage/inscripcion-reservas/api/mutations/reservar-cupos"
import "@/features/coverage/inscripcion-reservas/api/mutations/territorial"
import "@/features/coverage/actualizacion-datos/api/actualizacion"
import "@/features/coverage/promocion-nivelacion/api/promocion"
// Fase 2: Establecimiento educativo.
import "@/features/establishment/academic-period/api/mutations/academic-assignments"
import "@/features/establishment/academic-period/api/mutations/create-area-subject"
import "@/features/establishment/academic-period/api/mutations/create-evaluation-period"
import "@/features/establishment/academic-period/api/mutations/create-grade-group"
import "@/features/establishment/academic-period/api/mutations/create-grade"
import "@/features/establishment/academic-period/api/mutations/create-rating-scales-bulk"
import "@/features/establishment/academic-period/api/mutations/create-study-plan"
import "@/features/establishment/academic-period/api/mutations/create-subject"
import "@/features/establishment/academic-period/api/mutations/delete-academic-periods-bulk"
import "@/features/establishment/academic-period/api/mutations/delete-area-subject"
import "@/features/establishment/academic-period/api/mutations/delete-evaluation-period"
import "@/features/establishment/academic-period/api/mutations/delete-evaluation-periods-bulk"
import "@/features/establishment/academic-period/api/mutations/delete-grade-group"
import "@/features/establishment/academic-period/api/mutations/delete-grade"
import "@/features/establishment/academic-period/api/mutations/delete-rating-scale"
import "@/features/establishment/academic-period/api/mutations/delete-study-plan"
import "@/features/establishment/academic-period/api/mutations/delete-subject"
import "@/features/establishment/academic-period/api/mutations/reopen-academic-period"
import "@/features/establishment/academic-period/api/mutations/reset-promotion-criteria"
import "@/features/establishment/academic-period/api/mutations/save-calendar-entry"
import "@/features/establishment/academic-period/api/mutations/update-academic-period"
import "@/features/establishment/academic-period/api/mutations/update-evaluation-criteria"
import "@/features/establishment/academic-period/api/mutations/update-evaluation-period"
import "@/features/establishment/academic-period/api/mutations/update-grade-group"
import "@/features/establishment/academic-period/api/mutations/update-grade"
import "@/features/establishment/academic-period/api/mutations/update-horario"
import "@/features/establishment/academic-period/api/mutations/update-promotion-criteria"
import "@/features/establishment/academic-period/api/mutations/update-rating-scale"
import "@/features/establishment/academic-period/api/mutations/update-study-plan"
import "@/features/establishment/campuses/api/mutations/change-status"
import "@/features/establishment/campuses/api/mutations/convert-campus"
import "@/features/establishment/campuses/api/mutations/specialties"
import "@/features/establishment/employees/api/mutations/funcionario-ficha"
import "@/features/establishment/employees/api/mutations/use-reactivar-por-cambio-de-correo"
import "@/features/establishment/institution/api/mutations/delete"
import "@/features/establishment/institution/api/mutations/herramientas-externas"
import "@/features/establishment/institution/api/mutations/responder-orientacion"
import "@/features/establishment/institution/api/mutations/use-create"
import "@/features/establishment/institution/api/mutations/use-update"
import "@/features/establishment/institution/api/mutations/vinculos"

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

// Fase 2: Gestión académica y Administración.
import "@/features/academic-management/asistencia/api/mutations/use-aprobaciones-asistencia-mutation"
import "@/features/academic-management/asistencia/api/mutations/use-asistencia-diaria-mutation"
import "@/features/academic-management/asistencia/api/mutations/use-asistencia-justificar-mutation"
import "@/features/academic-management/curricular-references/api/mutations/use-update"
import "@/features/academic-management/reports/api/mutations/use-guardar-planilla"
import "@/features/academic-management/reports/api/mutations/use-rechazar-planilla"
import "@/features/administration/administradores-territoriales/api/mutations/administrador-mutations"
import "@/features/administration/areas-oficiales/api/mutations/delete-area-oficial"
import "@/features/administration/areas-oficiales/api/mutations/estado-area-oficial"
import "@/features/administration/areas-oficiales/api/mutations/save-area-oficial"
import "@/features/administration/criterios-prioridad/api/mutations/delete-criterio-prioridad"
import "@/features/administration/criterios-prioridad/api/mutations/estado-criterio-prioridad"
import "@/features/administration/criterios-prioridad/api/mutations/save-criterio-prioridad"
import "@/features/administration/festivos/api/mutations/delete-festivo"
import "@/features/administration/festivos/api/mutations/estado-festivo"
import "@/features/administration/festivos/api/mutations/save-festivo"
import "@/features/administration/listas-valor/api/mutations/create-categoria"
import "@/features/administration/listas-valor/api/mutations/delete-categoria"
import "@/features/administration/listas-valor/api/mutations/delete-valor"
import "@/features/administration/listas-valor/api/mutations/estado-categoria"
import "@/features/administration/listas-valor/api/mutations/estado-valor"
import "@/features/administration/listas-valor/api/mutations/iconos"
import "@/features/administration/listas-valor/api/mutations/ordenar-valores"
import "@/features/administration/listas-valor/api/mutations/predeterminado-valor"
import "@/features/administration/listas-valor/api/mutations/save-valor"
import "@/features/administration/listas-valor/api/mutations/update-categoria"
import "@/features/administration/parametros-edad/api/mutations/save-parametro"
import "@/features/administration/relaciones-alumno-grupo/api/mutations/delete-relacion"
import "@/features/administration/relaciones-alumno-grupo/api/mutations/save-relacion"
import "@/features/administration/roles-menus/api/mutations/create-role"
import "@/features/administration/roles-menus/api/mutations/delete-menu"
import "@/features/administration/roles-menus/api/mutations/reorder-menus"
import "@/features/administration/roles-menus/api/mutations/save-menu"
import "@/features/administration/roles-menus/api/mutations/set-menu-actions"
import "@/features/administration/roles-menus/api/mutations/set-menu-state"
import "@/features/administration/roles-menus/api/mutations/update-role-menus"
import "@/features/administration/superadministradores/api/mutations/estado-superadministrador"
import "@/features/administration/superadministradores/api/mutations/save-superadministrador"
import "@/features/administration/supervisores-territoriales/api/mutations/supervisor-mutations"
// Fase 2: moderación del chat (reportar, revisar, configuración).
import "@/features/comunicaciones/chat/api/use-moderacion"
