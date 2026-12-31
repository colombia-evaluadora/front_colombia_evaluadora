import { authHandlers } from "@/mocks/handlers/auth"
import { sesionesCuentaHandlers } from "@/mocks/handlers/sesiones-cuenta"
import { miCuentaHandlers } from "@/mocks/handlers/mi-cuenta"
import { devicesHandlers } from "@/mocks/handlers/devices"
import { notificacionesHandlers } from "@/mocks/handlers/notificaciones"
import { comunicacionesEspaciosHandlers } from "@/mocks/handlers/comunicaciones-espacios"
import { comunicacionesGruposHandlers } from "@/mocks/handlers/comunicaciones-grupos"
import { healthHandlers } from "@/mocks/handlers/health"
import { auditsHandlers } from "@/mocks/handlers/audits"
import { auditTablesHandlers } from "@/mocks/handlers/audit-tables"
import { auditSessionStatusesHandlers } from "@/mocks/handlers/audits/audit-session-statuses"
import { auditOperationTypesHandlers } from "@/mocks/handlers/audits/audit-operation-types"
import { academicPeriodsHandlers } from "@/mocks/handlers/academic-period/academic-periods"
import { periodReviewHandlers } from "@/mocks/handlers/academic-period/period-review"
import { evaluationPeriodsHandlers } from "@/mocks/handlers/academic-period/evaluation-periods"
import { gradesHandlers } from "@/mocks/handlers/academic-period/grades"
import { gradeGroupsHandlers } from "@/mocks/handlers/academic-period/grade-groups"
import { studyPlansHandlers } from "@/mocks/handlers/academic-period/study-plans"
import { ratingScalesHandlers } from "@/mocks/handlers/academic-period/rating-scales"
import { areasHandlers } from "@/mocks/handlers/academic-period/areas"
import { subjectsHandlers } from "@/mocks/handlers/academic-period/subjects"
import { areaSubjectsHandlers } from "@/mocks/handlers/academic-period/area-subject"
import { promotionCriteriaHandlers } from "@/mocks/handlers/academic-period/promotion-criteria"
import { evaluationCriteriaHandlers } from "@/mocks/handlers/academic-period/evaluation-criteria"
import { generalAreasHandlers } from "@/mocks/handlers/academic-period/general-areas"
import { criteriosPrioridadHandlers } from "@/mocks/handlers/criterios-prioridad"
import { superadministradoresHandlers } from "@/mocks/handlers/superadministradores"
import { administradoresTerritorialesHandlers } from "@/mocks/handlers/administradores-territoriales"
import { supervisoresTerritorialesHandlers } from "@/mocks/handlers/supervisores-territoriales"
import { parametrosEdadHandlers } from "@/mocks/handlers/parametros-edad"
import { listasValorHandlers } from "@/mocks/handlers/listas-valor"
import { festivosHandlers } from "@/mocks/handlers/festivos"
import { relacionesAlumnoGrupoHandlers } from "@/mocks/handlers/relaciones-alumno-grupo"
import { conservacionDatosHandlers } from "@/mocks/handlers/conservacion-datos"
import { tarjetasInicioHandlers } from "@/mocks/handlers/tarjetas-inicio"
import { licenciaHandlers } from "@/mocks/handlers/licencia"
import { evaluacionDesempenoHandlers } from "@/mocks/handlers/evaluacion-desempeno"
import { evaluacionDesempenoCiclosHandlers } from "@/mocks/handlers/evaluacion-desempeno-ciclos"
import { evaluacionDesempenoEvaluacionesHandlers } from "@/mocks/handlers/evaluacion-desempeno-evaluaciones"
import { evaluacionDesempenoValoracionHandlers } from "@/mocks/handlers/evaluacion-desempeno-valoracion"
import { evaluacionDesempenoMiEvaluacionHandlers } from "@/mocks/handlers/evaluacion-desempeno-mi-evaluacion"
import { evaluacionDesempenoRecursosHandlers } from "@/mocks/handlers/evaluacion-desempeno-recursos"
import { evaluacionDesempenoConsolidadoHandlers } from "@/mocks/handlers/evaluacion-desempeno-consolidado"
import { evaluacionDesempenoInstrumentosHandlers } from "@/mocks/handlers/evaluacion-desempeno-instrumentos"
import { textosPublicosHandlers } from "@/mocks/handlers/textos-publicos"
import { politicaDatosHandlers } from "@/mocks/handlers/politica-datos"
import { ayudaHandlers } from "@/mocks/handlers/ayuda"
import { convocatoriaPublicaHandlers } from "@/mocks/handlers/convocatoria-publica"
import { citacionesCompromisosHandlers } from "@/mocks/handlers/citaciones-compromisos"
import { actividadesExtracurricularesHandlers } from "@/mocks/handlers/actividades-extracurriculares"
import { inicioHandlers } from "@/mocks/handlers/inicio"
import { reconocimientosHandlers } from "@/mocks/handlers/reconocimientos"
import { observacionesSugerenciasHandlers } from "@/mocks/handlers/observaciones-sugerencias"
import { configuracionGeHandlers } from "@/mocks/handlers/configuracion-ge"
import { academicAssignmentsHandlers } from "@/mocks/handlers/academic-period/academic-assignments"
import { academicAssignmentListHandlers } from "@/mocks/handlers/academic-period/academic-assignment-list"
import { horarioHandlers } from "@/mocks/handlers/academic-period/horario"
import { academicCalendarHandlers } from "@/mocks/handlers/academic-period/academic-calendar"
import { curriculumNodesHandlers } from "@/mocks/handlers/academic-period/curriculum-nodes"
import { especialidadesHandlers } from "@/mocks/handlers/academic-period/especialidades"
import { establishmentHandlers } from "@/mocks/handlers/establishments"
import { campusHandlers } from "@/mocks/handlers/campuses"
import { employeeHandlers } from "@/mocks/handlers/employees"
import { funcionariosHandlers } from "@/mocks/handlers/funcionarios"
import { funcionariosCambioCorreoHandlers } from "@/mocks/handlers/funcionarios-cambio-correo"
import { orientacionesRecibidasHandlers } from "@/mocks/handlers/orientaciones-recibidas"
import { vinculosParticipacionHandlers } from "@/mocks/handlers/vinculos-participacion"
import { herramientasExternasHandlers } from "@/mocks/handlers/herramientas-externas"
import { funcionariosRolesHandlers } from "@/mocks/handlers/funcionarios-roles"
import { selectCatalogHandlers } from "./academic-period/select-catalog"
import { catalogHandlers } from "@/mocks/handlers/catalog"
import { reservationsHandlers } from "@/mocks/handlers/reservations"
import { inscripcionesConfiguracionHandlers } from "@/mocks/handlers/inscripciones-configuracion"
import { autorizacionDatosHandlers } from "@/mocks/handlers/autorizacion-datos"
import { inscripcionPublicaHandlers } from "@/mocks/handlers/inscripcion-publica"
import { inscripcionesHandlers } from "@/mocks/handlers/inscripciones"
import { reservasCupoHandlers } from "@/mocks/handlers/reservas-cupo"
import { sinMockHandlers } from "@/mocks/handlers/sin-mock"
import { entidadTerritorialHandlers } from "@/mocks/handlers/entidad-territorial"
import { rolesHandlers } from "@/mocks/handlers/roles"
import { plansHandlers } from "@/mocks/handlers/plans"
import { reportesHandlers } from "@/mocks/handlers/reportes"
import { configuracionReportesHandlers } from "@/mocks/handlers/configuracion-reportes"
import { configuracionReportesDetalleHandlers } from "@/mocks/handlers/configuracion-reportes-detalle"
import { configuracionReportesEncabezadoHandlers } from "@/mocks/handlers/configuracion-reportes-encabezado"
import { configuracionReportesExternosHandlers } from "@/mocks/handlers/configuracion-reportes-externos"
import { configuracionReportesPlantillasHandlers } from "@/mocks/handlers/configuracion-reportes-plantillas"
import { verificacionBoletinHandlers } from "@/mocks/handlers/verificacion-boletin"
import { enrollmentsHandlers } from "@/mocks/handlers/enrollments"
import { matriculaHandlers } from "@/mocks/handlers/matricula"
import { importacionesHandlers } from "@/mocks/handlers/matricula-importaciones"
import { informesReportesHandlers } from "@/mocks/handlers/informes-reportes"
import { notasHomologadasHandlers } from "@/mocks/handlers/notas-homologadas"
import { matriculaAsignaturasHandlers } from "@/mocks/handlers/matricula-asignaturas"
import { matriculaSoportesHandlers } from "@/mocks/handlers/matricula-soportes"
import { unificarEstudiantesHandlers } from "@/mocks/handlers/unificar-estudiantes"
import { solicitudRetiroHandlers } from "@/mocks/handlers/solicitud-retiro"
import { reactivarHandlers } from "@/mocks/handlers/reactivar"
import { accionesLoteHandlers } from "@/mocks/handlers/acciones-lote"
import { convocatoriasHandlers } from "@/mocks/handlers/convocatorias"
import { postulacionesHandlers } from "@/mocks/handlers/postulaciones"
import { conveniosHandlers } from "@/mocks/handlers/convenios"
import { promocionNivelacionHandlers } from "@/mocks/handlers/promocion-nivelacion"
import { actualizacionDatosHandlers } from "@/mocks/handlers/actualizacion-datos"
import { continuidadHandlers } from "@/mocks/handlers/continuidad"
import { estudianteExistenteHandlers } from "@/mocks/handlers/estudiante-existente"
import { curricularReferencesHandlers } from "@/mocks/handlers/academic-management/curricular-references"
import { curricularStatementsHandlers } from "@/mocks/handlers/academic-management/curricular-statements"
import { seguimientoEnsenanzaHandlers } from "@/mocks/handlers/academic-management/seguimiento-ensenanza"
import { planeadorHandlers } from "@/mocks/handlers/planeador"
import { planeadorEstadisticaHandlers } from "@/mocks/handlers/planeador/estadistica"
import { planeadorDocentesHandlers } from "@/mocks/handlers/planeador/docentes"
import { planeadorPlanillaHandlers } from "@/mocks/handlers/planeador/planilla"
import { planillasAuxiliaresHandlers } from "@/mocks/handlers/planeador/planillas-auxiliares"
import { planeadorValidacionCoordinadorHandlers } from "@/mocks/handlers/planeador/validacion-coordinador"
import { planeadorEscalaPrecargaHandlers } from "@/mocks/handlers/planeador/escala-precarga"
import { planeadorCuestionarioHandlers } from "@/mocks/handlers/planeador/cuestionario"
import { cuestionarioEstudianteHandlers } from "@/mocks/handlers/planeador/cuestionario-estudiante"
import { asistenciaHandlers } from "@/mocks/handlers/asistencia/asistencia"
import { geOpcionesHandlers, informesHandlers } from "@/mocks/handlers/informes"
import { estadisticaHandlers } from "@/mocks/handlers/estadistica"
import { comunicacionesHilosAcudientesHandlers } from "@/mocks/handlers/comunicaciones-hilos-acudientes"
import { geCapacidadesHandlers } from "@/mocks/handlers/ge-capacidades"
import {
  comunicacionesArchivosHandlers,
  comunicacionesHandlers,
  comunicacionesMensajesHandlers,
} from "@/mocks/handlers/comunicaciones"
import { comunicacionesEleccionesHandlers } from "@/mocks/handlers/comunicaciones-elecciones"
import { comunicacionesProcesosHandlers } from "@/mocks/handlers/comunicaciones-procesos"
import { comunicacionesModeracionHandlers } from "@/mocks/handlers/comunicaciones-moderacion"
import { comunicacionesFiltrosHandlers } from "@/mocks/handlers/comunicaciones-filtros"
import { comunicacionesEncuestasHandlers } from "@/mocks/handlers/comunicaciones-encuestas"
import { comunicacionesEvaluacionesHandlers } from "@/mocks/handlers/comunicaciones-evaluaciones"
import { comunicacionesComunicadosHandlers } from "@/mocks/handlers/comunicaciones-comunicados"
import { comunicacionesBorradoresActividadHandlers } from "@/mocks/handlers/comunicaciones-borradores-actividad"
import { comunicacionesDisponibilidadHandlers } from "@/mocks/handlers/comunicaciones-disponibilidad"
import { pushHandlers } from "@/mocks/handlers/notificaciones/push"
import { realtimeHandlers } from "@/mocks/handlers/realtime"
import { agenteHandlers } from "@/mocks/handlers/agente"
import { portalPrematriculaHandlers } from "@/mocks/handlers/portal-prematricula"
import { portalEncuestasHandlers } from "@/mocks/handlers/portal-encuestas"
import { portalAcademicoHandlers } from "@/mocks/handlers/portal-academico"
import { portalMatriculaHandlers } from "@/mocks/handlers/portal-matricula"
import { portalSeguimientoHandlers } from "@/mocks/handlers/portal-seguimiento"
import { portalComunicacionesHandlers } from "@/mocks/handlers/portal-comunicaciones"

export const handlers = [
  // Portal del acudiente: sus catálogos van antes que el genérico de /select/:categoria.
  ...portalPrematriculaHandlers,
  ...portalEncuestasHandlers,
  // Antes que Académico: aporta el contexto de las matrículas 7003 a 7005 y deja pasar las demás.
  ...portalSeguimientoHandlers,
  ...portalAcademicoHandlers,
  ...portalMatriculaHandlers,
  ...portalComunicacionesHandlers,
  // Antes que las rutas de matrícula con :id: «lote» no es un id.
  ...accionesLoteHandlers,
  ...convocatoriasHandlers,
  ...postulacionesHandlers,
  ...conveniosHandlers,
  ...promocionNivelacionHandlers,
  ...actualizacionDatosHandlers,
  ...continuidadHandlers,
  ...authHandlers,
  ...sesionesCuentaHandlers,
  ...miCuentaHandlers,
  ...devicesHandlers,
  ...agenteHandlers,
  ...healthHandlers,
  ...verificacionBoletinHandlers,
  // Antes de `reportesHandlers`: su vista previa es una clave de `POST /reportes/:clave`.
  ...configuracionReportesHandlers,
  ...configuracionReportesDetalleHandlers,
  ...configuracionReportesEncabezadoHandlers,
  ...configuracionReportesExternosHandlers,
  ...configuracionReportesPlantillasHandlers,
  ...reportesHandlers,
  ...auditsHandlers,
  ...auditTablesHandlers,
  ...auditSessionStatusesHandlers,
  ...auditOperationTypesHandlers,
  // Antes de `academicPeriodsHandlers`: rutas fijas de previas y permiso del período.
  ...periodReviewHandlers,
  ...academicPeriodsHandlers,
  ...evaluationPeriodsHandlers,
  ...gradesHandlers,
  ...gradeGroupsHandlers,
  ...studyPlansHandlers,
  ...areasHandlers,
  ...subjectsHandlers,
  ...areaSubjectsHandlers,
  ...ratingScalesHandlers,
  ...promotionCriteriaHandlers,
  ...evaluationCriteriaHandlers,
  ...generalAreasHandlers,
  ...criteriosPrioridadHandlers,
  ...superadministradoresHandlers,
  ...administradoresTerritorialesHandlers,
  ...supervisoresTerritorialesHandlers,
  ...parametrosEdadHandlers,
  ...listasValorHandlers,
  ...festivosHandlers,
  ...relacionesAlumnoGrupoHandlers,
  // Antes de `planeadorHandlers`: atiende el view-token de las actas de Disponer.
  ...conservacionDatosHandlers,
  ...tarjetasInicioHandlers,
  ...licenciaHandlers,
  // Evaluación del Desempeño: sus listas de valores van antes del genérico de /select/:categoria.
  ...evaluacionDesempenoHandlers,
  ...evaluacionDesempenoCiclosHandlers,
  ...evaluacionDesempenoEvaluacionesHandlers,
  ...evaluacionDesempenoValoracionHandlers,
  ...evaluacionDesempenoMiEvaluacionHandlers,
  ...evaluacionDesempenoRecursosHandlers,
  ...evaluacionDesempenoConsolidadoHandlers,
  ...evaluacionDesempenoInstrumentosHandlers,
  ...textosPublicosHandlers,
  ...politicaDatosHandlers,
  ...ayudaHandlers,
  ...convocatoriaPublicaHandlers,
  ...matriculaSoportesHandlers,
  ...citacionesCompromisosHandlers,
  // Antes que Reconocimientos: los dos leen GET /gestion-estudiantil/actividades.
  ...actividadesExtracurricularesHandlers,
  // Inicio (docs/inicio/contrato-back.md): sus listas de valores van antes que el genérico de /select.
  ...inicioHandlers,
  ...reconocimientosHandlers,
  ...observacionesSugerenciasHandlers,
  ...configuracionGeHandlers,
  ...academicAssignmentListHandlers,
  ...academicAssignmentsHandlers,
  ...horarioHandlers,
  ...academicCalendarHandlers,
  ...curriculumNodesHandlers,
  ...especialidadesHandlers,
  // Vínculos de participación: su lista de valores y su view-token van antes que los genéricos.
  ...vinculosParticipacionHandlers,
  ...herramientasExternasHandlers,
  ...selectCatalogHandlers,
  ...inscripcionesConfiguracionHandlers,
  // Antes que inscripciones: `autorizaciones-pendientes` no debe tomarse como un `:id`.
  ...autorizacionDatosHandlers,
  ...inscripcionPublicaHandlers,
  ...inscripcionesHandlers,
  ...reservasCupoHandlers,
  ...entidadTerritorialHandlers,
  ...reservationsHandlers,
  ...establishmentHandlers,
  ...campusHandlers,
  ...funcionariosHandlers,
  ...funcionariosCambioCorreoHandlers,
  ...orientacionesRecibidasHandlers,
  ...funcionariosRolesHandlers,
  ...employeeHandlers,
  ...catalogHandlers,
  ...rolesHandlers,
  ...plansHandlers,
  ...enrollmentsHandlers,
  // Antes de `planeadorHandlers`: MSW usa el primer match.
  ...planeadorEscalaPrecargaHandlers,
  ...cuestionarioEstudianteHandlers,
  ...planeadorCuestionarioHandlers,
  ...planeadorValidacionCoordinadorHandlers,
  ...planillasAuxiliaresHandlers,
  ...planeadorEstadisticaHandlers,
  ...planeadorHandlers,
  ...planeadorDocentesHandlers,
  ...planeadorPlanillaHandlers,
  ...notasHomologadasHandlers,
  ...matriculaAsignaturasHandlers,
  ...unificarEstudiantesHandlers,
  ...solicitudRetiroHandlers,
  ...reactivarHandlers,
  ...estudianteExistenteHandlers,
  ...informesReportesHandlers,
  // Antes que matrícula: su `/matricula/:id` se tragaría `/matricula/importaciones`.
  ...importacionesHandlers,
  ...matriculaHandlers,
  ...curricularReferencesHandlers,
  ...curricularStatementsHandlers,
  ...seguimientoEnsenanzaHandlers,
  ...asistenciaHandlers,
  ...estadisticaHandlers,
  ...informesHandlers,
  ...geOpcionesHandlers,
  ...geCapacidadesHandlers,
  ...comunicacionesArchivosHandlers,
  ...comunicacionesFiltrosHandlers,
  ...comunicacionesModeracionHandlers,
  ...comunicacionesEleccionesHandlers,
  ...comunicacionesProcesosHandlers,
  ...comunicacionesEncuestasHandlers,
  ...comunicacionesEvaluacionesHandlers,
  ...comunicacionesComunicadosHandlers,
  ...comunicacionesBorradoresActividadHandlers,
  ...comunicacionesDisponibilidadHandlers,
  ...pushHandlers,
  ...realtimeHandlers,
  ...comunicacionesMensajesHandlers,
  // Antes que el chat general: atiende los grupos y deja caer el resto.
  ...comunicacionesEspaciosHandlers,
  ...comunicacionesGruposHandlers,
  ...comunicacionesHilosAcudientesHandlers,
  ...comunicacionesHandlers,
  ...notificacionesHandlers,
  // Siempre el último: lo que ningún mock atendió no sale al backend real (ver sin-mock.ts).
  ...sinMockHandlers,
]
