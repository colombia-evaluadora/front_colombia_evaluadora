import { describe, expect, it } from "vitest"

import { router } from "@/router"
import { canAccessPath } from "@/features/navigation/lib/route-access"

/**
 * Cada ruta hoja de `/app` la abre solo su ítem de menú dueño. Una ruta
 * nueva sin dueño hace fallar este test (y el guard la bloquearía).
 */
const MENU = {
  // Inicio: un ítem de menú como cualquier vista (Administración, Regla 40); lo normal es que todos los roles lo tengan.
  inicio: "/app/inicio",
  // Portal del acudiente (sso V502, menú PORTAL_PREMATRICULA).
  portalPrematricula: "/app/portal/prematricula",
  portalPostulacion: "/app/portal/postulacion",
  portalConstancia: "/app/portal/constancia",
  portalEncuestas: "/app/portal/encuestas",
  // Portal › Académico (PORTAL_AGENDA, PORTAL_ASISTENCIA, PORTAL_HORARIO, PORTAL_INFORMES).
  portalAgenda: "/app/portal/agenda",
  portalAsistencia: "/app/portal/asistencia",
  portalHorario: "/app/portal/horario",
  portalInformes: "/app/portal/informes-de-periodo",
  // Portal › Seguimiento (PORTAL_ANOTACIONES, PORTAL_OBSERVACIONES, PORTAL_CITACIONES, PORTAL_COMPROMISOS, PORTAL_PROCESOS, PORTAL_PLAN, PORTAL_ACTIVIDADES, PORTAL_FAMILIA).
  portalAnotaciones: "/app/portal/anotaciones",
  portalObservaciones: "/app/portal/observaciones",
  portalCitaciones: "/app/portal/citaciones",
  portalCompromisos: "/app/portal/compromisos",
  portalProcesos: "/app/portal/procesos-disciplinarios",
  portalPlan: "/app/portal/plan-de-acompanamiento",
  portalActividades: "/app/portal/actividades-y-servicio-social",
  portalFamilia: "/app/portal/familia-y-vivienda",
  // Portal › Comunicaciones (PORTAL_COMUNICADOS, PORTAL_MENSAJES, PORTAL_MIS_PROCESOS).
  portalComunicados: "/app/portal/comunicados",
  portalMensajes: "/app/portal/mensajes",
  portalMisProcesos: "/app/portal/mis-procesos",
  inscritos: "/app/cobertura/inscritos",
  matricula: "/app/cobertura/matricula",
  complementaria: "/app/cobertura/matricula-complementaria",
  promocion: "/app/cobertura/promocion-nivelacion",
  actualizacionDatos: "/app/cobertura/actualizacion-datos",
  informesReportes: "/app/cobertura/informes-reportes",
  registroActividad: "/app/registro-de-actividad/sesiones",
  rolesMenus: "/app/administracion/roles-menus",
  listasValor: "/app/administracion/listas-valor",
  areasOficiales: "/app/administracion/areas-oficiales",
  criteriosPrioridad: "/app/administracion/criterios-prioridad",
  superadministradores: "/app/administracion/superadministradores",
  administradoresTerritoriales: "/app/administracion/administradores-territoriales",
  supervisoresTerritoriales: "/app/administracion/supervisores-territoriales",
  parametrosEdad: "/app/administracion/parametros-edad",
  parametrosInclusion: "/app/administracion/parametros-inclusion",
  relacionesAlumnoGrupo: "/app/administracion/relaciones-alumno-grupo",
  festivos: "/app/administracion/festivos",
  conservacionDatos: "/app/administracion/conservacion-datos",
  tarjetasInicio: "/app/administracion/tarjetas-inicio",
  licencia: "/app/administracion/licencia",
  desempenoCiclos: "/app/evaluacion-desempeno/ciclos",
  desempenoEvaluaciones: "/app/evaluacion-desempeno/evaluaciones",
  desempenoRecursosSolicitudes: "/app/evaluacion-desempeno/recursos-solicitudes",
  desempenoConsolidado: "/app/evaluacion-desempeno/consolidado",
  desempenoConfiguracion: "/app/evaluacion-desempeno/configuracion",
  desempenoMiEvaluacion: "/app/evaluacion-desempeno/mi-evaluacion",
  // Menú CONFIG_REPORTES_DOCUMENTOS (sso V830.2).
  configuracionReportesDocumentos: "/app/configuracion-reportes/documentos",
  // Menú CONFIG_REPORTES_PLANTILLAS (sso V830.12).
  configuracionReportesPlantillas: "/app/configuracion-reportes/plantillas-base",
  // Menú CONFIG_REPORTES_EXTERNOS (sso V830.21): solo el Superadministrador.
  configuracionReportesExternos: "/app/configuracion-reportes/reportes-externos",
  textosPublicos: "/app/administracion/textos-publicos",
  establecimiento: "/app/establecimiento-educativo/general",
  sedes: "/app/establecimiento-educativo/sedes",
  funcionarios: "/app/establecimiento-educativo/funcionarios",
  periodos: "/app/establecimiento-educativo/periodos",
  planeador: "/app/planeador/actividades",
  informes: "/app/gestion-academica/informes",
  referentes: "/app/gestion-academica/referentes-curriculares",
  // Menú SEGUIMIENTO_ENSENANZA (sso V838).
  seguimientoEnsenanza: "/app/gestion-academica/seguimiento-ensenanza",
  asistencia: "/app/asistencia",
  convivencia: "/app/gestion-estudiantil/convivencia",
  observador: "/app/gestion-estudiantil/observador",
  citacionesCompromisos: "/app/gestion-estudiantil/citaciones-compromisos",
  reconocimientos: "/app/gestion-estudiantil/reconocimientos",
  observacionesSugerencias: "/app/gestion-estudiantil/observaciones-sugerencias",
  prevencionRetencion: "/app/gestion-estudiantil/prevencion-retencion",
  // Cuelga de la URL de Prevención y retención: ese menú también la abre (es una de sus pestañas).
  consumoMisReportes: "/app/gestion-estudiantil/prevencion-retencion/consumo/mis-reportes",
  reintegracion: "/app/gestion-estudiantil/reintegracion",
  actividadesExtracurriculares: "/app/gestion-estudiantil/actividades-extracurriculares",
  inclusion: "/app/gestion-estudiantil/inclusion-orientacion",
  configuracionGe: "/app/gestion-estudiantil/configuracion",
  chat: "/app/comunicaciones/chat",
  comunicadosInstitucionales: "/app/comunicaciones/comunicados",
  procesos: "/app/comunicaciones/procesos",
  comunicadosTerritorial: "/app/comunicaciones/comunicados-territorial",
} as const

const ALL_MENU_URLS = Object.values(MENU)

/** Se abre con cualquier menú (incluso vacío). */
const ALWAYS = "ALWAYS"
/** Ningún ítem de menú la otorga: queda bloqueada para todos. */
const NONE = "NONE"

type Owner = (typeof MENU)[keyof typeof MENU] | typeof ALWAYS | typeof NONE

/** fullPath de la ruta (como la declara el router) → dueño. */
const ROUTE_OWNERS: Record<string, Owner> = {
  "/app/": ALWAYS,
  "/app/sin-acceso": ALWAYS,
  "/app/modulo-no-disponible": ALWAYS,
  "/app/notificaciones": ALWAYS,
  "/app/notificaciones/preferencias": ALWAYS,
  // Cambios sin conexión (Fase 2 offline): fuera del menú del backend.
  "/app/pendientes": ALWAYS,
  "/app/sincronizar": ALWAYS,
  "/app/mis-dispositivos": ALWAYS,
  "/app/mi-cuenta": ALWAYS,
  "/app/inicio": MENU.inicio,
  "/app/inicio/desglose/$codigo": MENU.inicio,
  "/app/inicio/desglose/$codigo/estudiantes": MENU.inicio,
  "/app/inicio/consulta-acudientes": MENU.inicio,
  "/app/portal/prematricula": MENU.portalPrematricula,
  "/app/portal/postulacion": MENU.portalPostulacion,
  "/app/portal/constancia": MENU.portalConstancia,
  "/app/portal/agenda": MENU.portalAgenda,
  "/app/portal/asistencia": MENU.portalAsistencia,
  "/app/portal/horario": MENU.portalHorario,
  "/app/portal/informes-de-periodo": MENU.portalInformes,
  "/app/portal/informes-de-periodo/perfil": MENU.portalInformes,
  "/app/portal/anotaciones": MENU.portalAnotaciones,
  "/app/portal/observaciones": MENU.portalObservaciones,
  "/app/portal/citaciones": MENU.portalCitaciones,
  "/app/portal/compromisos": MENU.portalCompromisos,
  "/app/portal/procesos-disciplinarios": MENU.portalProcesos,
  "/app/portal/plan-de-acompanamiento": MENU.portalPlan,
  "/app/portal/actividades-y-servicio-social": MENU.portalActividades,
  "/app/portal/familia-y-vivienda": MENU.portalFamilia,
  "/app/portal/comunicados": MENU.portalComunicados,
  "/app/portal/mensajes": MENU.portalMensajes,
  "/app/portal/mis-procesos": MENU.portalMisProcesos,
  "/app/portal/encuestas/$id": MENU.portalEncuestas,
  "/app/portal/encuestas": MENU.portalEncuestas,
  "/app/portal/encuestas/responder/$id": MENU.portalEncuestas,
  // Centro de ayuda: de toda persona con sesión, sin depender de permisos (Sección 13.7).
  "/app/ayuda": ALWAYS,
  "/app/evidencia/$id": ALWAYS,
  "/app/ayuda/$modulo": ALWAYS,
  "/app/ayuda/$modulo/$articulo": ALWAYS,

  // Sin ítem de menú: bloqueada para todos.
  "/app/cobertura/reserva-de-cupo": NONE,
  "/app/cobertura/inscritos": MENU.inscritos,
  "/app/cobertura/inscritos/$enrollmentId": MENU.inscritos,
  "/app/cobertura/inscritos/inscripciones/$inscripcionId": MENU.inscritos,
  "/app/cobertura/inscritos/inscripciones/$inscripcionId/editar": MENU.inscritos,
  "/app/cobertura/inscritos/nueva-inscripcion": MENU.inscritos,
  "/app/cobertura/inscritos/configuracion/grupos/$grupoId": MENU.inscritos,
  "/app/cobertura/inscritos/configuracion/periodos/$periodoId": MENU.inscritos,
  "/app/cobertura/inscritos/reservas/$reservaId": MENU.inscritos,
  "/app/cobertura/inscritos/reservas/$reservaId/asignar-grupo": MENU.inscritos,
  "/app/cobertura/matricula": MENU.matricula,
  "/app/cobertura/matricula/agregar": MENU.matricula,
  "/app/cobertura/matricula/configuracion": MENU.matricula,
  "/app/cobertura/matricula/importaciones": MENU.matricula,
  "/app/cobertura/matricula/importaciones/$tipo": MENU.matricula,
  "/app/cobertura/matricula/detalle/$matriculaId": MENU.matricula,
  "/app/cobertura/matricula/detalle/$matriculaId/editar": MENU.matricula,
  "/app/cobertura/promocion-nivelacion": MENU.promocion,
  "/app/cobertura/actualizacion-datos": MENU.actualizacionDatos,
  "/app/cobertura/informes-reportes": MENU.informesReportes,
  "/app/cobertura/informes-reportes/matricula/$matriculaId": MENU.informesReportes,
  "/app/cobertura/matricula-complementaria": MENU.complementaria,
  "/app/cobertura/matricula-complementaria/convocatorias/nueva": MENU.complementaria,
  "/app/cobertura/matricula-complementaria/convocatorias/detalle/$convocatoriaId": MENU.complementaria,
  "/app/cobertura/matricula-complementaria/convocatorias/detalle/$convocatoriaId/editar": MENU.complementaria,
  "/app/cobertura/matricula-complementaria/convocatorias/detalle/$convocatoriaId/seleccionar": MENU.complementaria,
  "/app/cobertura/matricula-complementaria/postulaciones/nueva": MENU.complementaria,
  "/app/cobertura/matricula-complementaria/postulaciones/detalle/$postulacionId": MENU.complementaria,
  "/app/cobertura/matricula-complementaria/postulaciones/detalle/$postulacionId/cambiar-cupo": MENU.complementaria,

  "/app/registro-de-actividad/sesiones": MENU.registroActividad,
  "/app/registro-de-actividad/sesiones/$sessionId/operaciones": MENU.registroActividad,
  "/app/registro-de-actividad/tablas": MENU.registroActividad,
  "/app/registro-de-actividad/tablas/$tableSlug": MENU.registroActividad,
  "/app/administracion/roles-menus": MENU.rolesMenus,
  "/app/administracion/listas-valor": MENU.listasValor,
  "/app/administracion/areas-oficiales": MENU.areasOficiales,
  "/app/administracion/criterios-prioridad": MENU.criteriosPrioridad,
  "/app/administracion/criterios-prioridad/nuevo": MENU.criteriosPrioridad,
  "/app/administracion/criterios-prioridad/detalle/$criterioId": MENU.criteriosPrioridad,
  "/app/administracion/criterios-prioridad/modificar/$criterioId": MENU.criteriosPrioridad,
  "/app/administracion/superadministradores": MENU.superadministradores,
  "/app/administracion/superadministradores/nuevo": MENU.superadministradores,
  "/app/administracion/superadministradores/editar/$id": MENU.superadministradores,
  "/app/administracion/superadministradores/detalle/$id": MENU.superadministradores,
  "/app/administracion/administradores-territoriales": MENU.administradoresTerritoriales,
  "/app/administracion/administradores-territoriales/nuevo": MENU.administradoresTerritoriales,
  "/app/administracion/administradores-territoriales/editar/$id": MENU.administradoresTerritoriales,
  "/app/administracion/administradores-territoriales/detalle/$id": MENU.administradoresTerritoriales,
  "/app/administracion/supervisores-territoriales": MENU.supervisoresTerritoriales,
  "/app/administracion/supervisores-territoriales/nuevo": MENU.supervisoresTerritoriales,
  "/app/administracion/supervisores-territoriales/editar/$id": MENU.supervisoresTerritoriales,
  "/app/administracion/supervisores-territoriales/detalle/$id": MENU.supervisoresTerritoriales,
  "/app/administracion/parametros-edad": MENU.parametrosEdad,
  "/app/administracion/parametros-inclusion": MENU.parametrosInclusion,
  "/app/administracion/relaciones-alumno-grupo": MENU.relacionesAlumnoGrupo,
  "/app/administracion/festivos": MENU.festivos,
  "/app/administracion/conservacion-datos": MENU.conservacionDatos,
  "/app/administracion/tarjetas-inicio": MENU.tarjetasInicio,
  "/app/administracion/licencia": MENU.licencia,
  "/app/administracion/tarjetas-inicio/nueva": MENU.tarjetasInicio,
  "/app/administracion/tarjetas-inicio/editar/$tarjetaId": MENU.tarjetasInicio,
  "/app/administracion/tarjetas-inicio/detalle/$tarjetaId": MENU.tarjetasInicio,
  "/app/evaluacion-desempeno/ciclos": MENU.desempenoCiclos,
  "/app/evaluacion-desempeno/ciclos/detalle/$id": MENU.desempenoCiclos,
  "/app/evaluacion-desempeno/ciclos/encuestas": MENU.desempenoCiclos,
  "/app/evaluacion-desempeno/evaluaciones": MENU.desempenoEvaluaciones,
  "/app/evaluacion-desempeno/evaluaciones/detalle/$id": MENU.desempenoEvaluaciones,
  "/app/evaluacion-desempeno/evaluaciones/detalle/$id/pauta": MENU.desempenoEvaluaciones,
  "/app/evaluacion-desempeno/evaluaciones/detalle/$id/encuestas": MENU.desempenoEvaluaciones,
  "/app/evaluacion-desempeno/recursos-solicitudes": MENU.desempenoRecursosSolicitudes,
  "/app/evaluacion-desempeno/recursos-solicitudes/detalle/$id": MENU.desempenoRecursosSolicitudes,
  "/app/evaluacion-desempeno/consolidado": MENU.desempenoConsolidado,
  "/app/evaluacion-desempeno/mi-evaluacion": MENU.desempenoMiEvaluacion,
  "/app/evaluacion-desempeno/configuracion": MENU.desempenoConfiguracion,
  "/app/evaluacion-desempeno/configuracion/protocolos/agregar": MENU.desempenoConfiguracion,
  "/app/evaluacion-desempeno/configuracion/protocolos/editar/$id": MENU.desempenoConfiguracion,
  "/app/evaluacion-desempeno/configuracion/protocolos/detalle/$id": MENU.desempenoConfiguracion,
  "/app/configuracion-reportes/documentos": MENU.configuracionReportesDocumentos,
  "/app/configuracion-reportes/documentos/configurar/$id": MENU.configuracionReportesDocumentos,
  "/app/configuracion-reportes/plantillas-base": MENU.configuracionReportesPlantillas,
  "/app/configuracion-reportes/plantillas-base/nuevo": MENU.configuracionReportesPlantillas,
  "/app/configuracion-reportes/plantillas-base/configurar/$id": MENU.configuracionReportesPlantillas,
  "/app/configuracion-reportes/plantillas-base/avisos/configurar/$id": MENU.configuracionReportesPlantillas,
  "/app/configuracion-reportes/reportes-externos": MENU.configuracionReportesExternos,
  "/app/configuracion-reportes/reportes-externos/configurar/$id": MENU.configuracionReportesExternos,
  "/app/administracion/textos-publicos": MENU.textosPublicos,
  "/app/administracion/textos-publicos/$texto/nueva": MENU.textosPublicos,
  "/app/administracion/textos-publicos/$texto/editar/$versionId": MENU.textosPublicos,
  "/app/administracion/textos-publicos/$texto/detalle/$versionId": MENU.textosPublicos,
  "/app/administracion/conservacion-datos/politicas/nueva": MENU.conservacionDatos,
  "/app/administracion/conservacion-datos/politicas/editar/$politicaId": MENU.conservacionDatos,
  "/app/administracion/conservacion-datos/vencidos/detalle/$politica/$establecimiento": MENU.conservacionDatos,
  "/app/registro-de-actividad/bitacora": MENU.registroActividad,
  "/app/registro-de-actividad/bitacora/$modulo": MENU.registroActividad,
  "/app/registro-de-actividad/documentos-emitidos": MENU.registroActividad,

  "/app/establecimiento-educativo/general": MENU.establecimiento,
  "/app/establecimiento-educativo/agregar": MENU.establecimiento,
  "/app/establecimiento-educativo/detalle/$establishmentId": MENU.establecimiento,
  "/app/establecimiento-educativo/editar/$establishmentId": MENU.establecimiento,
  "/app/establecimiento-educativo/sedes": MENU.sedes,
  "/app/establecimiento-educativo/sedes/agregar": MENU.sedes,
  "/app/establecimiento-educativo/sedes/detalle/$campusId": MENU.sedes,
  "/app/establecimiento-educativo/sedes/editar/$campusId": MENU.sedes,
  "/app/establecimiento-educativo/funcionarios": MENU.funcionarios,
  "/app/establecimiento-educativo/funcionarios/agregar": MENU.funcionarios,
  "/app/establecimiento-educativo/funcionarios/detalle/$employeeId": MENU.funcionarios,
  "/app/establecimiento-educativo/funcionarios/editar/$employeeId": MENU.funcionarios,
  "/app/establecimiento-educativo/funcionarios/roles/$employeeId": MENU.funcionarios,
  "/app/establecimiento-educativo/funcionarios/roles/$employeeId/permisos/$asignacionId": MENU.funcionarios,
  "/app/establecimiento-educativo/periodos": MENU.periodos,
  "/app/establecimiento-educativo/periodos/agregar": MENU.periodos,
  "/app/establecimiento-educativo/periodos/$periodId/editar": MENU.periodos,
  "/app/establecimiento-educativo/periodos/$periodId/ver": MENU.periodos,
  "/app/establecimiento-educativo/periodos/$periodId/grados/agregar": MENU.periodos,
  "/app/establecimiento-educativo/periodos/$periodId/grados/editar/$gradeId": MENU.periodos,
  "/app/establecimiento-educativo/periodos/$periodId/grados/editar/$gradeId/grupos/agregar": MENU.periodos,
  "/app/establecimiento-educativo/periodos/$periodId/grados/editar/$gradeId/grupos/editar/$groupId": MENU.periodos,

  "/app/gestion-academica/informes": MENU.informes,
  "/app/gestion-academica/informes/planilla/$grupoId/$asignaturaId/$periodoId": MENU.informes,
  "/app/gestion-academica/informes/estadistica": MENU.informes,
  "/app/gestion-academica/referentes-curriculares": MENU.referentes,
  "/app/gestion-academica/referentes-curriculares/detalle/$curricularReferenceId": MENU.referentes,
  "/app/gestion-academica/seguimiento-ensenanza": MENU.seguimientoEnsenanza,
  "/app/gestion-academica/seguimiento-ensenanza/$funcionarioId/agenda": MENU.seguimientoEnsenanza,

  "/app/planeador/actividades": MENU.planeador,
  "/app/planeador/actividades/agregar": MENU.planeador,
  "/app/planeador/actividades/$actividadId/editar": MENU.planeador,
  "/app/planeador/actividades/$actividadId/seguimiento-adaptaciones": MENU.planeador,
  "/app/planeador/aprobaciones/$solicitudId": MENU.planeador,
  "/app/planeador/unidades": MENU.planeador,
  "/app/planeador/unidades/agregar": MENU.planeador,
  "/app/planeador/unidades/editar/$unidadId": MENU.planeador,
  "/app/planeador/unidades/$unidadId": MENU.planeador,
  "/app/planeador/planilla": MENU.planeador,
  "/app/planeador/estadistica": MENU.planeador,
  "/app/planeador/recursos/vista-previa": MENU.planeador,

  "/app/asistencia": MENU.asistencia,
  "/app/asistencia/manual": MENU.asistencia,
  "/app/asistencia/diaria": MENU.asistencia,
  "/app/asistencia/revisar": MENU.asistencia,

  "/app/gestion-estudiantil/convivencia": MENU.convivencia,
  "/app/gestion-estudiantil/convivencia/nuevo": MENU.convivencia,
  "/app/gestion-estudiantil/convivencia/caso/$casoId": MENU.convivencia,
  "/app/gestion-estudiantil/convivencia/caso/$casoId/editar": MENU.convivencia,
  // Redirige a la pestaña Catálogo de Configuración (alias en route-access).
  "/app/gestion-estudiantil/catalogo-anotaciones": MENU.configuracionGe,
  "/app/gestion-estudiantil/configuracion": MENU.configuracionGe,
  "/app/gestion-estudiantil/convivencia/procesos/nuevo": MENU.convivencia,
  "/app/gestion-estudiantil/convivencia/procesos/$procesoId": MENU.convivencia,
  "/app/gestion-estudiantil/convivencia/comite/integrantes": MENU.convivencia,
  "/app/gestion-estudiantil/convivencia/comite/sesion/nueva": MENU.convivencia,
  "/app/gestion-estudiantil/convivencia/comite/sesion/$sesionId": MENU.convivencia,
  "/app/gestion-estudiantil/convivencia/comite/sesion/$sesionId/editar": MENU.convivencia,
  "/app/gestion-estudiantil/citaciones-compromisos": MENU.citacionesCompromisos,
  "/app/gestion-estudiantil/citaciones-compromisos/nueva": MENU.citacionesCompromisos,
  "/app/gestion-estudiantil/citaciones-compromisos/nuevo-compromiso": MENU.citacionesCompromisos,
  "/app/gestion-estudiantil/citaciones-compromisos/compromiso/$compromisoId": MENU.citacionesCompromisos,
  "/app/gestion-estudiantil/actividades-extracurriculares": MENU.actividadesExtracurriculares,
  "/app/gestion-estudiantil/actividades-extracurriculares/nueva": MENU.actividadesExtracurriculares,
  "/app/gestion-estudiantil/actividades-extracurriculares/$actividadId": MENU.actividadesExtracurriculares,
  "/app/gestion-estudiantil/actividades-extracurriculares/$actividadId/editar": MENU.actividadesExtracurriculares,
  "/app/gestion-estudiantil/actividades-extracurriculares/servicio-social/$matricula":
    MENU.actividadesExtracurriculares,
  "/app/gestion-estudiantil/reintegracion": MENU.reintegracion,
  "/app/gestion-estudiantil/reintegracion/abrir": MENU.reintegracion,
  "/app/gestion-estudiantil/reintegracion/caso/$casoId": MENU.reintegracion,
  "/app/gestion-estudiantil/reintegracion/caso/$casoId/convivencia": MENU.reintegracion,
  "/app/gestion-estudiantil/prevencion-retencion": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/consumo/mis-reportes": MENU.consumoMisReportes,
  "/app/gestion-estudiantil/prevencion-retencion/historial/$matricula": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/valorar": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/plan/nuevo": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/plan/$planId/editar": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/plan/$planId": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/plan/$planId/caso-convivencia": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/valoracion/$valoracionId": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/salud-mental/nuevo": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/salud-mental/$senalId": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/acompanamientos/$tipo/nuevo": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/acompanamientos/$acompId": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/acompanamientos/$acompId/editar": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/gestion-alertas/$gestionId": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/estrategias/nueva": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/estrategias/$estrategiaId/editar": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/estrategias/$estrategiaId": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/caracterizacion/$matricula": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/caracterizacion/$matricula/editar": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/prevencion-retencion/historial-academico/$matricula": MENU.prevencionRetencion,
  "/app/gestion-estudiantil/reconocimientos": MENU.reconocimientos,
  "/app/gestion-estudiantil/reconocimientos/$reconocimientoId": MENU.reconocimientos,
  "/app/gestion-estudiantil/observaciones-sugerencias": MENU.observacionesSugerencias,
  "/app/gestion-estudiantil/inclusion-orientacion": MENU.inclusion,
  "/app/gestion-estudiantil/inclusion/piar/nuevo": MENU.inclusion,
  "/app/gestion-estudiantil/inclusion/orientacion/atencion/nueva": MENU.inclusion,
  "/app/gestion-estudiantil/inclusion/orientacion/atencion/$atencionId": MENU.inclusion,
  "/app/gestion-estudiantil/inclusion/piar/$piarId": MENU.inclusion,
  "/app/gestion-estudiantil/inclusion/piar/$piarId/historial": MENU.inclusion,
  "/app/gestion-estudiantil/inclusion/historia/$historiaId": MENU.inclusion,
  "/app/gestion-estudiantil/inclusion/piar/ajustes/$ajusteId/escalamiento": MENU.inclusion,
  "/app/gestion-estudiantil/observador": MENU.observador,
  "/app/gestion-estudiantil/observador/nueva": MENU.observador,
  "/app/gestion-estudiantil/observador/editar/$anotacionId": MENU.observador,

  "/app/comunicaciones/chat": MENU.chat,
  "/app/comunicaciones/comunicados-territorial": MENU.comunicadosTerritorial,
  "/app/comunicaciones/comunicados": MENU.comunicadosInstitucionales,
  "/app/comunicaciones/comunicados/detalle/$id": MENU.comunicadosInstitucionales,
  "/app/comunicaciones/comunicados/editar/$id": MENU.comunicadosInstitucionales,
  "/app/comunicaciones/comunicados/nuevo": MENU.comunicadosInstitucionales,
  "/app/comunicaciones/procesos": MENU.procesos,
  "/app/comunicaciones/procesos/detalle/$id": MENU.procesos,
  "/app/comunicaciones/procesos/puesto/$id": MENU.procesos,
  "/app/comunicaciones/espacios": MENU.chat,
  "/app/comunicaciones/espacios/detalle/$id": MENU.chat,
  "/app/comunicaciones/espacios/cuestionario/$actividadId": MENU.chat,
  "/app/comunicaciones/espacios/cuestionario/$actividadId/intento/$intentoId": MENU.chat,
}

interface RouteLike {
  fullPath: string
  children?: unknown
}

function hasChildren(route: RouteLike) {
  const { children } = route
  if (!children) return false
  return Array.isArray(children) ? children.length > 0 : Object.keys(children).length > 0
}

/** Rutas hoja (las que pintan una pantalla) debajo de `/app`. */
const appLeafRoutes = (Object.values(router.routesById) as RouteLike[])
  .filter((route) => route.fullPath.startsWith("/app") && !hasChildren(route))
  .map((route) => route.fullPath)

/** `$param` → un valor cualquiera: el guard compara URLs concretas. */
const toConcretePath = (fullPath: string) => fullPath.replace(/\$[^/]+/g, "123")

/** Rutas que además abre otro ítem: el estudiante llega a sus espacios desde el portal (W.19.CUE.1). */
const TAMBIEN_LAS_ABRE: Record<string, string> = Object.fromEntries(
  appLeafRoutes
    .filter((ruta) => ruta.startsWith("/app/comunicaciones/espacios"))
    .map((ruta) => [ruta, "/app/portal/comunicados"]),
)

describe("dueño de cada ruta de /app", () => {
  it("toda ruta del router tiene dueño declarado (y no sobran entradas)", () => {
    expect([...appLeafRoutes].sort()).toEqual(Object.keys(ROUTE_OWNERS).sort())
  })

  it.each(appLeafRoutes)("%s", (fullPath) => {
    const owner = ROUTE_OWNERS[fullPath]
    const path = toConcretePath(fullPath)

    if (owner === ALWAYS) {
      expect(canAccessPath(path, [])).toBe(true)
      return
    }

    if (owner === NONE) {
      expect(canAccessPath(path, ALL_MENU_URLS)).toBe(false)
      return
    }

    // Su ítem la abre…
    expect(canAccessPath(path, [owner])).toBe(true)
    const segundo = TAMBIEN_LAS_ABRE[fullPath]
    if (segundo) expect(canAccessPath(path, [segundo])).toBe(true)
    // …y ningún otro, ni todos los demás juntos.
    expect(
      canAccessPath(
        path,
        ALL_MENU_URLS.filter((url) => url !== owner && url !== segundo && !owner.startsWith(`${url}/`)),
      ),
    ).toBe(false)
  })
})
