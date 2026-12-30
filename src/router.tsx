import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  redirect,
  lazyRouteComponent,
  Outlet,
} from "@tanstack/react-router"
import type { QueryClient } from "@tanstack/react-query"

import { paths } from "@/config/paths"
import {
  agregarProtocoloSearchSchema,
  cicloDetalleSearchSchema,
  ciclosDesempenoSearchSchema,
  consolidadoSearchSchema,
  configuracionDesempenoSearchSchema,
  evaluacionesSearchSchema,
  fichaEvaluacionSearchSchema,
  miEvaluacionSearchSchema,
  recursosSolicitudesSearchSchema,
  encuestasCicloSearchSchema,
  portalEncuestaSearchSchema,
} from "@/features/evaluacion-desempeno/api/schema"
import { documentoConfigurarSearchSchema, documentosSearchSchema } from "@/features/configuracion-reportes/api/schema"
import {
  avisoConfigurarSearchSchema,
  plantillaConfigurarSearchSchema,
  plantillasBaseSearchSchema,
} from "@/features/configuracion-reportes/api/schema-plantillas"
import { reporteConfigurarSearchSchema, reportesExternosSearchSchema } from "@/features/configuracion-reportes/api/schema-reportes-externos"
import { humanizeSlug } from "@/config/breadcrumbs"
import { hasSession, hasSessionForLogin } from "@/lib/auth"
import { queryClient } from "@/lib/query-client"
import { NotFoundPage } from "@/components/layout/not-found-page"
import { ErrorPage } from "@/components/layout/error-page"
import { PageLoading } from "@/components/layout/page-loading"
import {
  activateSearchSchema,
  checkEmailSearchSchema,
  loginSearchSchema,
  restorePasswordSearchSchema,
} from "@/features/auth/api/schema"
import {
  matriculaSearchSchema,
} from "@/features/coverage/shared/api/schema"
import {
  portalAgendaSearchSchema,
  portalAsistenciaSearchSchema,
  portalPerfilSearchSchema,
} from "@/features/portal/academico/api/schema"
import {
  portalComunicadosSearchSchema,
  portalMensajesSearchSchema,
  portalMisProcesosSearchSchema,
} from "@/features/portal/comunicaciones/api/schema"
import { inscripcionReservasSearchSchema } from "@/features/coverage/inscripcion-reservas/api/schema"
import { inscribirSearchSchema } from "@/features/publico/inscribir/schema"
import {
  matriculaComplementariaSearchSchema,
  seleccionarSearchSchema,
} from "@/features/coverage/matricula-complementaria/api/schema"
import { promocionNivelacionSearchSchema } from "@/features/coverage/promocion-nivelacion/api/schema"
import { actualizacionDatosSearchSchema } from "@/features/coverage/actualizacion-datos/api/schema"
import { informesReportesSearchSchema } from "@/features/coverage/informes-reportes/api/schema"
import {
  auditsSearchSchema,
  auditTablesSearchSchema,
  sessionOperationsSearchSchema,
  tableOperationsSearchSchema,
} from "@/features/administration/audits/api/schema"
import { academicPeriodsSearchSchema, gradeSearchSchema } from "@/features/establishment/academic-period/api/schema"
import {
  planeadorActividadCrearSearchSchema,
  planeadorEstadisticaSearchSchema,
  planeadorRecursoPreviewSearchSchema,
  planeadorSearchSchema,
  planeadorSeguimientoAdaptacionesSearchSchema,
  planeadorUnidadCrearSearchSchema,
  planeadorUnidadEditarSearchSchema,
  planeadorUnidadesSearchSchema,
} from "@/features/planeador/api/schema"
import { establishmentsSearchSchema } from "@/features/establishment/institution/api/schema"
import { campusEditSearchSchema, campusesSearchSchema } from "@/features/establishment/campuses/api/schema"
import { employeeFormSearchSchema, employeesSearchSchema } from "@/features/establishment/employees/api/schema"
import { curricularReferencesSearchSchema } from "@/features/academic-management/curricular-references/api/schema"
import {
  estadisticaSearchSchema,
  informesSearchSchema,
  planillaInformeSearchSchema,
} from "@/features/academic-management/reports/api/schema"
import {
  asistenciaDiariaSearchSchema,
  asistenciaRevisionSearchSchema,
  asistenciaManualSearchSchema,
  asistenciaSearchSchema,
} from "@/features/academic-management/asistencia/api/schema"
import { seguimientoAgendaSearchSchema, seguimientoSearchSchema } from "@/features/academic-management/seguimiento-ensenanza/api/schema"
import { listasValorSearchSchema } from "@/features/administration/listas-valor/api/schema"
import { catalogoSearchSchema } from "@/features/gestion-estudiantil/catalogo-anotaciones/api/schema"
import { registrarRecorrido } from "@/features/gestion-estudiantil/commons/utils/regreso"
import { guardarPestanaConfiguracion } from "@/features/gestion-estudiantil/configuracion/utils/pestana"
import { comitePeriodoSearchSchema, convivenciaSearchSchema, sesionNuevaSearchSchema } from "@/features/gestion-estudiantil/convivencia/api/schema"
import { citacionesSearchSchema, origenDeSearch, origenSearchSchema } from "@/features/gestion-estudiantil/citaciones/api/schema"
import { observadorSearchSchema } from "@/features/gestion-estudiantil/observador/api/schema"
import { areasOficialesSearchSchema } from "@/features/administration/areas-oficiales/api/schema"
import { festivosSearchSchema } from "@/features/administration/festivos/api/schema"
import {
  nuevaVersionSearchSchema,
  textosPublicosSearchSchema,
} from "@/features/administration/textos-publicos/api/schema"
import {
  conservacionSearchSchema,
  vencidoDetalleSearchSchema,
} from "@/features/administration/conservacion-datos/api/schema"
import { bitacoraSearchSchema } from "@/features/bitacora/api/schema"
import { BITACORA_MODULOS, BITACORA_MODULO_SLUG, moduloDeSlug } from "@/features/bitacora/api/types/bitacora"
import { criteriosPrioridadSearchSchema } from "@/features/administration/criterios-prioridad/api/schema"
import { superadministradoresSearchSchema } from "@/features/administration/superadministradores/api/schema"
import { administradoresSearchSchema } from "@/features/administration/administradores-territoriales/api/schema"
import { supervisoresSearchSchema } from "@/features/administration/supervisores-territoriales/api/schema"
import { chatSearchSchema } from "@/features/comunicaciones/chat/api/schema"
import { comunicadosSearchSchema } from "@/features/comunicaciones/comunicados/api/schema"
import { comunicadosTerritorialSearchSchema } from "@/features/comunicaciones/territorial/api/schema"
import { notificacionesSearchSchema } from "@/features/notificaciones/api/schema"
import { pendientesSearchSchema } from "@/features/offline/schema"
import { NoticeProvider } from "@/components/notice/notice-context"
import {
  getLandingNavUrl,
  navItemsQueryOptions,
} from "@/features/navigation/api/query/use-nav-items-query"
import { connectivityStore } from "@/lib/offline/connectivity"
import { debeElegirPerfil } from "@/features/navigation/lib/perfil"
import { politicaPendienteQueryOptions } from "@/features/politica-datos/api/politica-pendiente"
import { tokenSearchSchema } from "@/features/cuenta/api/cambio-correo"
import { miCuentaSearchSchema } from "@/features/cuenta/api/schema"
import { ayudaSearchSchema } from "@/features/ayuda/lib/schema"
import { buscarArticulo } from "@/features/ayuda/lib/contenido"
import { menuPermissionsQueryOptions } from "@/features/navigation/api/query/use-menu-permissions-query"
import { esVistaNoIncluida } from "@/features/administration/licencia/api/query/rutas-no-incluidas"
import { sinAccesoSearchSchema } from "@/features/navigation/api/schema"
import { desgloseSearchSchema, estudiantesDesgloseSearchSchema, inicioSearchSchema } from "@/features/inicio/api/schema"
import {
  canAccessPath,
  isRutaDelResponsable,
  getMenuUrls,
  isAlwaysAllowedPath,
} from "@/features/navigation/lib/route-access"

const LoginPage = lazyRouteComponent(() => import("@/features/auth/pages/login-page"), "LoginPage")
const ForgotPasswordPage = lazyRouteComponent(
  () => import("@/features/auth/pages/forgot-password-page"),
  "ForgotPasswordPage",
)
const CheckEmailPage = lazyRouteComponent(
  () => import("@/features/auth/pages/check-email-page"),
  "CheckEmailPage",
)
const RestorePasswordPage = lazyRouteComponent(
  () => import("@/features/auth/pages/restore-password-page"),
  "RestorePasswordPage",
)
const ActivatePage = lazyRouteComponent(
  () => import("@/features/auth/pages/activate-page"),
  "ActivatePage",
)
const AuthLayout = lazyRouteComponent(() => import("@/components/layout/auth-layout"), "AuthLayout")
const PublicLayout = lazyRouteComponent(() => import("@/components/public/public-layout"), "PublicLayout")
// Mismo valor que exporta public-layout; aquí sin importar el módulo para no romper el lazy.
const PUBLIC_SITE_NAME = "Colombia Evaluadora"
const ProtectedLayout = lazyRouteComponent(
  () => import("@/components/layout/protected-layout"),
  "ProtectedLayout",
)
const SinAccesoPage = lazyRouteComponent(
  () => import("@/features/navigation/pages/sin-acceso-page"),
  "SinAccesoPage",
)
const AuditSessionPage = lazyRouteComponent(
  () => import("@/features/administration/audits/pages/audit-session-page"),
  "AuditSessionPage",
)
const AuditTablesPage = lazyRouteComponent(
  () => import("@/features/administration/audits/pages/audit-tables-page"),
  "AuditTablesPage",
)
const TableOperationsPage = lazyRouteComponent(
  () => import("@/features/administration/audits/pages/table-operations-page"),
  "TableOperationsPage",
)
const InscripcionReservasPage = lazyRouteComponent(
  () => import("@/features/coverage/inscripcion-reservas/pages/inscripcion-reservas-page"),
  "InscripcionReservasPage",
)
const SessionOperationsPage = lazyRouteComponent(
  () => import("@/features/administration/audits/pages/session-operations-page"),
  "SessionOperationsPage",
)
const AcademicPeriodsPage = lazyRouteComponent(
  () => import("@/features/establishment/academic-period/pages/academic-periods-page"),
  "AcademicPeriodsPage"
)
const AcademicPeriodConfigPage = lazyRouteComponent(
  () => import("@/features/establishment/academic-period/pages/academic-period-config-page"),
  "AcademicPeriodConfigPage"
)
const AcademicPeriodViewPage = lazyRouteComponent(
  () => import("@/features/establishment/academic-period/pages/academic-period-config-page"),
  "AcademicPeriodViewPage"
)
const GradePage = lazyRouteComponent(
  () => import("@/features/establishment/academic-period/pages/grade-page"),
  "GradePage"
)
const EstablishmentsPage = lazyRouteComponent(
  () => import("@/features/establishment/institution/pages/establishments-page"),
  "EstablishmentsPage"
)

const CampusesPage = lazyRouteComponent(
  () => import("@/features/establishment/campuses/pages/campuses-page"),
  "CampusesPage"
)
const CampusFormPage = lazyRouteComponent(
  () => import("@/features/establishment/campuses/pages/campus-form-page"),
  "CampusFormPage"
)

const EmployeesPage = lazyRouteComponent(
  () => import("@/features/establishment/employees/pages/employees-page"),
  "EmployeesPage"
)
const EmployeeFormPage = lazyRouteComponent(
  () => import("@/features/establishment/employees/pages/employee-form-page"),
  "EmployeeFormPage"
)
const EmployeeRolesPage = lazyRouteComponent(
  () => import("@/features/establishment/employees/pages/employee-roles-page"),
  "EmployeeRolesPage"
)
const EmployeeRolePermissionsPage = lazyRouteComponent(
  () => import("@/features/establishment/employees/pages/employee-role-permissions-page"),
  "EmployeeRolePermissionsPage"
)

const RolesMenusPage = lazyRouteComponent(
  () => import("@/features/administration/roles-menus/pages/roles-menus-page"),
  "RolesMenusPage"
)

const ListasValorPage = lazyRouteComponent(
  () => import("@/features/administration/listas-valor/pages/listas-valor-page"),
  "ListasValorPage"
)
const AreasOficialesPage = lazyRouteComponent(
  () => import("@/features/administration/areas-oficiales/pages/areas-oficiales-page"),
  "AreasOficialesPage"
)
const BitacoraPage = lazyRouteComponent(
  () => import("@/features/bitacora/pages/bitacora-page"),
  "BitacoraPage"
)
const SuperadministradoresPage = lazyRouteComponent(
  () => import("@/features/administration/superadministradores/pages/superadministradores-page"),
  "SuperadministradoresPage"
)
const SuperadministradorNuevoPage = lazyRouteComponent(
  () => import("@/features/administration/superadministradores/pages/superadministrador-form-page"),
  "SuperadministradorNuevoPage"
)
const SuperadministradorEditarPage = lazyRouteComponent(
  () => import("@/features/administration/superadministradores/pages/superadministrador-form-page"),
  "SuperadministradorEditarPage"
)
const SuperadministradorDetallePage = lazyRouteComponent(
  () => import("@/features/administration/superadministradores/pages/superadministrador-form-page"),
  "SuperadministradorDetallePage"
)
const SupervisoresTerritorialesPage = lazyRouteComponent(
  () => import("@/features/administration/supervisores-territoriales/pages/supervisores-territoriales-page"),
  "SupervisoresTerritorialesPage"
)
const SupervisorNuevoPage = lazyRouteComponent(
  () => import("@/features/administration/supervisores-territoriales/pages/supervisor-form-page"),
  "SupervisorNuevoPage"
)
const SupervisorEditarPage = lazyRouteComponent(
  () => import("@/features/administration/supervisores-territoriales/pages/supervisor-form-page"),
  "SupervisorEditarPage"
)
const SupervisorDetallePage = lazyRouteComponent(
  () => import("@/features/administration/supervisores-territoriales/pages/supervisor-form-page"),
  "SupervisorDetallePage"
)
const AdministradoresTerritorialesPage = lazyRouteComponent(
  () => import("@/features/administration/administradores-territoriales/pages/administradores-territoriales-page"),
  "AdministradoresTerritorialesPage"
)
const AdministradorNuevoPage = lazyRouteComponent(
  () => import("@/features/administration/administradores-territoriales/pages/administrador-form-page"),
  "AdministradorNuevoPage"
)
const AdministradorEditarPage = lazyRouteComponent(
  () => import("@/features/administration/administradores-territoriales/pages/administrador-form-page"),
  "AdministradorEditarPage"
)
const AdministradorDetallePage = lazyRouteComponent(
  () => import("@/features/administration/administradores-territoriales/pages/administrador-form-page"),
  "AdministradorDetallePage"
)
const CriteriosPrioridadPage = lazyRouteComponent(
  () => import("@/features/administration/criterios-prioridad/pages/criterios-prioridad-page"),
  "CriteriosPrioridadPage"
)
const CriterioNuevoPage = lazyRouteComponent(
  () => import("@/features/administration/criterios-prioridad/pages/criterio-form-page"),
  "CriterioNuevoPage"
)
const CriterioModificarPage = lazyRouteComponent(
  () => import("@/features/administration/criterios-prioridad/pages/criterio-form-page"),
  "CriterioModificarPage"
)
const CriterioDetallePage = lazyRouteComponent(
  () => import("@/features/administration/criterios-prioridad/pages/criterio-form-page"),
  "CriterioDetallePage"
)
const ParametrosEdadPage = lazyRouteComponent(
  () => import("@/features/administration/parametros-edad/pages/parametros-edad-page"),
  "ParametrosEdadPage"
)
const ParametrosInclusionTerritorialPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/configuracion/components/inclusion/inclusion-tab"),
  "ParametrosInclusionTerritorialPage"
)
const RelacionesAlumnoGrupoPage = lazyRouteComponent(
  () => import("@/features/administration/relaciones-alumno-grupo/pages/relaciones-alumno-grupo-page"),
  "RelacionesAlumnoGrupoPage"
)
const FestivosPage = lazyRouteComponent(
  () => import("@/features/administration/festivos/pages/festivos-page"),
  "FestivosPage"
)

const ConservacionDatosPage = lazyRouteComponent(
  () => import("@/features/administration/conservacion-datos/pages/conservacion-datos-page"),
  "ConservacionDatosPage"
)

const PoliticaFormPage = lazyRouteComponent(
  () => import("@/features/administration/conservacion-datos/pages/politica-form-page"),
  "PoliticaFormPage"
)

const VencidoDetallePage = lazyRouteComponent(
  () => import("@/features/administration/conservacion-datos/pages/vencido-detalle-page"),
  "VencidoDetallePage"
)

const TarjetasInicioPage = lazyRouteComponent(
  () => import("@/features/administration/tarjetas-inicio/pages/tarjetas-inicio-page"),
  "TarjetasInicioPage"
)

const TarjetaFormPage = lazyRouteComponent(
  () => import("@/features/administration/tarjetas-inicio/pages/tarjeta-form-page"),
  "TarjetaFormPage"
)

const TarjetaDetallePage = lazyRouteComponent(
  () => import("@/features/administration/tarjetas-inicio/pages/tarjeta-form-page"),
  "TarjetaDetallePage"
)
const TextosPublicosPage = lazyRouteComponent(
  () => import("@/features/administration/textos-publicos/pages/textos-publicos-page"),
  "TextosPublicosPage"
)

const VersionFormPage = lazyRouteComponent(
  () => import("@/features/administration/textos-publicos/pages/version-form-page"),
  "VersionFormPage"
)

const VersionDetallePage = lazyRouteComponent(
  () => import("@/features/administration/textos-publicos/pages/version-form-page"),
  "VersionDetallePage"
)

const EstablishmentDetailPage = lazyRouteComponent(
  () => import("@/features/establishment/institution/pages/establishment-detail-page"),
  "EstablishmentDetailPage"
)
const AddEstablishmentPage = lazyRouteComponent(
  () => import("@/features/establishment/institution/pages/add-establishment-page"),
  "AddEstablishmentPage"
)

const PlaneadorPage = lazyRouteComponent(
  () => import("@/features/planeador/pages/planeador-page"),
  "PlaneadorPage"
)
const PlaneadorEditarActividadPage = lazyRouteComponent(
  () => import("@/features/planeador/pages/planeador-editar-actividad-page"),
  "PlaneadorEditarActividadPage"
)
const PlaneadorSeguimientoAdaptacionesPage = lazyRouteComponent(
  () => import("@/features/planeador/pages/planeador-seguimiento-adaptaciones-page"),
  "PlaneadorSeguimientoAdaptacionesPage"
)
const PlaneadorAprobacionPage = lazyRouteComponent(
  () => import("@/features/planeador/pages/planeador-aprobacion-page"),
  "PlaneadorAprobacionPage"
)
const PlaneadorCrearActividadPage = lazyRouteComponent(
  () => import("@/features/planeador/pages/planeador-crear-actividad-page"),
  "PlaneadorCrearActividadPage"
)
const PlaneadorUnidadesPage = lazyRouteComponent(
  () => import("@/features/planeador/pages/planeador-unidades-page"),
  "PlaneadorUnidadesPage"
)
const PlaneadorCrearUnidadPage = lazyRouteComponent(
  () => import("@/features/planeador/pages/planeador-crear-unidad-page"),
  "PlaneadorCrearUnidadPage"
)
const PlaneadorUnidadDetallePage = lazyRouteComponent(
  () => import("@/features/planeador/pages/planeador-unidad-detalle-page"),
  "PlaneadorUnidadDetallePage"
)
const PlaneadorEditarUnidadPage = lazyRouteComponent(
  () => import("@/features/planeador/pages/planeador-editar-unidad-page"),
  "PlaneadorEditarUnidadPage"
)
const PlaneadorRecursoPreviewPage = lazyRouteComponent(
  () => import("@/features/planeador/pages/planeador-recurso-preview-page"),
  "PlaneadorRecursoPreviewPage"
)
const PlaneadorPlanillaPage = lazyRouteComponent(
  () => import("@/features/planeador/pages/planeador-planilla-page"),
  "PlaneadorPlanillaPage"
)

const MatriculaPage = lazyRouteComponent(
  () => import("@/features/coverage/matricula/pages/matricula-page"),
  "MatriculaPage",
)

const ImportacionesPage = lazyRouteComponent(
  () => import("@/features/coverage/matricula/pages/importaciones-page"),
  "ImportacionesPage",
)

const AddMatriculaPage = lazyRouteComponent(
  () => import("@/features/coverage/matricula/pages/add-matricula-page"),
  "AddMatriculaPage",
)

const MatriculaDetailPage = lazyRouteComponent(
  () => import("@/features/coverage/matricula/pages/matricula-detail-page"),
  "MatriculaDetailPage",
)

const MatriculaEditPage = lazyRouteComponent(
  () => import("@/features/coverage/matricula/pages/matricula-edit-page"),
  "MatriculaEditPage",
)

const MatriculaFieldConfigPage = lazyRouteComponent(
  () => import("@/features/coverage/matricula/pages/matricula-field-config-page"),
  "MatriculaFieldConfigPage",
)

interface RouterContext {
  queryClient: QueryClient
}

const APP_NAME = "Colombia Evaluadora"

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: Outlet,
  head: () => ({
    meta: [{ title: APP_NAME }],
  }),
})

// Sitio público (Guía UX §22): cabecera del sitio, sin menú de la app.
const publicLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_publico",
  component: PublicLayout,
})

const publicHead = (title: string, index = false) => () => ({
  meta: [
    { title: `${title} · ${PUBLIC_SITE_NAME}` },
    ...(index ? [] : [{ name: "robots", content: "noindex, nofollow" }]),
  ],
})

// U.1.INI.1: se ve igual con o sin sesión; no muestra datos de personas (Regla 31).
const homeRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: paths.home.path,
  head: publicHead("Inicio", true),
  component: lazyRouteComponent(() => import("@/features/publico/pages/inicio-page"), "InicioPage"),
})

const verificarRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: paths.publico.verificar.path,
  head: publicHead("Verificar un documento"),
  component: lazyRouteComponent(() => import("@/features/publico/pages/verificar-page"), "VerificarPage"),
})

const politicaDatosRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: paths.publico.politicaDatos.path,
  head: publicHead("Política de tratamiento de datos", true),
  component: lazyRouteComponent(() => import("@/features/publico/politica/pages/politica-datos-page"), "PoliticaDatosPage"),
})

const convocatoriaRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: paths.publico.convocatoria.path,
  head: publicHead("Convocatoria pública"),
  component: lazyRouteComponent(() => import("@/features/publico/convocatoria/pages/convocatoria-page"), "ConvocatoriaPage"),
})

const ayudaPublicaRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: paths.publico.ayuda.path,
  head: publicHead("Ayuda", true),
  component: lazyRouteComponent(() => import("@/features/publico/ayuda/pages/ayuda-page"), "AyudaPage"),
})

export const inscribirRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: paths.publico.inscribir.path,
  head: publicHead("Inscribir"),
  validateSearch: inscribirSearchSchema,
  component: lazyRouteComponent(() => import("@/features/publico/inscribir/pages/inscribir-page"), "InscribirPage"),
})

const consultarInscripcionRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: paths.publico.consultarInscripcion.path,
  head: publicHead("Consultar inscripción"),
  component: lazyRouteComponent(() => import("@/features/publico/consultar/pages/consultar-inscripcion-page"), "ConsultarInscripcionPage"),
})

// U.6.COR: enlaces de los correos de cambio de correo (sin sesión).
export const confirmarCorreoRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: paths.publico.confirmarCorreo.path,
  validateSearch: tokenSearchSchema,
  head: publicHead("Confirmar correo"),
  component: lazyRouteComponent(() => import("@/features/cuenta/pages/cambio-correo-pages"), "ConfirmarCorreoPage"),
})

export const noFuiYoRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: paths.publico.noFuiYo.path,
  validateSearch: tokenSearchSchema,
  head: publicHead("No fui yo"),
  component: lazyRouteComponent(() => import("@/features/cuenta/pages/cambio-correo-pages"), "NoFuiYoPage"),
})

// Pública (Adm. §12.4): la ruta común del QR; el carné se verifica aquí y el boletín
// redirige a /verificar/b/<código>.
export const verificarDocumentoRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: paths.verificarDocumento.path,
  head: () => ({
    meta: [
      { title: `Verificación de documento · ${APP_NAME}` },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: lazyRouteComponent(
    () => import("@/features/verificacion/pages/verificar-documento-page"),
    "VerificarDocumentoPage",
  ),
})

// Pública (QR del boletín, U.4): sin sesión, dentro del marco del sitio público.
export const verificarBoletinRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: paths.verificarBoletin.path,
  head: () => ({
    meta: [
      { title: `Verificación de boletín · ${APP_NAME}` },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: lazyRouteComponent(
    () => import("@/features/verificacion/pages/verificar-boletin-page"),
    "VerificarBoletinPage",
  ),
})

const authLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_auth",
  component: AuthLayout,
})

const loginRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: paths.auth.login.path,
  validateSearch: loginSearchSchema,
  head: () => ({
    meta: [
      { title: `Iniciar sesión · ${APP_NAME}` },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  beforeLoad: async ({ context, search }) => {
    // Nunca deja la navegación pendiente: sin red, con red intermitente o tras cerrar sesión se
    // muestra el login (que explica lo de la conexión y ofrece el desbloqueo sin red).
    const loggedIn = await hasSessionForLogin(context.queryClient)
    if (loggedIn) {
      throw redirect({ to: search.redirectTo || paths.app.root.getHref() })
    }
  },
  component: LoginPage,
})

const forgotPasswordRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: paths.auth.forgotPassword.path,
  head: () => ({
    meta: [
      { title: `Recuperar contraseña · ${APP_NAME}` },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ForgotPasswordPage,
})

// U.5.DOS: segundo paso del login. Sin sesión: el desafío vive en sessionStorage.
const verificacionRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: paths.auth.verificacion.path,
  head: () => ({ meta: [{ title: `Verificación en dos pasos · ${APP_NAME}` }, { name: "robots", content: "noindex, nofollow" }] }),
  component: lazyRouteComponent(() => import("@/features/auth/pages/segundo-factor-pages"), "VerificacionPage"),
})

const configurarVerificacionRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: paths.auth.configurarVerificacion.path,
  head: () => ({ meta: [{ title: `Configurar verificación · ${APP_NAME}` }, { name: "robots", content: "noindex, nofollow" }] }),
  component: lazyRouteComponent(() => import("@/features/auth/pages/segundo-factor-pages"), "ConfigurarVerificacionPage"),
})

async function hayPoliticaPendiente(queryClient: QueryClient) {
  const politica = await queryClient.ensureQueryData(politicaPendienteQueryOptions)
  return politica.pendiente
}

// U.5.ACE.1: política de datos por aceptar antes de entrar. Requiere sesión.
export const aceptarPoliticaRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: paths.auth.aceptarPolitica.path,
  validateSearch: loginSearchSchema,
  beforeLoad: async ({ context, location }) => {
    if (!(await hasSession(context.queryClient))) {
      throw redirect({ to: paths.auth.login.path, search: { redirectTo: location.href } })
    }
  },
  head: () => ({
    meta: [
      { title: `Aceptar la política · ${APP_NAME}` },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: lazyRouteComponent(() => import("@/features/politica-datos/pages/aceptar-politica-page"), "AceptarPoliticaPage"),
})

// U.5.PER.1: una cuenta con varios perfiles elige con cuál entra. Requiere sesión.
export const elegirPerfilRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: paths.auth.elegirPerfil.path,
  validateSearch: loginSearchSchema,
  beforeLoad: async ({ context, location }) => {
    if (!(await hasSession(context.queryClient))) {
      throw redirect({ to: paths.auth.login.path, search: { redirectTo: location.href } })
    }
    if (await hayPoliticaPendiente(context.queryClient)) {
      throw redirect({ to: paths.auth.aceptarPolitica.path, search: { redirectTo: location.href } })
    }
  },
  head: () => ({
    meta: [
      { title: `Elegir perfil · ${APP_NAME}` },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: lazyRouteComponent(() => import("@/features/navigation/pages/elegir-perfil-page"), "ElegirPerfilPage"),
})

const checkEmailRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: paths.auth.checkEmail.path,
  validateSearch: checkEmailSearchSchema,
  head: () => ({
    meta: [
      { title: `Revisa tu correo · ${APP_NAME}` },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CheckEmailPage,
})

const restorePasswordRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: paths.auth.restorePassword.path,
  validateSearch: restorePasswordSearchSchema,
  head: () => ({
    meta: [
      { title: `Restablecer contraseña · ${APP_NAME}` },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: RestorePasswordPage,
})

const activateRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: paths.auth.activate.path,
  validateSearch: activateSearchSchema,
  head: () => ({
    meta: [
      { title: `Activa tu cuenta · ${APP_NAME}` },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ActivatePage,
})

const appLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: paths.app.root.path,
  head: () => ({
    meta: [{ name: "robots", content: "noindex, nofollow" }],
  }),
  // Dos guards en cada navegación: sesión (si no, al login) y menú (la ruta
  // debe ser de un ítem del menú del usuario; si no, a `/app/sin-acceso`).
  // Falla cerrado: una ruta sin mapear queda bloqueada. Sin bypass de superadmin.
  beforeLoad: async ({ context, location, matches }) => {
    // Solo un 401/403 del refresh manda al login; un error de red va al ErrorPage.
    if (!(await hasSession(context.queryClient))) {
      throw redirect({
        to: paths.auth.login.path,
        search: { redirectTo: location.href },
      })
    }

    if (await hayPoliticaPendiente(context.queryClient)) {
      throw redirect({ to: paths.auth.aceptarPolitica.path, search: { redirectTo: location.href } })
    }

    // Varios perfiles y ninguno elegido en esta sesión: primero se elige (U.5.PER.1).
    if (debeElegirPerfil()) {
      throw redirect({ to: paths.auth.elegirPerfil.path, search: { redirectTo: location.href } })
    }

    // Permisos por pantalla en segundo plano (no bloquea la navegación): así
    // quedan en el snapshot de la sesión aunque la pantalla de aterrizaje no
    // los use, y sin red los botones no quedan todos denegados.
    if (connectivityStore.getState().status !== "offline") {
      void context.queryClient.prefetchQuery(menuPermissionsQueryOptions)
    }

    // Una URL que no existe es un 404, no un "sin acceso".
    if (matches.some((match) => match.globalNotFound)) return
    if (isAlwaysAllowedPath(location.pathname)) return

    // Si el menú no carga, el error va al ErrorPage: nunca se da acceso a ciegas.
    const items = await context.queryClient.ensureQueryData(navItemsQueryOptions)
    if (canAccessPath(location.pathname, getMenuUrls(items))) return
    if (await esVistaNoIncluida(context.queryClient, location.pathname)) {
      throw redirect({ to: paths.app.moduloNoDisponible.getHref() })
    }
    if (isRutaDelResponsable(location.pathname)) return
    throw redirect({
      to: paths.app.sinAcceso.getHref(),
      search: { desde: location.pathname },
    })
  },
  component: ProtectedLayout,
})

// Agrupadores sin página propia: la miga enlaza a su primer hijo.
const COBERTURA_CRUMB = {
  label: "Cobertura",
  to: paths.app.coberturaInscritos.getHref(),
}
const ADMINISTRACION_CRUMB = {
  label: "Administración",
  to: paths.app.auditoriaSesiones.getHref(),
}
const REGISTRO_ACTIVIDAD_CRUMB = {
  label: "Registro de actividad",
  to: paths.app.auditoriaSesiones.getHref(),
}
const ESTABLECIMIENTO_CRUMB = {
  label: "Establecimiento educativo",
  to: paths.app.establishments.general.getHref(),
}
const CONVIVENCIA_CRUMB = { label: "Convivencia", to: paths.app.convivencia.getHref() }
const PERIODOS_CRUMB = {
  label: "Períodos académicos",
  to: paths.app.periodosAcademicos.getHref(),
}
const GESTION_ESTUDIANTIL_CRUMB = {
  label: "Gestión estudiantil",
  to: paths.app.observador.getHref(),
}
const GESTION_ACADEMICA_CRUMB = {
  label: "Gestión académica",
  to: paths.app.planeadorActividades.getHref(),
}

// `/app` manda al primer ítem del menú del usuario; sin menú, a "sin acceso".
const appIndexRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: "/",
  beforeLoad: async ({ context }) => {
    const offline = connectivityStore.getState().status === "offline"
    // Sin red y sin menú guardado (equipo compartido o nunca se cargó) el
    // `ensureQueryData` falla: se cae al planeador, que funciona sin conexión.
    const items = await context.queryClient.ensureQueryData(navItemsQueryOptions).catch((error: unknown) => {
      if (offline) return []
      throw error
    })
    const fallback = paths.app.planeadorActividades.getHref()
    throw redirect({ to: getLandingNavUrl(items, { offline, fallback }) ?? paths.app.sinAcceso.getHref() })
  },
})

// Inicio: primera vista del menú de todos los roles; los filtros de la cabecera viven en la URL.
export const inicioRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.inicio.path,
  validateSearch: inicioSearchSchema,
  staticData: { breadcrumb: [{ label: "Inicio", to: paths.app.inicio.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/inicio/pages/inicio-page"), "InicioPage"),
})

export const consultaAcudientesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.inicioConsultaAcudientes.path,
  staticData: {
    breadcrumb: [
      { label: "Inicio", to: paths.app.inicio.getHref() },
      { label: "Consulta de los acudientes", to: paths.app.inicioConsultaAcudientes.getHref() },
    ],
  },
  component: lazyRouteComponent(() => import("@/features/inicio/pages/consulta-acudientes-page"), "ConsultaAcudientesPage"),
})

export const desgloseRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.inicioDesglose.path,
  validateSearch: desgloseSearchSchema,
  staticData: {
    breadcrumb: [{ label: "Inicio", to: paths.app.inicio.getHref() }, { label: "Desglose", to: paths.app.inicio.getHref() }],
  },
  component: lazyRouteComponent(() => import("@/features/inicio/pages/desglose-page"), "DesglosePage"),
})

export const estudiantesDesgloseRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.inicioDesgloseEstudiantes.path,
  validateSearch: estudiantesDesgloseSearchSchema,
  staticData: {
    breadcrumb: [
      { label: "Inicio", to: paths.app.inicio.getHref() },
      { label: "Desglose", to: paths.app.inicio.getHref() },
      { label: "Estudiantes", to: paths.app.inicio.getHref() },
    ],
  },
  component: lazyRouteComponent(() => import("@/features/inicio/pages/estudiantes-desglose-page"), "EstudiantesDesglosePage"),
})

// Destino del guard; dentro del layout para conservar el sidebar.
export const sinAccesoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.sinAcceso.path,
  validateSearch: sinAccesoSearchSchema,
  staticData: { breadcrumb: [{ label: "Sin acceso" }] },
  component: SinAccesoPage,
})

export const moduloNoDisponibleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.moduloNoDisponible.path,
  staticData: { breadcrumb: [{ label: "Módulo no disponible" }] },
  component: lazyRouteComponent(
    () => import("@/features/navigation/pages/modulo-no-disponible-page"),
    "ModuloNoDisponiblePage",
  ),
})

// Las reservas de cupo viven ahora en la pestaña "Reservas de cupo" de
// Inscripciones; la URL vieja se conserva solo para no romper enlaces.
export const coberturaReservaCupoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaReservaCupo.path,
  beforeLoad: () => {
    throw redirect({ to: paths.app.coberturaInscritos.getHref(), replace: true })
  },
})

// Ítem de menú "Inscripciones": vista Inscripción y reservas (Cobertura, Sección 3).
export const coberturaInscritosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaInscritos.path,
  validateSearch: inscripcionReservasSearchSchema,
  staticData: { breadcrumb: [COBERTURA_CRUMB, { label: "Inscripción y reservas" }] },
  component: InscripcionReservasPage,
})

const ReservaDetallePage = lazyRouteComponent(
  () => import("@/features/coverage/inscripcion-reservas/pages/reserva-detalle-page"),
  "ReservaDetallePage",
)

export const coberturaReservaDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaReservaDetalle.path,
  staticData: {
    breadcrumb: () => [
      COBERTURA_CRUMB,
      { label: "Reservas de cupo", to: paths.app.coberturaInscritos.getHref() },
      { label: "Detalle" },
    ],
  },
  component: ReservaDetallePage,
})

const AsignarGrupoPage = lazyRouteComponent(
  () => import("@/features/coverage/inscripcion-reservas/pages/asignar-grupo-page"),
  "AsignarGrupoPage",
)

export const coberturaReservaAsignarGrupoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaReservaAsignarGrupo.path,
  staticData: {
    breadcrumb: () => [
      COBERTURA_CRUMB,
      { label: "Reservas de cupo", to: paths.app.coberturaInscritos.getHref() },
      { label: "Asignar grupo" },
    ],
  },
  component: AsignarGrupoPage,
})

const InscripcionDetallePage = lazyRouteComponent(
  () => import("@/features/coverage/inscripcion-reservas/pages/inscripcion-detalle-page"),
  "InscripcionDetallePage",
)

export const coberturaInscripcionDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaInscripcionDetalle.path,
  staticData: {
    breadcrumb: () => [
      COBERTURA_CRUMB,
      { label: "Inscripciones", to: `${paths.app.coberturaInscritos.getHref()}?tab=inscripciones` },
      { label: "Detalle" },
    ],
  },
  component: InscripcionDetallePage,
})

const InscripcionEditarPage = lazyRouteComponent(
  () => import("@/features/coverage/inscripcion-reservas/pages/inscripcion-editar-page"),
  "InscripcionEditarPage",
)

export const coberturaInscripcionEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaInscripcionEditar.path,
  staticData: {
    breadcrumb: () => [
      COBERTURA_CRUMB,
      { label: "Inscripción y reservas", to: `${paths.app.coberturaInscritos.getHref()}?tab=inscripciones` },
      { label: "Editar inscripción" },
    ],
  },
  component: InscripcionEditarPage,
})

const NuevaInscripcionPage = lazyRouteComponent(
  () => import("@/features/coverage/inscripcion-reservas/pages/inscripcion-editar-page"),
  "NuevaInscripcionPage",
)

// Modificar grupo y período son modales sobre la tabla de Configuración: las rutas viejas los abren ahí.
export const coberturaConfigGrupoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaConfigGrupo.path,
  beforeLoad: ({ params }) => {
    throw redirect({
      to: paths.app.coberturaInscritos.getHref(),
      search: { tab: "configuracion", modificar: params.grupoId },
      replace: true,
    } as never)
  },
})

export const coberturaConfigPeriodoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaConfigPeriodo.path,
  beforeLoad: ({ params }) => {
    throw redirect({
      to: paths.app.coberturaInscritos.getHref(),
      search: { tab: "configuracion", conf: "periodos", modificar: params.periodoId },
      replace: true,
    } as never)
  },
})

export const coberturaInscripcionNuevaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaInscripcionNueva.path,
  staticData: {
    breadcrumb: () => [
      COBERTURA_CRUMB,
      { label: "Inscripción y reservas", to: `${paths.app.coberturaInscritos.getHref()}?tab=inscripciones` },
      { label: "Nueva inscripción" },
    ],
  },
  component: NuevaInscripcionPage,
})

const EnrollmentDetailPage = lazyRouteComponent(
  () => import("@/features/coverage/enrollments/pages/enrollment-detail-page"),
  "EnrollmentDetailPage",
)

export const coberturaInscritoDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaInscritoDetalle.path,
  staticData: {
    breadcrumb: () => [
      COBERTURA_CRUMB,
      { label: "Inscripción y reservas", to: paths.app.coberturaInscritos.getHref() },
      { label: "Detalle" },
    ],
  },
  component: EnrollmentDetailPage,
})

export const coberturaMatriculaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaMatricula.path,
  validateSearch: matriculaSearchSchema,
  staticData: { breadcrumb: [COBERTURA_CRUMB, { label: "Matrícula" }] },
  component: MatriculaPage,
})

export const coberturaMatriculaAgregarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaMatriculaAgregar.path,
  staticData: {
    breadcrumb: [
      COBERTURA_CRUMB,
      { label: "Matrícula", to: paths.app.coberturaMatricula.getHref() },
      { label: "Agregar" },
    ],
  },
  component: AddMatriculaPage,
})

export const coberturaMatriculaEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaMatriculaEditar.path,
  validateSearch: matriculaSearchSchema,
  staticData: {
    breadcrumb: [
      COBERTURA_CRUMB,
      { label: "Matrícula", to: paths.app.coberturaMatricula.getHref() },
      { label: "Editar" },
    ],
  },
  component: MatriculaEditPage,
})

export const coberturaMatriculaConfiguracionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaMatriculaConfiguracion.path,
  staticData: {
    breadcrumb: [
      COBERTURA_CRUMB,
      { label: "Matrícula", to: paths.app.coberturaMatricula.getHref() },
      { label: "Configuración" },
    ],
  },
  component: MatriculaFieldConfigPage,
})

export const coberturaMatriculaImportacionesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaMatriculaImportaciones.path,
  staticData: {
    breadcrumb: [
      COBERTURA_CRUMB,
      { label: "Matrícula", to: paths.app.coberturaMatricula.getHref() },
      { label: "Importaciones" },
    ],
  },
  // `importar`: el asistente de esa carga, abierto en un modal sobre la lista.
  validateSearch: (search: Record<string, unknown>): { importar?: SlugImportar } =>
    esSlugImportar(search.importar) ? { importar: search.importar } : {},
  component: ImportacionesPage,
})

type SlugImportar = "matriculas" | "barreras" | "simat"
const esSlugImportar = (v: unknown): v is SlugImportar =>
  v === "matriculas" || v === "barreras" || v === "simat"

export const coberturaMatriculaImportarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaMatriculaImportar.path,
  staticData: {
    breadcrumb: [
      COBERTURA_CRUMB,
      { label: "Matrícula", to: paths.app.coberturaMatricula.getHref() },
      { label: "Importaciones" },
    ],
  },
  // El asistente es un modal sobre la lista: la ruta vieja lo abre ahí.
  beforeLoad: ({ params }) => {
    throw redirect({
      to: paths.app.coberturaMatriculaImportaciones.getHref(),
      search: esSlugImportar(params.tipo) ? { importar: params.tipo } : {},
    } as never)
  },
})

// `detalle/$id` y no `$id` suelto: competía con `agregar` y `configuracion`.
export const coberturaMatriculaDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaMatriculaDetalle.path,
  validateSearch: matriculaSearchSchema,
  staticData: {
    breadcrumb: [
      COBERTURA_CRUMB,
      { label: "Matrícula", to: paths.app.coberturaMatricula.getHref() },
      { label: "Detalle" },
    ],
  },
  component: MatriculaDetailPage,
})

const MatriculaComplementariaPage = lazyRouteComponent(
  () => import("@/features/coverage/matricula-complementaria/pages/matricula-complementaria-page"),
  "MatriculaComplementariaPage",
)
const ConvocatoriaFormPage = lazyRouteComponent(
  () => import("@/features/coverage/matricula-complementaria/pages/convocatoria-form-page"),
  "ConvocatoriaFormPage",
)
const ConvocatoriaDetallePage = lazyRouteComponent(
  () => import("@/features/coverage/matricula-complementaria/pages/convocatoria-detalle-page"),
  "ConvocatoriaDetallePage",
)
const ConvocatoriaSeleccionarPage = lazyRouteComponent(
  () => import("@/features/coverage/matricula-complementaria/pages/convocatoria-seleccionar-page"),
  "ConvocatoriaSeleccionarPage",
)

const COMPLEMENTARIA_CRUMB = { label: "Matrícula complementaria", to: paths.app.coberturaComplementaria.getHref() }

export const coberturaComplementariaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaComplementaria.path,
  validateSearch: matriculaComplementariaSearchSchema,
  staticData: { breadcrumb: [COBERTURA_CRUMB, { label: "Matrícula complementaria" }] },
  component: MatriculaComplementariaPage,
})

const PromocionNivelacionPage = lazyRouteComponent(
  () => import("@/features/coverage/promocion-nivelacion/pages/promocion-nivelacion-page"),
  "PromocionNivelacionPage",
)

export const coberturaPromocionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaPromocion.path,
  validateSearch: promocionNivelacionSearchSchema,
  staticData: { breadcrumb: [COBERTURA_CRUMB, { label: "Promoción y nivelación", to: paths.app.coberturaPromocion.getHref() }] },
  component: PromocionNivelacionPage,
})

const ActualizacionDatosPage = lazyRouteComponent(
  () => import("@/features/coverage/actualizacion-datos/pages/actualizacion-datos-page"),
  "ActualizacionDatosPage",
)

export const coberturaActualizacionDatosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaActualizacionDatos.path,
  validateSearch: actualizacionDatosSearchSchema,
  staticData: {
    breadcrumb: [COBERTURA_CRUMB, { label: "Actualización de datos", to: paths.app.coberturaActualizacionDatos.getHref() }],
  },
  component: ActualizacionDatosPage,
})

const InformesReportesPage = lazyRouteComponent(
  () => import("@/features/coverage/informes-reportes/pages/informes-reportes-page"),
  "InformesReportesPage",
)

export const coberturaInformesReportesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaInformesReportes.path,
  validateSearch: informesReportesSearchSchema,
  staticData: {
    breadcrumb: [COBERTURA_CRUMB, { label: "Informes y reportes", to: paths.app.coberturaInformesReportes.getHref() }],
  },
  component: InformesReportesPage,
})

const InformeMatriculaDetallePage = lazyRouteComponent(
  () => import("@/features/coverage/informes-reportes/pages/informe-matricula-detalle-page"),
  "InformeMatriculaDetallePage",
)

export const coberturaInformesMatriculaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaInformesMatricula.path,
  staticData: {
    breadcrumb: (params: Record<string, string>) => [
      COBERTURA_CRUMB,
      { label: "Informes y reportes", to: paths.app.coberturaInformesReportes.getHref() },
      { label: "Detalle de matrícula", to: paths.app.coberturaInformesMatricula.getHref(params.matriculaId) },
    ],
  },
  component: InformeMatriculaDetallePage,
})

export const coberturaConvocatoriaNuevaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaConvocatoriaNueva.path,
  staticData: { breadcrumb: [COBERTURA_CRUMB, COMPLEMENTARIA_CRUMB, { label: "Nueva convocatoria" }] },
  component: ConvocatoriaFormPage,
})

export const coberturaConvocatoriaDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaConvocatoriaDetalle.path,
  staticData: { breadcrumb: [COBERTURA_CRUMB, COMPLEMENTARIA_CRUMB, { label: "Convocatoria" }] },
  component: ConvocatoriaDetallePage,
})

export const coberturaConvocatoriaEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaConvocatoriaEditar.path,
  staticData: { breadcrumb: [COBERTURA_CRUMB, COMPLEMENTARIA_CRUMB, { label: "Editar convocatoria" }] },
  component: ConvocatoriaFormPage,
})

export const coberturaConvocatoriaSeleccionarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaConvocatoriaSeleccionar.path,
  validateSearch: seleccionarSearchSchema,
  staticData: { breadcrumb: [COBERTURA_CRUMB, COMPLEMENTARIA_CRUMB, { label: "Seleccionar" }] },
  component: ConvocatoriaSeleccionarPage,
})

const PostulacionFormPage = lazyRouteComponent(
  () => import("@/features/coverage/matricula-complementaria/pages/postulacion-form-page"),
  "PostulacionFormPage",
)
const PostulacionDetallePage = lazyRouteComponent(
  () => import("@/features/coverage/matricula-complementaria/pages/postulacion-detalle-page"),
  "PostulacionDetallePage",
)

export const coberturaPostulacionNuevaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaPostulacionNueva.path,
  staticData: { breadcrumb: [COBERTURA_CRUMB, COMPLEMENTARIA_CRUMB, { label: "Nueva postulación" }] },
  // Nueva postulación es un modal sobre la pestaña Postulaciones: la ruta vieja lo abre ahí.
  beforeLoad: () => {
    throw redirect({
      to: paths.app.coberturaComplementaria.getHref(),
      search: { tab: "postulaciones", nueva: "postulacion" },
    } as never)
  },
})

export const coberturaPostulacionDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaPostulacionDetalle.path,
  staticData: { breadcrumb: [COBERTURA_CRUMB, COMPLEMENTARIA_CRUMB, { label: "Postulación" }] },
  component: PostulacionDetallePage,
})

export const coberturaPostulacionCambiarCupoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.coberturaPostulacionCambiarCupo.path,
  staticData: { breadcrumb: [COBERTURA_CRUMB, COMPLEMENTARIA_CRUMB, { label: "Cambiar cupo" }] },
  component: PostulacionFormPage,
})

// Un `NoticeProvider` para las cuatro vistas de auditoría.
const auditsLayoutRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  id: "_audits",
  component: () => (
    <NoticeProvider>
      <Outlet />
    </NoticeProvider>
  ),
})

export const auditoriaSesionesRoute = createRoute({
  getParentRoute: () => auditsLayoutRoute,
  path: paths.app.auditoriaSesiones.path,
  validateSearch: auditsSearchSchema,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, REGISTRO_ACTIVIDAD_CRUMB, { label: "Sesiones" }],
  },
  component: AuditSessionPage,
})

export const auditoriaTablasRoute = createRoute({
  getParentRoute: () => auditsLayoutRoute,
  path: paths.app.auditoriaTablas.path,
  validateSearch: auditTablesSearchSchema,
  staticData: {
    breadcrumb: [
      ADMINISTRACION_CRUMB,
      REGISTRO_ACTIVIDAD_CRUMB,
      { label: "Tablas" },
    ],
  },
  component: AuditTablesPage,
})

export const auditoriaTablaDetalleRoute = createRoute({
  getParentRoute: () => auditsLayoutRoute,
  path: paths.app.auditoriaTablaDetalle.path,
  validateSearch: tableOperationsSearchSchema,
  staticData: {
    breadcrumb: (params) => [
      ADMINISTRACION_CRUMB,
      REGISTRO_ACTIVIDAD_CRUMB,
      { label: "Tablas", to: paths.app.auditoriaTablas.getHref() },
      { label: humanizeSlug(params.tableSlug) },
    ],
  },
  component: TableOperationsPage,
})

/**
 * Ruta anterior de la Bitácora (el módulo iba en `?modulo=`): redirige a la ruta del módulo, con los
 * mismos filtros. Se conserva para enlaces guardados.
 */
export const bitacoraRoute = createRoute({
  getParentRoute: () => auditsLayoutRoute,
  path: paths.app.bitacora.path,
  validateSearch: bitacoraSearchSchema,
  beforeLoad: ({ search }) => {
    const { modulo, ...resto } = search
    throw redirect({
      to: paths.app.bitacoraModulo.getHref(BITACORA_MODULO_SLUG[modulo ?? "ESTABLECIMIENTO"]),
      search: resto,
      replace: true,
    } as never)
  },
})

const DocumentosEmitidosPage = lazyRouteComponent(
  () => import("@/features/bitacora/pages/documentos-emitidos-page"),
  "DocumentosEmitidosPage",
)

/** Registro de actividad · Documentos emitidos (B.8.LIS.1). */
export const bitacoraDocumentosRoute = createRoute({
  getParentRoute: () => auditsLayoutRoute,
  path: paths.app.bitacoraDocumentos.path,
  staticData: {
    breadcrumb: [
      ADMINISTRACION_CRUMB,
      REGISTRO_ACTIVIDAD_CRUMB,
      { label: "Documentos emitidos", to: paths.app.bitacoraDocumentos.getHref() },
    ],
  },
  component: DocumentosEmitidosPage,
})

/** Bitácora de un módulo (B.1.LIS.1): el módulo sale de la ruta y se cambia con el selector de la vista. */
export const bitacoraModuloRoute = createRoute({
  getParentRoute: () => auditsLayoutRoute,
  path: paths.app.bitacoraModulo.path,
  validateSearch: bitacoraSearchSchema,
  staticData: {
    breadcrumb: (params: Record<string, string>) => [
      ADMINISTRACION_CRUMB,
      REGISTRO_ACTIVIDAD_CRUMB,
      { label: "Bitácora", to: paths.app.bitacoraModulo.getHref(BITACORA_MODULO_SLUG.ESTABLECIMIENTO) },
      { label: BITACORA_MODULOS[moduloDeSlug(params.modulo)], to: paths.app.bitacoraModulo.getHref(params.modulo ?? "") },
    ],
  },
  component: BitacoraPage,
})

export const rolesMenusRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.rolesMenus.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Configuración de roles y menús" }],
  },
  component: RolesMenusPage,
})

export const listasValorRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.listasValor.path,
  validateSearch: listasValorSearchSchema,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Lista de valores" }],
  },
  component: ListasValorPage,
})

export const areasOficialesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.areasOficiales.path,
  validateSearch: areasOficialesSearchSchema,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Áreas oficiales" }],
  },
  component: AreasOficialesPage,
})

export const superadministradoresRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.superadministradores.path,
  validateSearch: superadministradoresSearchSchema,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Administradores" }],
  },
  component: SuperadministradoresPage,
})

export const superadministradorNuevoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.superadministradorNuevo.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Administradores", to: paths.app.superadministradores.getHref() }, { label: "Nuevo administrador" }],
  },
  component: SuperadministradorNuevoPage,
})

export const superadministradorEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.superadministradorEditar.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Administradores", to: paths.app.superadministradores.getHref() }, { label: "Modificar administrador" }],
  },
  component: SuperadministradorEditarPage,
})

export const superadministradorDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.superadministradorDetalle.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Administradores", to: paths.app.superadministradores.getHref() }, { label: "Administrador" }],
  },
  component: SuperadministradorDetallePage,
})

export const supervisoresTerritorialesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.supervisoresTerritoriales.path,
  validateSearch: supervisoresSearchSchema,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Supervisores territoriales" }],
  },
  component: SupervisoresTerritorialesPage,
})

export const supervisorNuevoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.supervisorNuevo.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Supervisores territoriales", to: paths.app.supervisoresTerritoriales.getHref() }, { label: "Nuevo supervisor territorial" }],
  },
  component: SupervisorNuevoPage,
})

export const supervisorEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.supervisorEditar.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Supervisores territoriales", to: paths.app.supervisoresTerritoriales.getHref() }, { label: "Modificar supervisor territorial" }],
  },
  component: SupervisorEditarPage,
})

export const supervisorDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.supervisorDetalle.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Supervisores territoriales", to: paths.app.supervisoresTerritoriales.getHref() }, { label: "Supervisor territorial" }],
  },
  component: SupervisorDetallePage,
})

export const administradoresTerritorialesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.administradoresTerritoriales.path,
  validateSearch: administradoresSearchSchema,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Administradores territoriales" }],
  },
  component: AdministradoresTerritorialesPage,
})

export const administradorNuevoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.administradorNuevo.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Administradores territoriales", to: paths.app.administradoresTerritoriales.getHref() }, { label: "Nuevo administrador territorial" }],
  },
  component: AdministradorNuevoPage,
})

export const administradorEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.administradorEditar.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Administradores territoriales", to: paths.app.administradoresTerritoriales.getHref() }, { label: "Modificar administrador territorial" }],
  },
  component: AdministradorEditarPage,
})

export const administradorDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.administradorDetalle.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Administradores territoriales", to: paths.app.administradoresTerritoriales.getHref() }, { label: "Administrador territorial" }],
  },
  component: AdministradorDetallePage,
})

export const criteriosPrioridadRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.criteriosPrioridad.path,
  validateSearch: criteriosPrioridadSearchSchema,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Criterios de prioridad" }],
  },
  component: CriteriosPrioridadPage,
})

const CRITERIOS_CRUMB = { label: "Criterios de prioridad", to: paths.app.criteriosPrioridad.getHref() }

export const criterioPrioridadNuevoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.criterioPrioridadNuevo.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, CRITERIOS_CRUMB, { label: "Nuevo criterio" }],
  },
  component: CriterioNuevoPage,
})

export const criterioPrioridadDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.criterioPrioridadDetalle.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, CRITERIOS_CRUMB, { label: "Ver detalle" }],
  },
  component: CriterioDetallePage,
})

export const criterioPrioridadModificarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.criterioPrioridadModificar.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, CRITERIOS_CRUMB, { label: "Modificar" }],
  },
  component: CriterioModificarPage,
})

export const parametrosEdadRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.parametrosEdad.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Parámetros de edad" }],
  },
  component: ParametrosEdadPage,
})

export const parametrosInclusionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.parametrosInclusion.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Parámetros de inclusión" }],
  },
  component: ParametrosInclusionTerritorialPage,
})

export const relacionesAlumnoGrupoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.relacionesAlumnoGrupo.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Relaciones alumno-grupo" }],
  },
  component: RelacionesAlumnoGrupoPage,
})

export const festivosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.festivos.path,
  validateSearch: festivosSearchSchema,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Festivos" }],
  },
  component: FestivosPage,
})

const LicenciaPage = lazyRouteComponent(
  () => import("@/features/administration/licencia/pages/licencia-page"),
  "LicenciaPage"
)

export const licenciaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.licencia.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Licencia", to: paths.app.licencia.getHref() }],
  },
  component: LicenciaPage,
})

const TARJETAS_INICIO_CRUMB = { label: "Tarjetas del Inicio", to: paths.app.tarjetasInicio.getHref() }

export const tarjetasInicioRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.tarjetasInicio.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Tarjetas del Inicio" }],
  },
  component: TarjetasInicioPage,
})

export const tarjetasInicioNuevaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.tarjetasInicioNueva.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, TARJETAS_INICIO_CRUMB, { label: "Nueva tarjeta" }],
  },
  component: TarjetaFormPage,
})

export const tarjetasInicioEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.tarjetasInicioEditar.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, TARJETAS_INICIO_CRUMB, { label: "Modificar tarjeta" }],
  },
  component: TarjetaFormPage,
})

export const tarjetasInicioDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.tarjetasInicioDetalle.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, TARJETAS_INICIO_CRUMB, { label: "Detalle de la tarjeta" }],
  },
  component: TarjetaDetallePage,
})
// Evaluación del Desempeño (módulo D). Las vistas se agregan por fase (docs/evaluacion-desempeno/PLAN-…).
// La miga del módulo lleva a su primer ítem del menú (Ciclos), como el `path` del grupo.
const DESEMPENO_CRUMB = { label: "Evaluación del desempeño", to: paths.app.desempenoCiclos.getHref() }
const DESEMPENO_CONFIGURACION_CRUMB = { label: "Configuración", to: paths.app.desempenoConfiguracion.getHref() }
const DESEMPENO_CICLOS_CRUMB = { label: "Ciclos", to: paths.app.desempenoCiclos.getHref() }

export const desempenoCiclosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoCiclos.path,
  validateSearch: ciclosDesempenoSearchSchema,
  staticData: { breadcrumb: [DESEMPENO_CRUMB, DESEMPENO_CICLOS_CRUMB] },
  component: lazyRouteComponent(() => import("@/features/evaluacion-desempeno/pages/ciclos-page"), "CiclosDesempenoPage"),
})

export const desempenoCicloDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoCicloDetalle.path,
  validateSearch: cicloDetalleSearchSchema,
  staticData: {
    breadcrumb: [DESEMPENO_CRUMB, DESEMPENO_CICLOS_CRUMB, { label: "Detalle del ciclo", to: paths.app.desempenoCiclos.getHref() }],
  },
  component: lazyRouteComponent(() => import("@/features/evaluacion-desempeno/pages/ciclo-detalle-page"), "CicloDetallePage"),
})

const DESEMPENO_EVALUACIONES_CRUMB = { label: "Evaluaciones", to: paths.app.desempenoEvaluaciones.getHref() }

export const desempenoEvaluacionesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoEvaluaciones.path,
  validateSearch: evaluacionesSearchSchema,
  staticData: { breadcrumb: [DESEMPENO_CRUMB, DESEMPENO_EVALUACIONES_CRUMB] },
  component: lazyRouteComponent(() => import("@/features/evaluacion-desempeno/pages/evaluaciones-page"), "EvaluacionesPage"),
})

export const desempenoEvaluacionDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoEvaluacionDetalle.path,
  validateSearch: fichaEvaluacionSearchSchema,
  staticData: {
    breadcrumb: [DESEMPENO_CRUMB, DESEMPENO_EVALUACIONES_CRUMB, { label: "Ficha de la evaluación", to: paths.app.desempenoEvaluaciones.getHref() }],
  },
  component: lazyRouteComponent(() => import("@/features/evaluacion-desempeno/pages/ficha-evaluacion-page"), "FichaEvaluacionPage"),
})

export const desempenoPautaObservacionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoPautaObservacion.path,
  staticData: {
    breadcrumb: [DESEMPENO_CRUMB, DESEMPENO_EVALUACIONES_CRUMB, { label: "Pauta de observación de clase", to: paths.app.desempenoEvaluaciones.getHref() }],
  },
  component: lazyRouteComponent(() => import("@/features/evaluacion-desempeno/pages/pauta-observacion-page"), "PautaObservacionPage"),
})

export const desempenoEncuestasResultadosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoEncuestasResultados.path,
  staticData: {
    breadcrumb: [DESEMPENO_CRUMB, DESEMPENO_EVALUACIONES_CRUMB, { label: "Encuestas", to: paths.app.desempenoEvaluaciones.getHref() }],
  },
  component: lazyRouteComponent(() => import("@/features/evaluacion-desempeno/pages/encuestas-resultados-page"), "EncuestasResultadosPage"),
})

export const desempenoEncuestasCicloRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoEncuestasCiclo.path,
  validateSearch: encuestasCicloSearchSchema,
  staticData: {
    breadcrumb: [DESEMPENO_CRUMB, DESEMPENO_CICLOS_CRUMB, { label: "Encuestas", to: paths.app.desempenoEncuestasCiclo.getHref() }],
  },
  component: lazyRouteComponent(() => import("@/features/evaluacion-desempeno/pages/encuestas-ciclo-page"), "EncuestasCicloPage"),
})

const DESEMPENO_RECURSOS_CRUMB = { label: "Recursos y solicitudes", to: paths.app.desempenoRecursosSolicitudes.getHref() }

export const desempenoRecursosSolicitudesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoRecursosSolicitudes.path,
  validateSearch: recursosSolicitudesSearchSchema,
  staticData: { breadcrumb: [DESEMPENO_CRUMB, DESEMPENO_RECURSOS_CRUMB] },
  component: lazyRouteComponent(() => import("@/features/evaluacion-desempeno/pages/recursos-solicitudes-page"), "RecursosSolicitudesPage"),
})

export const desempenoRecursoDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoRecursoDetalle.path,
  staticData: { breadcrumb: [DESEMPENO_CRUMB, DESEMPENO_RECURSOS_CRUMB] },
  // Ver detalle del recurso es un modal sobre el listado de Recursos: la ruta vieja lo abre ahí.
  beforeLoad: ({ params }) => {
    throw redirect({
      to: paths.app.desempenoRecursosSolicitudes.getHref(),
      search: { pestana: "recursos", recurso: Number(params.id), page: 0, pageSize: 50 },
    } as never)
  },
})

export const desempenoConsolidadoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoConsolidado.path,
  validateSearch: consolidadoSearchSchema,
  staticData: { breadcrumb: [DESEMPENO_CRUMB, { label: "Consolidado", to: paths.app.desempenoConsolidado.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/evaluacion-desempeno/pages/consolidado-page"), "ConsolidadoPage"),
})

export const desempenoMiEvaluacionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoMiEvaluacion.path,
  validateSearch: miEvaluacionSearchSchema,
  staticData: { breadcrumb: [DESEMPENO_CRUMB, { label: "Mi evaluación", to: paths.app.desempenoMiEvaluacion.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/evaluacion-desempeno/pages/mi-evaluacion-page"), "MiEvaluacionPage"),
})

export const desempenoConfiguracionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoConfiguracion.path,
  validateSearch: configuracionDesempenoSearchSchema,
  staticData: { breadcrumb: [DESEMPENO_CRUMB, DESEMPENO_CONFIGURACION_CRUMB] },
  component: lazyRouteComponent(() => import("@/features/evaluacion-desempeno/pages/configuracion-page"), "ConfiguracionDesempenoPage"),
})

export const desempenoProtocoloAgregarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoProtocoloAgregar.path,
  validateSearch: agregarProtocoloSearchSchema,
  staticData: {
    breadcrumb: [DESEMPENO_CRUMB, DESEMPENO_CONFIGURACION_CRUMB, { label: "Nuevo protocolo", to: paths.app.desempenoProtocoloAgregar.getHref() }],
  },
  component: lazyRouteComponent(() => import("@/features/evaluacion-desempeno/pages/protocolo-form-page"), "ProtocoloAgregarPage"),
})

export const desempenoProtocoloEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoProtocoloEditar.path,
  staticData: {
    breadcrumb: [DESEMPENO_CRUMB, DESEMPENO_CONFIGURACION_CRUMB, { label: "Modificar protocolo", to: paths.app.desempenoConfiguracion.getHref() }],
  },
  component: lazyRouteComponent(() => import("@/features/evaluacion-desempeno/pages/protocolo-form-page"), "ProtocoloEditarPage"),
})

export const desempenoProtocoloDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.desempenoProtocoloDetalle.path,
  staticData: {
    breadcrumb: [DESEMPENO_CRUMB, DESEMPENO_CONFIGURACION_CRUMB, { label: "Detalle del protocolo", to: paths.app.desempenoConfiguracion.getHref() }],
  },
  component: lazyRouteComponent(() => import("@/features/evaluacion-desempeno/pages/protocolo-form-page"), "ProtocoloDetallePage"),
})

// Configuración de reportes (módulo R). La miga del módulo lleva a su primer ítem del menú (Documentos).
const CONFIGURACION_REPORTES_CRUMB = { label: "Configuración de reportes", to: paths.app.configuracionReportesDocumentos.getHref() }
const CONFIGURACION_REPORTES_DOCUMENTOS_CRUMB = { label: "Documentos", to: paths.app.configuracionReportesDocumentos.getHref() }

export const configuracionReportesDocumentosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.configuracionReportesDocumentos.path,
  validateSearch: documentosSearchSchema,
  staticData: { breadcrumb: [CONFIGURACION_REPORTES_CRUMB, CONFIGURACION_REPORTES_DOCUMENTOS_CRUMB] },
  component: lazyRouteComponent(() => import("@/features/configuracion-reportes/pages/documentos-page"), "DocumentosPage"),
})

export const configuracionReportesDocumentoConfigurarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.configuracionReportesDocumentoConfigurar.path,
  validateSearch: documentoConfigurarSearchSchema,
  staticData: {
    breadcrumb: [
      CONFIGURACION_REPORTES_CRUMB,
      CONFIGURACION_REPORTES_DOCUMENTOS_CRUMB,
      { label: "Configurar documento", to: paths.app.configuracionReportesDocumentos.getHref() },
    ],
  },
  component: lazyRouteComponent(() => import("@/features/configuracion-reportes/pages/documento-configurar-page"), "DocumentoConfigurarPage"),
})

const PLANTILLAS_BASE_CRUMB = { label: "Plantillas base", to: paths.app.configuracionReportesPlantillas.getHref() }
// Quien solo tiene Plantillas base no abre Documentos: la miga del módulo lleva a su propia vista.
const PLANTILLAS_MODULO_CRUMB = { ...PLANTILLAS_BASE_CRUMB, label: "Configuración de reportes" }

export const configuracionReportesPlantillasRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.configuracionReportesPlantillas.path,
  validateSearch: plantillasBaseSearchSchema,
  staticData: { breadcrumb: [PLANTILLAS_MODULO_CRUMB, PLANTILLAS_BASE_CRUMB] },
  component: lazyRouteComponent(() => import("@/features/configuracion-reportes/pages/plantillas-base-page"), "PlantillasBasePage"),
})

export const configuracionReportesPlantillaNuevaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.configuracionReportesPlantillaNueva.path,
  validateSearch: plantillaConfigurarSearchSchema,
  staticData: {
    breadcrumb: [
      PLANTILLAS_MODULO_CRUMB,
      PLANTILLAS_BASE_CRUMB,
      { label: "Nuevo documento", to: paths.app.configuracionReportesPlantillaNueva.getHref() },
    ],
  },
  component: lazyRouteComponent(() => import("@/features/configuracion-reportes/pages/plantilla-nueva-page"), "PlantillaNuevaPage"),
})

export const configuracionReportesPlantillaConfigurarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.configuracionReportesPlantillaConfigurar.path,
  validateSearch: plantillaConfigurarSearchSchema,
  staticData: {
    breadcrumb: [
      PLANTILLAS_MODULO_CRUMB,
      PLANTILLAS_BASE_CRUMB,
      { label: "Configurar documento", to: paths.app.configuracionReportesPlantillas.getHref() },
    ],
  },
  component: lazyRouteComponent(() => import("@/features/configuracion-reportes/pages/plantilla-configurar-page"), "PlantillaConfigurarPage"),
})

export const configuracionReportesAvisoConfigurarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.configuracionReportesAvisoConfigurar.path,
  validateSearch: avisoConfigurarSearchSchema,
  staticData: {
    breadcrumb: [
      PLANTILLAS_MODULO_CRUMB,
      PLANTILLAS_BASE_CRUMB,
      { label: "Configurar aviso por correo", to: paths.app.configuracionReportesPlantillas.getHref() },
    ],
  },
  component: lazyRouteComponent(() => import("@/features/configuracion-reportes/pages/aviso-configurar-page"), "AvisoConfigurarPage"),
})

const REPORTES_EXTERNOS_CRUMB = { label: "Reportes externos", to: paths.app.configuracionReportesExternos.getHref() }
// Como Plantillas base: quien solo tiene Reportes externos no abre Documentos.
const REPORTES_EXTERNOS_MODULO_CRUMB = { ...REPORTES_EXTERNOS_CRUMB, label: "Configuración de reportes" }

export const configuracionReportesExternosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.configuracionReportesExternos.path,
  validateSearch: reportesExternosSearchSchema,
  staticData: { breadcrumb: [REPORTES_EXTERNOS_MODULO_CRUMB, REPORTES_EXTERNOS_CRUMB] },
  component: lazyRouteComponent(() => import("@/features/configuracion-reportes/pages/reportes-externos-page"), "ReportesExternosPage"),
})

export const configuracionReportesExternoConfigurarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.configuracionReportesExternoConfigurar.path,
  validateSearch: reporteConfigurarSearchSchema,
  staticData: {
    breadcrumb: [
      REPORTES_EXTERNOS_MODULO_CRUMB,
      REPORTES_EXTERNOS_CRUMB,
      { label: "Configurar reporte", to: paths.app.configuracionReportesExternos.getHref() },
    ],
  },
  component: lazyRouteComponent(() => import("@/features/configuracion-reportes/pages/reporte-externo-configurar-page"), "ReporteExternoConfigurarPage"),
})

const TEXTOS_PUBLICOS_CRUMB = { label: "Textos públicos", to: paths.app.textosPublicos.getHref() }

export const textosPublicosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.textosPublicos.path,
  validateSearch: textosPublicosSearchSchema,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Textos públicos" }],
  },
  component: TextosPublicosPage,
})

export const textosPublicosNuevaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.textosPublicosNueva.path,
  validateSearch: nuevaVersionSearchSchema,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, TEXTOS_PUBLICOS_CRUMB, { label: "Nueva versión" }],
  },
  component: VersionFormPage,
})

export const textosPublicosEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.textosPublicosEditar.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, TEXTOS_PUBLICOS_CRUMB, { label: "Modificar versión" }],
  },
  component: VersionFormPage,
})

export const textosPublicosDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.textosPublicosDetalle.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, TEXTOS_PUBLICOS_CRUMB, { label: "Ver versión" }],
  },
  component: VersionDetallePage,
})

const CONSERVACION_CRUMB = { label: "Conservación de datos", to: paths.app.conservacionDatos.getHref() }

export const conservacionDatosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.conservacionDatos.path,
  validateSearch: conservacionSearchSchema,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, { label: "Conservación de datos" }],
  },
  component: ConservacionDatosPage,
})

export const conservacionPoliticaNuevaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.conservacionPoliticaNueva.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, CONSERVACION_CRUMB, { label: "Nueva política" }],
  },
  component: PoliticaFormPage,
})

export const conservacionPoliticaEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.conservacionPoliticaEditar.path,
  staticData: {
    breadcrumb: [ADMINISTRACION_CRUMB, CONSERVACION_CRUMB, { label: "Modificar política" }],
  },
  component: PoliticaFormPage,
})

export const conservacionVencidoDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.conservacionVencidoDetalle.path,
  validateSearch: vencidoDetalleSearchSchema,
  staticData: {
    breadcrumb: [
      ADMINISTRACION_CRUMB,
      CONSERVACION_CRUMB,
      { label: "Vencidos", to: `${paths.app.conservacionDatos.getHref()}?tab=vencidos` },
      { label: "Detalle del lote" },
    ],
  },
  component: VencidoDetallePage,
})

// Un `NoticeProvider` compartido: el aviso de un formulario sigue visible al
// volver al listado.
const establishmentLayoutRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  id: "_establishment",
  component: () => (
    <NoticeProvider>
      <Outlet />
    </NoticeProvider>
  ),
})

export const establishmentsRoute = createRoute({
  getParentRoute: () => establishmentLayoutRoute,
  path: paths.app.establishments.general.path,
  validateSearch: establishmentsSearchSchema,
  staticData: { breadcrumb: [ESTABLECIMIENTO_CRUMB, { label: "Establecimiento" }] },
  component: EstablishmentsPage,
})

export const campusesRoute = createRoute({
  getParentRoute: () => establishmentLayoutRoute,
  path: paths.app.establishments.campuses.path,
  validateSearch: campusesSearchSchema,
  staticData: { breadcrumb: [ESTABLECIMIENTO_CRUMB, { label: "Sedes" }] },
  component: CampusesPage,
})

const SEDES_CRUMB = { label: "Sedes", to: paths.app.establishments.campuses.getHref() }

export const campusAddRoute = createRoute({
  getParentRoute: () => establishmentLayoutRoute,
  path: paths.app.establishments.campusAdd.path,
  staticData: { breadcrumb: [ESTABLECIMIENTO_CRUMB, SEDES_CRUMB, { label: "Nueva sede" }] },
  component: CampusFormPage,
})

export const campusDetailRoute = createRoute({
  getParentRoute: () => establishmentLayoutRoute,
  path: paths.app.establishments.campusDetail.path,
  staticData: { breadcrumb: [ESTABLECIMIENTO_CRUMB, SEDES_CRUMB, { label: "Detalle" }] },
  component: CampusFormPage,
})

export const campusEditRoute = createRoute({
  getParentRoute: () => establishmentLayoutRoute,
  path: paths.app.establishments.campusEdit.path,
  validateSearch: campusEditSearchSchema,
  staticData: { breadcrumb: [ESTABLECIMIENTO_CRUMB, SEDES_CRUMB, { label: "Modificar" }] },
  component: CampusFormPage,
})

export const employeesRoute = createRoute({
  getParentRoute: () => establishmentLayoutRoute,
  path: paths.app.establishments.officials.path,
  validateSearch: employeesSearchSchema,
  staticData: { breadcrumb: [ESTABLECIMIENTO_CRUMB, { label: "Funcionarios" }] },
  component: EmployeesPage,
})

const FUNCIONARIOS_CRUMB = { label: "Funcionarios", to: paths.app.establishments.officials.getHref() }

export const employeeAddRoute = createRoute({
  getParentRoute: () => establishmentLayoutRoute,
  path: paths.app.establishments.officialAdd.path,
  validateSearch: employeeFormSearchSchema,
  staticData: { breadcrumb: [ESTABLECIMIENTO_CRUMB, FUNCIONARIOS_CRUMB, { label: "Nuevo funcionario" }] },
  component: EmployeeFormPage,
})

export const employeeDetailRoute = createRoute({
  getParentRoute: () => establishmentLayoutRoute,
  path: paths.app.establishments.officialDetail.path,
  validateSearch: employeeFormSearchSchema,
  staticData: { breadcrumb: [ESTABLECIMIENTO_CRUMB, FUNCIONARIOS_CRUMB, { label: "Detalle" }] },
  component: EmployeeFormPage,
})

export const employeeEditRoute = createRoute({
  getParentRoute: () => establishmentLayoutRoute,
  path: paths.app.establishments.officialEdit.path,
  validateSearch: employeeFormSearchSchema,
  staticData: { breadcrumb: [ESTABLECIMIENTO_CRUMB, FUNCIONARIOS_CRUMB, { label: "Modificar" }] },
  component: EmployeeFormPage,
})

export const employeeRolesRoute = createRoute({
  getParentRoute: () => establishmentLayoutRoute,
  path: paths.app.establishments.officialRoles.path,
  validateSearch: employeeFormSearchSchema,
  staticData: { breadcrumb: [ESTABLECIMIENTO_CRUMB, FUNCIONARIOS_CRUMB, { label: "Roles y permisos" }] },
  component: EmployeeRolesPage,
})

export const employeeRolePermissionsRoute = createRoute({
  getParentRoute: () => establishmentLayoutRoute,
  path: paths.app.establishments.officialRolePermissions.path,
  validateSearch: employeeFormSearchSchema,
  staticData: {
    breadcrumb: (params) => [
      ESTABLECIMIENTO_CRUMB,
      FUNCIONARIOS_CRUMB,
      { label: "Roles y permisos", to: paths.app.establishments.officialRoles.getHref(params.employeeId) },
      { label: "Permisos" },
    ],
  },
  component: EmployeeRolePermissionsPage,
})

export const addEstablishmentRoute = createRoute({
  getParentRoute: () => establishmentLayoutRoute,
  path: paths.app.establishments.add.path,
  validateSearch: establishmentsSearchSchema,
  staticData: {
    breadcrumb: [
      ESTABLECIMIENTO_CRUMB,
      { label: "Establecimiento", to: paths.app.establishments.general.getHref() },
      { label: "Agregar" },
    ],
  },
  component: AddEstablishmentPage,
})

export const establishmentDetailRoute = createRoute({
  getParentRoute: () => establishmentLayoutRoute,
  path: paths.app.establishments.detail.path,
  validateSearch: establishmentsSearchSchema,
  staticData: {
    breadcrumb: [
      ESTABLECIMIENTO_CRUMB,
      { label: "Establecimiento", to: paths.app.establishments.general.getHref() },
      { label: "Detalle" },
    ],
  },
  component: EstablishmentDetailPage,
})

export const editEstablishmentRoute = createRoute({
  getParentRoute: () => establishmentLayoutRoute,
  path: paths.app.establishments.edit.path,
  validateSearch: establishmentsSearchSchema,
  staticData: {
    breadcrumb: [
      ESTABLECIMIENTO_CRUMB,
      { label: "Establecimiento", to: paths.app.establishments.general.getHref() },
      { label: "Editar" },
    ],
  },
  component: AddEstablishmentPage,
})

export const auditoriaSesionOperacionesRoute = createRoute({
  getParentRoute: () => auditsLayoutRoute,
  path: paths.app.auditoriaSesionOperaciones.path,
  validateSearch: sessionOperationsSearchSchema,
  staticData: {
    breadcrumb: [
      ADMINISTRACION_CRUMB,
      REGISTRO_ACTIVIDAD_CRUMB,
      { label: "Sesiones", to: paths.app.auditoriaSesiones.getHref() },
      { label: "Operaciones" },
    ],
  },
  component: SessionOperationsPage,
})

export const periodosAcademicosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.periodosAcademicos.path,
  validateSearch: academicPeriodsSearchSchema,
  staticData: { breadcrumb: [ESTABLECIMIENTO_CRUMB, { label: "Períodos académicos" }] },
  component: AcademicPeriodsPage,
})

export const periodosAcademicosAgregarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.periodosAcademicosAgregar.path,
  validateSearch: academicPeriodsSearchSchema,
  staticData: {
    breadcrumb: [ESTABLECIMIENTO_CRUMB, PERIODOS_CRUMB, { label: "Agregar" }],
  },
  component: AcademicPeriodConfigPage,
})

export const periodosAcademicosVerRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.periodosAcademicosVer.path,
  validateSearch: academicPeriodsSearchSchema,
  staticData: {
    breadcrumb: [ESTABLECIMIENTO_CRUMB, PERIODOS_CRUMB, { label: "Ver" }],
  },
  component: AcademicPeriodViewPage,
})

export const periodosAcademicosEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.periodosAcademicosEditar.path,
  validateSearch: academicPeriodsSearchSchema,
  staticData: {
    breadcrumb: [ESTABLECIMIENTO_CRUMB, PERIODOS_CRUMB, { label: "Editar" }],
  },
  component: AcademicPeriodConfigPage,
})

const gradeCrumbs = (periodId: string, label: string) => [
  ESTABLECIMIENTO_CRUMB,
  PERIODOS_CRUMB,
  { label: "Editar", to: paths.app.periodosAcademicosEditar.getHref(periodId) },
  { label },
]

export const periodosGradoAgregarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.periodosGradoAgregar.path,
  staticData: {
    breadcrumb: (params) => gradeCrumbs(params.periodId, "Nuevo grado"),
  },
  component: GradePage,
})

export const periodosGradoEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.periodosGradoEditar.path,
  validateSearch: gradeSearchSchema,
  staticData: {
    breadcrumb: (params) => gradeCrumbs(params.periodId, "Grado"),
  },
  component: GradePage,
})

const GroupPage = lazyRouteComponent(
  () => import("@/features/establishment/academic-period/pages/group-page"),
  "GroupPage",
)

const groupCrumbs = (periodId: string, gradeId: string, label: string) => [
  ESTABLECIMIENTO_CRUMB,
  PERIODOS_CRUMB,
  { label: "Editar", to: paths.app.periodosAcademicosEditar.getHref(periodId) },
  { label: "Grado", to: paths.app.periodosGradoEditar.getHref(periodId, gradeId) },
  { label },
]

export const periodosGrupoAgregarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.periodosGrupoAgregar.path,
  validateSearch: gradeSearchSchema,
  staticData: {
    breadcrumb: (params) => groupCrumbs(params.periodId, params.gradeId, "Nuevo grupo"),
  },
  component: GroupPage,
})

export const periodosGrupoEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.periodosGrupoEditar.path,
  validateSearch: gradeSearchSchema,
  staticData: {
    breadcrumb: (params) => groupCrumbs(params.periodId, params.gradeId, "Grupo"),
  },
  component: GroupPage,
})

const ReportsPage = lazyRouteComponent(
  () => import("@/features/academic-management/reports/pages/reports-page"),
  "ReportsPage",
)
const PlanillaInformePage = lazyRouteComponent(
  () => import("@/features/academic-management/reports/pages/planilla-informe-page"),
  "PlanillaInformePage",
)
const EstadisticaPage = lazyRouteComponent(
  () => import("@/features/academic-management/reports/pages/estadistica-page"),
  "EstadisticaPage",
)
const CurricularReferencesPage = lazyRouteComponent(
  () => import("@/features/academic-management/curricular-references/pages/curricular-references-page"),
  "CurricularReferencesPage",
)
const CurricularReferenceDetailPage = lazyRouteComponent(
  () =>
    import(
      "@/features/academic-management/curricular-references/pages/curricular-reference-detail-page"
    ),
  "CurricularReferenceDetailPage",
)

export const gestionAcademicaInformesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.gestionAcademicaInformes.path,
  validateSearch: informesSearchSchema,
  staticData: { breadcrumb: [GESTION_ACADEMICA_CRUMB, { label: "Informes" }] },
  component: ReportsPage,
})

const INFORMES_CRUMB = { label: "Informes", to: paths.app.gestionAcademicaInformes.getHref() }

export const planillaInformeRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.gestionAcademicaInformesPlanilla.path,
  validateSearch: planillaInformeSearchSchema,
  staticData: { breadcrumb: [GESTION_ACADEMICA_CRUMB, INFORMES_CRUMB, { label: "Planilla de calificación" }] },
  component: PlanillaInformePage,
})

export const estadisticaRendimientoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.gestionAcademicaInformesEstadistica.path,
  validateSearch: estadisticaSearchSchema,
  staticData: { breadcrumb: [GESTION_ACADEMICA_CRUMB, INFORMES_CRUMB, { label: "Estadística de rendimiento" }] },
  component: EstadisticaPage,
})

export const gestionAcademicaReferentesCurricularesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.gestionAcademicaReferentesCurriculares.path,
  validateSearch: curricularReferencesSearchSchema,
  staticData: { breadcrumb: [GESTION_ACADEMICA_CRUMB, { label: "Referentes curriculares" }] },
  component: CurricularReferencesPage,
})

const REFERENTES_CURRICULARES_CRUMB = {
  label: "Referentes curriculares",
  to: paths.app.gestionAcademicaReferentesCurriculares.getHref(),
}

export const gestionAcademicaReferentesCurricularesDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.gestionAcademicaReferentesCurricularesDetalle.path,
  validateSearch: curricularReferencesSearchSchema,
  staticData: {
    breadcrumb: [GESTION_ACADEMICA_CRUMB, REFERENTES_CURRICULARES_CRUMB, { label: "Detalle" }],
  },
  component: CurricularReferenceDetailPage,
})

const SeguimientoEnsenanzaPage = lazyRouteComponent(
  () => import("@/features/academic-management/seguimiento-ensenanza/pages/seguimiento-ensenanza-page"),
  "SeguimientoEnsenanzaPage",
)

export const seguimientoEnsenanzaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.seguimientoEnsenanza.path,
  validateSearch: seguimientoSearchSchema,
  staticData: { breadcrumb: [GESTION_ACADEMICA_CRUMB, { label: "Seguimiento de la enseñanza" }] },
  component: SeguimientoEnsenanzaPage,
})

const SeguimientoAgendaPage = lazyRouteComponent(
  () => import("@/features/academic-management/seguimiento-ensenanza/pages/seguimiento-agenda-page"),
  "SeguimientoAgendaPage",
)

export const seguimientoEnsenanzaAgendaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.seguimientoEnsenanzaAgenda.path,
  validateSearch: seguimientoAgendaSearchSchema,
  staticData: {
    breadcrumb: [
      GESTION_ACADEMICA_CRUMB,
      { label: "Seguimiento de la enseñanza", to: paths.app.seguimientoEnsenanza.getHref() },
      { label: "Agenda" },
    ],
  },
  component: SeguimientoAgendaPage,
})

const PLANEADOR_CRUMB = {
  label: "Planeador",
  to: paths.app.planeadorActividades.getHref(),
}

export const planeadorRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.planeadorActividades.path,
  validateSearch: planeadorSearchSchema,
  staticData: { breadcrumb: [PLANEADOR_CRUMB] },
  component: PlaneadorPage,
})

const PlaneadorEstadisticaPage = lazyRouteComponent(
  () => import("@/features/planeador/pages/planeador-estadistica-page"),
  "PlaneadorEstadisticaPage",
)

export const planeadorEstadisticaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.planeadorEstadistica.path,
  validateSearch: planeadorEstadisticaSearchSchema,
  staticData: { breadcrumb: [PLANEADOR_CRUMB, { label: "Estadística de mis actividades" }] },
  component: PlaneadorEstadisticaPage,
})

export const planeadorActividadCrearRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.planeadorActividadCrear.path,
  validateSearch: planeadorActividadCrearSearchSchema,
  staticData: { breadcrumb: [PLANEADOR_CRUMB, { label: "Agregar" }] },
  component: PlaneadorCrearActividadPage,
})

// La miga del medio es la pestaña de Unidades (`?instrumento=`).
const unidadesCrumb = (search: Record<string, unknown>) => ({
  label: typeof search.instrumento === "string" && search.instrumento ? search.instrumento : "Unidad temática",
})

export const planeadorUnidadesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.planeadorUnidades.path,
  validateSearch: planeadorUnidadesSearchSchema,
  staticData: { breadcrumb: (_params, search) => [PLANEADOR_CRUMB, unidadesCrumb(search)] },
  component: PlaneadorUnidadesPage,
})

// El detalle no tiene schema propio: `instrumento` solo alimenta la miga (como en Editar).
export const planeadorUnidadDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.planeadorUnidadDetalle.path,
  validateSearch: planeadorUnidadEditarSearchSchema,
  staticData: {
    breadcrumb: (_params, search) => [PLANEADOR_CRUMB, unidadesCrumb(search), { label: "Detalle" }],
  },
  component: PlaneadorUnidadDetallePage,
})

export const planeadorUnidadCrearRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.planeadorUnidadCrear.path,
  validateSearch: planeadorUnidadCrearSearchSchema,
  staticData: {
    breadcrumb: (_params, search) => [PLANEADOR_CRUMB, unidadesCrumb(search), { label: "Agregar" }],
  },
  component: PlaneadorCrearUnidadPage,
})

export const planeadorUnidadEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.planeadorUnidadEditar.path,
  validateSearch: planeadorUnidadEditarSearchSchema,
  staticData: {
    breadcrumb: (_params, search) => [PLANEADOR_CRUMB, unidadesCrumb(search), { label: "Editar" }],
  },
  component: PlaneadorEditarUnidadPage,
})

export const planeadorActividadEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.planeadorActividadEditar.path,
  staticData: {
    breadcrumb: (params) => [
      PLANEADOR_CRUMB,
      { label: `Actividad ${params.actividadId}` },
      { label: "Editar" },
    ],
  },
  component: PlaneadorEditarActividadPage,
})

export const planeadorSeguimientoAdaptacionesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.planeadorSeguimientoAdaptaciones.path,
  validateSearch: planeadorSeguimientoAdaptacionesSearchSchema,
  staticData: {
    breadcrumb: [PLANEADOR_CRUMB, { label: "Seguimiento de adaptaciones" }],
  },
  component: PlaneadorSeguimientoAdaptacionesPage,
})

export const planeadorAprobacionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.planeadorAprobacion.path,
  staticData: {
    breadcrumb: [PLANEADOR_CRUMB, { label: "Aprobación de cambios" }],
  },
  component: PlaneadorAprobacionPage,
})

export const planeadorRecursoPreviewRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.planeadorRecursoPreview.path,
  validateSearch: planeadorRecursoPreviewSearchSchema,
  staticData: {
    breadcrumb: [PLANEADOR_CRUMB, { label: "Vista previa del recurso" }],
  },
  component: PlaneadorRecursoPreviewPage,
})

export const planeadorPlanillaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.planeadorPlanilla.path,
  staticData: {
    breadcrumb: [PLANEADOR_CRUMB, { label: "Planilla de calificación" }],
  },
  component: PlaneadorPlanillaPage,
})

const AsistenciaPage = lazyRouteComponent(
  () => import("@/features/academic-management/asistencia/pages/asistencia-page"),
  "AsistenciaPage",
)

export const asistenciaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.asistencia.path,
  validateSearch: asistenciaSearchSchema,
  staticData: { breadcrumb: [GESTION_ACADEMICA_CRUMB, { label: "Asistencia" }] },
  component: AsistenciaPage,
})

const ConvivenciaPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/convivencia/pages/convivencia-page"),
  "ConvivenciaPage",
)

export const convivenciaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.convivencia.path,
  validateSearch: convivenciaSearchSchema,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, { label: "Convivencia" }] },
  component: ConvivenciaPage,
})

const NuevoCasoPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/convivencia/pages/caso-form-page"),
  "NuevoCasoPage",
)

export const convivenciaNuevoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.convivenciaNuevo.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, CONVIVENCIA_CRUMB, { label: "Nuevo caso" }] },
  component: NuevoCasoPage,
})

const EditarCasoPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/convivencia/pages/caso-form-page"),
  "EditarCasoPage",
)

// El id viaja por props: la página no importa la ruta (evita el ciclo router ↔ página).
export const convivenciaEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.convivenciaEditar.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, CONVIVENCIA_CRUMB, { label: "Modificar caso" }] },
  component: function EditarCasoRoute() {
    const { casoId } = convivenciaEditarRoute.useParams()
    return <EditarCasoPage casoId={Number(casoId)} />
  },
})

const CasoDetallePage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/convivencia/pages/caso-detalle-page"),
  "CasoDetallePage",
)

export const convivenciaCasoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.convivenciaCaso.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, CONVIVENCIA_CRUMB, { label: "Detalle del caso" }] },
  component: function CasoDetalleRoute() {
    const { casoId } = convivenciaCasoRoute.useParams()
    return <CasoDetallePage casoId={Number(casoId)} />
  },
})

const ProcesoFormPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/convivencia/pages/proceso-form-page"),
  "ProcesoFormPage",
)
const ConvivenciaProcesoDetallePage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/convivencia/pages/proceso-detalle-page"),
  "ProcesoDetallePage",
)

const numeroOpcional = (v: unknown) => (v == null || v === "" || Number.isNaN(Number(v)) ? undefined : Number(v))

/** Abrir proceso: vacío, desde una anotación (`?matricula=&anotacion=`) o desde un caso (`?caso=`). */
export const convivenciaProcesoNuevoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.convivenciaProcesoNuevo.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, CONVIVENCIA_CRUMB, { label: "Abrir proceso" }] },
  validateSearch: (search: Record<string, unknown>) => ({
    matricula: numeroOpcional(search.matricula),
    anotacion: numeroOpcional(search.anotacion),
    caso: numeroOpcional(search.caso),
    nombre: typeof search.nombre === "string" && search.nombre ? search.nombre : undefined,
  }),
  component: function ProcesoNuevoRoute() {
    const origen = convivenciaProcesoNuevoRoute.useSearch()
    return <ProcesoFormPage origen={origen} />
  },
})

export const convivenciaProcesoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.convivenciaProceso.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, CONVIVENCIA_CRUMB, { label: "Detalle del proceso" }] },
  component: function ProcesoDetalleRoute() {
    const { procesoId } = convivenciaProcesoRoute.useParams()
    return <ConvivenciaProcesoDetallePage procesoId={Number(procesoId)} />
  },
})

const ConfiguracionGePage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/configuracion/pages/configuracion-page"),
  "ConfiguracionPage",
)

export const configuracionGeRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.configuracionGe.path,
  validateSearch: catalogoSearchSchema,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, { label: "Configuración" }] },
  component: ConfiguracionGePage,
})

// El catálogo vive ahora en la pestaña "Catálogo de anotaciones" de Configuración; la URL vieja solo redirige.
export const catalogoAnotacionesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.catalogoAnotaciones.path,
  beforeLoad: () => {
    guardarPestanaConfiguracion("catalogo")
    throw redirect({ to: paths.app.configuracionGe.getHref(), replace: true })
  },
})

const CitacionesCompromisosPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/citaciones/pages/citaciones-compromisos-page"),
  "CitacionesCompromisosPage",
)

export const citacionesCompromisosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.citacionesCompromisos.path,
  validateSearch: citacionesSearchSchema,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, { label: "Citaciones y compromisos" }] },
  component: CitacionesCompromisosPage,
})

const ReconocimientosPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/reconocimientos/pages/reconocimientos-page"),
  "ReconocimientosPage",
)

export const reconocimientosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.reconocimientos.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, { label: "Reconocimientos" }] },
  component: ReconocimientosPage,
})

const ActividadesPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/actividades-extracurriculares/pages/actividades-page"),
  "ActividadesPage",
)
const ActividadDetallePage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/actividades-extracurriculares/pages/actividad-detalle-page"),
  "ActividadDetallePage",
)
const ServicioSocialEstudiantePage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/actividades-extracurriculares/pages/servicio-social-estudiante-page"),
  "ServicioSocialEstudiantePage",
)

export const actividadesExtracurricularesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.actividadesExtracurriculares.path,
  // `nueva` / `modificar`: el modal de Nueva o Modificar actividad abierto sobre el listado.
  validateSearch: (
    search: Record<string, unknown>,
  ): { tab?: "servicio-social"; nueva?: true; modificar?: number } => ({
    ...(search.tab === "servicio-social" ? { tab: "servicio-social" as const } : {}),
    ...(search.nueva === true || search.nueva === "true" ? { nueva: true as const } : {}),
    ...(Number(search.modificar) > 0 ? { modificar: Number(search.modificar) } : {}),
  }),
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, { label: "Actividades extracurriculares" }] },
  component: ActividadesPage,
})

const ACTIVIDADES_CRUMBS = [
  GESTION_ESTUDIANTIL_CRUMB,
  { label: "Actividades extracurriculares", to: paths.app.actividadesExtracurriculares.getHref() },
]

export const actividadNuevaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.actividadNueva.path,
  staticData: { breadcrumb: [...ACTIVIDADES_CRUMBS, { label: "Nueva actividad" }] },
  // Nueva actividad es un modal sobre el listado: la ruta vieja lo abre ahí.
  beforeLoad: () => {
    throw redirect({ to: paths.app.actividadesExtracurriculares.getHref(), search: { nueva: true } } as never)
  },
})

export const actividadDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.actividadDetalle.path,
  // `modificar`: el modal de Modificar actividad abierto sobre el detalle.
  validateSearch: (search: Record<string, unknown>): { modificar?: number } =>
    Number(search.modificar) > 0 ? { modificar: Number(search.modificar) } : {},
  staticData: { breadcrumb: [...ACTIVIDADES_CRUMBS, { label: "Actividad" }] },
  component: function ActividadDetalleRoute() {
    const { actividadId } = actividadDetalleRoute.useParams()
    return <ActividadDetallePage actividadId={Number(actividadId)} />
  },
})

export const actividadEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.actividadEditar.path,
  staticData: { breadcrumb: [...ACTIVIDADES_CRUMBS, { label: "Modificar actividad" }] },
  // Modificar actividad es un modal sobre el detalle: la ruta vieja lo abre ahí.
  beforeLoad: ({ params }) => {
    throw redirect({
      to: paths.app.actividadDetalle.getHref(params.actividadId),
      search: { modificar: Number(params.actividadId) },
    } as never)
  },
})

export const servicioSocialEstudianteRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.servicioSocialEstudiante.path,
  staticData: { breadcrumb: [...ACTIVIDADES_CRUMBS, { label: "Servicio social" }] },
  component: function ServicioSocialEstudianteRoute() {
    const { matricula } = servicioSocialEstudianteRoute.useParams()
    return <ServicioSocialEstudiantePage matricula={Number(matricula)} />
  },
})

const ReintegracionPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/reintegracion/pages/reintegracion-page"),
  "ReintegracionPage",
)

export const reintegracionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.reintegracion.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, { label: "Reintegración" }] },
  component: ReintegracionPage,
})

const REINTEGRACION_CRUMBS = [
  GESTION_ESTUDIANTIL_CRUMB,
  { label: "Reintegración", to: paths.app.reintegracion.getHref() },
]

const ReintegracionAbrirCasoPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/reintegracion/pages/abrir-caso-page"),
  "AbrirCasoPage",
)

export const reintegracionAbrirRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.reintegracionAbrir.path,
  staticData: { breadcrumb: [...REINTEGRACION_CRUMBS, { label: "Abrir caso" }] },
  component: ReintegracionAbrirCasoPage,
})

const ReintegracionCasoPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/reintegracion/pages/caso-detalle-page"),
  "CasoDetallePage",
)

export const reintegracionCasoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.reintegracionCaso.path,
  staticData: { breadcrumb: [...REINTEGRACION_CRUMBS, { label: "Caso" }] },
  component: function ReintegracionCasoRoute() {
    const { casoId } = reintegracionCasoRoute.useParams()
    return <ReintegracionCasoPage casoId={Number(casoId)} />
  },
})

const ReintegracionConvivenciaPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/reintegracion/pages/abrir-convivencia-page"),
  "AbrirConvivenciaPage",
)

export const reintegracionConvivenciaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.reintegracionConvivencia.path,
  staticData: { breadcrumb: [...REINTEGRACION_CRUMBS, { label: "Abrir caso de convivencia" }] },
  component: function ReintegracionConvivenciaRoute() {
    const { casoId } = reintegracionConvivenciaRoute.useParams()
    return <ReintegracionConvivenciaPage casoId={Number(casoId)} />
  },
})

const PrevencionPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/prevencion-page"),
  "PrevencionPage",
)

export const prevencionRetencionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionRetencion.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, { label: "Prevención y retención" }] },
  component: PrevencionPage,
})

const MisReportesConsumoPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/mis-reportes-consumo-page"),
  "MisReportesConsumoPage",
)

/** Menú CONSUMO_MIS_REPORTES (G.8.CON.7b): el Gestor administrativo no tiene Prevención y retención. */
export const misReportesConsumoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.misReportesConsumo.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, { label: "Prevención y retención" }, { label: "Mis reportes de consumo" }] },
  component: MisReportesConsumoPage,
})

const PrevencionHistorialPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/historial-page"),
  "HistorialPage",
)

export const prevencionHistorialRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionHistorial.path,
  staticData: {
    breadcrumb: [
      GESTION_ESTUDIANTIL_CRUMB,
      { label: "Prevención y retención", to: paths.app.prevencionRetencion.getHref() },
      { label: "Historial" },
    ],
  },
  // `grupo` (Grado/Grupo) lo manda el tablero: el historial no lo devuelve.
  validateSearch: (search: Record<string, unknown>): { grupo?: string } => ({
    grupo: typeof search.grupo === "string" ? search.grupo : undefined,
  }),
  component: function PrevencionHistorialRoute() {
    const { matricula } = prevencionHistorialRoute.useParams()
    const { grupo } = prevencionHistorialRoute.useSearch()
    return <PrevencionHistorialPage matricula={Number(matricula)} gradoGrupo={grupo} />
  },
})

const PrevencionValorarPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/valorar-page"),
  "ValorarPage",
)
const PrevencionPlanNuevoPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/plan-form-page"),
  "PlanNuevoPage",
)
const PrevencionPlanEditarPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/plan-form-page"),
  "PlanEditarPage",
)

const numeroDeSearch = (v: unknown): number | undefined => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN
  return Number.isFinite(n) && n > 0 ? n : undefined
}
const PREVENCION_CRUMBS = [
  GESTION_ESTUDIANTIL_CRUMB,
  { label: "Prevención y retención", to: paths.app.prevencionRetencion.getHref() },
]

export const prevencionValorarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionValorar.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Valorar riesgo" }] },
  validateSearch: (search: Record<string, unknown>): { matricula?: number } => ({
    matricula: numeroDeSearch(search.matricula),
  }),
  component: function PrevencionValorarRoute() {
    const { matricula } = prevencionValorarRoute.useSearch()
    return <PrevencionValorarPage matricula={matricula} />
  },
})

export const prevencionPlanNuevoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionPlanNuevo.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Nuevo plan" }] },
  validateSearch: (search: Record<string, unknown>): { matricula?: number; valoracion?: number } => ({
    matricula: numeroDeSearch(search.matricula),
    valoracion: numeroDeSearch(search.valoracion),
  }),
  component: function PrevencionPlanNuevoRoute() {
    const { matricula, valoracion } = prevencionPlanNuevoRoute.useSearch()
    return <PrevencionPlanNuevoPage matricula={matricula} valoracion={valoracion} />
  },
})

const PrevencionPlanDetallePage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/plan-detalle-page"),
  "PlanDetallePage",
)
const PrevencionValoracionDetallePage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/valoracion-detalle-page"),
  "ValoracionDetallePage",
)

export const prevencionPlanDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionPlanDetalle.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Plan de acompañamiento" }] },
  component: function PrevencionPlanDetalleRoute() {
    const { planId } = prevencionPlanDetalleRoute.useParams()
    return <PrevencionPlanDetallePage planId={Number(planId)} />
  },
})

const PrevencionAbrirCasoPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/abrir-caso-page"),
  "AbrirCasoPage",
)

export const prevencionPlanCasoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionPlanCaso.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Abrir caso de convivencia" }] },
  component: function PrevencionPlanCasoRoute() {
    const { planId } = prevencionPlanCasoRoute.useParams()
    return <PrevencionAbrirCasoPage planId={Number(planId)} />
  },
})

export const prevencionValoracionDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionValoracionDetalle.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Valoración" }] },
  component: function PrevencionValoracionDetalleRoute() {
    const { valoracionId } = prevencionValoracionDetalleRoute.useParams()
    return <PrevencionValoracionDetallePage valoracionId={Number(valoracionId)} />
  },
})

const PrevencionReporteSaludMentalPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/reporte-salud-mental-page"),
  "ReporteSaludMentalPage",
)
const PrevencionSenalSaludMentalPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/senal-salud-mental-page"),
  "SenalSaludMentalPage",
)

export const prevencionSaludMentalNuevoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionSaludMentalNuevo.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Nuevo reporte de salud mental" }] },
  // Desde el Observador llega el estudiante elegido: `matricula` y su nombre para leer «Nombre · grado».
  validateSearch: (search: Record<string, unknown>): { matricula?: number; estudiante?: string } => ({
    matricula: Number.isFinite(Number(search.matricula)) && search.matricula != null ? Number(search.matricula) : undefined,
    estudiante: typeof search.estudiante === "string" ? search.estudiante : undefined,
  }),
  component: PrevencionReporteSaludMentalPage,
})

const PrevencionAcompFormPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/acompanamiento-form-page"),
  "AcompanamientoFormPage",
)
const PrevencionAcompDetallePage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/acompanamiento-detalle-page"),
  "AcompanamientoDetallePage",
)

export const prevencionAcompNuevoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionAcompNuevo.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Nuevo acompañamiento" }] },
  component: function PrevencionAcompNuevoRoute() {
    const { tipo } = prevencionAcompNuevoRoute.useParams()
    return <PrevencionAcompFormPage tipo={tipo === "consumo" ? "CONSUMO" : "EMBARAZO"} />
  },
})

export const prevencionAcompDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionAcompDetalle.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Acompañamiento" }] },
  component: function PrevencionAcompDetalleRoute() {
    const { acompId } = prevencionAcompDetalleRoute.useParams()
    return <PrevencionAcompDetallePage acompId={Number(acompId)} />
  },
})

const PrevencionGestionAlertaPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/gestion-alerta-detalle-page"),
  "GestionAlertaDetallePage",
)

export const prevencionGestionAlertaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionGestionAlerta.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Gestión de la alerta" }] },
  component: function PrevencionGestionAlertaRoute() {
    const { gestionId } = prevencionGestionAlertaRoute.useParams()
    return <PrevencionGestionAlertaPage gestionId={Number(gestionId)} />
  },
})

export const prevencionAcompEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionAcompEditar.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Modificar acompañamiento" }] },
  component: function PrevencionAcompEditarRoute() {
    const { acompId } = prevencionAcompEditarRoute.useParams()
    return <PrevencionAcompFormPage acompId={Number(acompId)} />
  },
})

export const prevencionSenalSaludMentalRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionSenalSaludMental.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Señal de salud mental" }] },
  component: function PrevencionSenalSaludMentalRoute() {
    const { senalId } = prevencionSenalSaludMentalRoute.useParams()
    return <PrevencionSenalSaludMentalPage senalId={Number(senalId)} />
  },
})

export const prevencionPlanEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionPlanEditar.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Modificar plan" }] },
  component: function PrevencionPlanEditarRoute() {
    const { planId } = prevencionPlanEditarRoute.useParams()
    return <PrevencionPlanEditarPage planId={Number(planId)} />
  },
})

const PrevencionEstrategiaFormPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/estrategia-form-page"),
  "EstrategiaNuevaPage",
)
const PrevencionEstrategiaEditarPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/estrategia-form-page"),
  "EstrategiaEditarPage",
)
const PrevencionEstrategiaDetallePage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/estrategia-detalle-page"),
  "EstrategiaDetallePage",
)

export const prevencionEstrategiaNuevaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionEstrategiaNueva.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Nueva estrategia" }] },
  component: PrevencionEstrategiaFormPage,
})

export const prevencionEstrategiaEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionEstrategiaEditar.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Modificar estrategia" }] },
  component: function PrevencionEstrategiaEditarRoute() {
    const { estrategiaId } = prevencionEstrategiaEditarRoute.useParams()
    return <PrevencionEstrategiaEditarPage estrategiaId={Number(estrategiaId)} />
  },
})

export const prevencionEstrategiaDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionEstrategiaDetalle.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Estrategia" }] },
  component: function PrevencionEstrategiaDetalleRoute() {
    const { estrategiaId } = prevencionEstrategiaDetalleRoute.useParams()
    return <PrevencionEstrategiaDetallePage estrategiaId={Number(estrategiaId)} />
  },
})

const PrevencionCaracterizacionPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/caracterizacion-page"),
  "CaracterizacionDetallePage",
)
const PrevencionCaracterizacionEditarPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/caracterizacion-page"),
  "CaracterizacionEditarPage",
)

export const prevencionCaracterizacionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionCaracterizacion.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Caracterización familiar" }] },
  component: function PrevencionCaracterizacionRoute() {
    const { matricula } = prevencionCaracterizacionRoute.useParams()
    return <PrevencionCaracterizacionPage matricula={Number(matricula)} />
  },
})

export const prevencionCaracterizacionEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionCaracterizacionEditar.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Modificar caracterización" }] },
  component: function PrevencionCaracterizacionEditarRoute() {
    const { matricula } = prevencionCaracterizacionEditarRoute.useParams()
    return <PrevencionCaracterizacionEditarPage matricula={Number(matricula)} />
  },
})

const PrevencionHistorialAcademicoPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/prevencion/pages/historial-academico-page"),
  "HistorialAcademicoPage",
)

export const prevencionHistorialAcademicoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.prevencionHistorialAcademico.path,
  staticData: { breadcrumb: [...PREVENCION_CRUMBS, { label: "Historial académico" }] },
  component: function PrevencionHistorialAcademicoRoute() {
    const { matricula } = prevencionHistorialAcademicoRoute.useParams()
    return <PrevencionHistorialAcademicoPage matricula={Number(matricula)} />
  },
})

/** Enlace del aviso `RECONOCIMIENTO_NUEVO`: la misma página; la fase 2 abre el detalle con el id. */
export const reconocimientoDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.reconocimientoDetalle.path,
  staticData: {
    breadcrumb: [
      GESTION_ESTUDIANTIL_CRUMB,
      { label: "Reconocimientos", to: paths.app.reconocimientos.getHref() },
      { label: "Detalle del reconocimiento" },
    ],
  },
  component: ReconocimientosPage,
})

const ObservacionesSugerenciasPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/observaciones/pages/observaciones-sugerencias-page"),
  "ObservacionesSugerenciasPage",
)

export const observacionesSugerenciasRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.observacionesSugerencias.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, { label: "Observaciones y sugerencias" }] },
  component: ObservacionesSugerenciasPage,
})

const CITACIONES_CRUMB = { label: "Citaciones y compromisos", to: paths.app.citacionesCompromisos.getHref() }


const CompromisoDetallePage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/citaciones/pages/compromiso-detalle-page"),
  "CompromisoDetallePage",
)

export const citacionNuevaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.citacionNueva.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, CITACIONES_CRUMB, { label: "Nueva citación" }] },
  validateSearch: origenSearchSchema,
  component: function CitacionNuevaRoute() {
    const search = citacionNuevaRoute.useSearch()
    // El listado con el modal de Nueva citación ya abierto (así llegan Convivencia y Observador con su origen).
    return (
      <CitacionesCompromisosPage
        nuevaCitacion={{ origen: origenDeSearch(search), matricula: search.matricula, estudiante: search.estudiante }}
      />
    )
  },
})

/** Nuevo compromiso: vacío o desde una citación Asistió (`?citacion=`). */
export const compromisoNuevoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.compromisoNuevo.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, CITACIONES_CRUMB, { label: "Nuevo compromiso" }] },
  validateSearch: (search: Record<string, unknown>) => ({
    citacion: numeroOpcional(search.citacion),
    ...origenSearchSchema.parse(search),
  }),
  component: function CompromisoNuevoRoute() {
    const search = compromisoNuevoRoute.useSearch()
    // El listado (pestaña Compromisos) con el modal de Nuevo compromiso ya abierto.
    return (
      <CitacionesCompromisosPage
        nuevoCompromiso={{
          citacion: search.citacion,
          origen: origenDeSearch(search),
          matricula: search.matricula,
          estudiante: search.estudiante,
        }}
      />
    )
  },
})

export const compromisoDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.compromisoDetalle.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, CITACIONES_CRUMB, { label: "Detalle del compromiso" }] },
  component: function CompromisoDetalleRoute() {
    const { compromisoId } = compromisoDetalleRoute.useParams()
    return <CompromisoDetallePage compromisoId={Number(compromisoId)} />
  },
})

const ComiteIntegrantesPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/convivencia/pages/comite-integrantes-page"),
  "ComiteIntegrantesPage",
)

export const convivenciaComiteIntegrantesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.convivenciaComiteIntegrantes.path,
  validateSearch: comitePeriodoSearchSchema,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, CONVIVENCIA_CRUMB, { label: "Integrantes" }] },
  component: function ComiteIntegrantesRoute() {
    const { periodo } = convivenciaComiteIntegrantesRoute.useSearch()
    return <ComiteIntegrantesPage periodo={periodo} />
  },
})

const SesionFormPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/convivencia/pages/sesion-form-page"),
  "SesionFormPage",
)

export const convivenciaSesionNuevaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.convivenciaSesionNueva.path,
  validateSearch: sesionNuevaSearchSchema,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, CONVIVENCIA_CRUMB, { label: "Nueva sesión" }] },
  component: function SesionNuevaRoute() {
    const { periodo, convocatoria } = convivenciaSesionNuevaRoute.useSearch()
    return <SesionFormPage periodo={periodo} convocatoriaId={convocatoria} />
  },
})

const SesionDetallePage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/convivencia/pages/sesion-detalle-page"),
  "SesionDetallePage",
)

export const convivenciaSesionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.convivenciaSesion.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, CONVIVENCIA_CRUMB, { label: "Sesión del comité" }] },
  component: function SesionRoute() {
    const { sesionId } = convivenciaSesionRoute.useParams()
    return <SesionDetallePage sesionId={Number(sesionId)} />
  },
})

export const convivenciaSesionEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.convivenciaSesionEditar.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, CONVIVENCIA_CRUMB, { label: "Modificar sesión" }] },
  component: function SesionEditarRoute() {
    const { sesionId } = convivenciaSesionEditarRoute.useParams()
    return <SesionFormPage sesionId={Number(sesionId)} />
  },
})

const ObservadorPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/observador/pages/observador-page"),
  "ObservadorPage",
)

const INCLUSION_CRUMB = { label: "Inclusión y orientación", to: paths.app.inclusionOrientacion.getHref() }
const PiarListaPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/inclusion/piar/pages/piar-lista-page"),
  "PiarListaPage",
)
const PiarNuevoPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/inclusion/piar/pages/piar-nuevo-page"),
  "PiarNuevoPage",
)
const PiarFichaPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/inclusion/piar/pages/piar-ficha-page"),
  "PiarFichaPage",
)
const PiarEscalamientoPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/inclusion/piar/pages/piar-escalamiento-page"),
  "PiarEscalamientoPage",
)
const PiarHistorialPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/inclusion/piar/pages/piar-historial-page"),
  "PiarHistorialPage",
)
const HistoriaDetallePage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/inclusion/historia/pages/historia-detalle-page"),
  "HistoriaDetallePage",
)
export const historiaDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.historiaDetalle.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, INCLUSION_CRUMB, { label: "Historia escolar" }] },
  component: HistoriaDetallePage,
})
export const inclusionOrientacionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.inclusionOrientacion.path,
  validateSearch: (s: Record<string, unknown>): { tab?: "orientacion" | "informe" | "historia" } =>
    s.tab === "orientacion" || s.tab === "informe" || s.tab === "historia" ? { tab: s.tab } : {},
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, { label: "Inclusión y orientación" }] },
  component: PiarListaPage,
})
const AtencionFormPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/inclusion/orientacion/pages/atencion-form-page"),
  "AtencionFormPage",
)
const validarBusquedaAtencion = (s: Record<string, unknown>) => ({
  ...(s.matricula ? { matricula: Number(s.matricula) } : {}),
  ...(s.remision ? { remision: Number(s.remision) } : {}),
  ...(s.motivo ? { motivo: Number(s.motivo) } : {}),
  ...(s.estudiante ? { estudiante: String(s.estudiante) } : {}),
  ...(s.ver ? { ver: true } : {}),
})
export const atencionNuevaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.atencionNueva.path,
  validateSearch: validarBusquedaAtencion,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, INCLUSION_CRUMB, { label: "Nueva atención" }] },
  component: AtencionFormPage,
})
export const atencionFichaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.atencionFicha.path,
  validateSearch: validarBusquedaAtencion,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, INCLUSION_CRUMB, { label: "Atención" }] },
  component: AtencionFormPage,
})
export const piarNuevoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.piarNuevo.path,
  validateSearch: (s: Record<string, unknown>): { matricula?: number } => (s.matricula ? { matricula: Number(s.matricula) } : {}),
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, INCLUSION_CRUMB, { label: "Nuevo PIAR" }] },
  component: PiarNuevoPage,
})
export const piarFichaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.piarFicha.path,
  validateSearch: (s: Record<string, unknown>): { accion?: "acta" | "cerrar" } =>
    s.accion === "acta" || s.accion === "cerrar" ? { accion: s.accion } : {},
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, INCLUSION_CRUMB, { label: "PIAR" }] },
  component: PiarFichaPage,
})
export const piarEscalamientoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.piarEscalamiento.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, INCLUSION_CRUMB, { label: "Ajuste escalado" }] },
  component: PiarEscalamientoPage,
})
export const piarHistorialRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.piarHistorial.path,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, INCLUSION_CRUMB, { label: "Historial" }] },
  component: PiarHistorialPage,
})

export const observadorRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.observador.path,
  validateSearch: observadorSearchSchema,
  staticData: { breadcrumb: [GESTION_ESTUDIANTIL_CRUMB, { label: "Observador" }] },
  component: ObservadorPage,
})

const NuevaAnotacionPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/observador/pages/anotacion-form-page"),
  "NuevaAnotacionPage",
)

export const observadorNuevaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.observadorNueva.path,
  staticData: {
    breadcrumb: [
      GESTION_ESTUDIANTIL_CRUMB,
      { label: "Observador", to: paths.app.observador.getHref() },
      { label: "Nueva anotación" },
    ],
  },
  component: NuevaAnotacionPage,
})

const EditarAnotacionPage = lazyRouteComponent(
  () => import("@/features/gestion-estudiantil/observador/pages/anotacion-form-page"),
  "EditarAnotacionPage",
)

export const observadorEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.observadorEditar.path,
  staticData: {
    breadcrumb: [
      GESTION_ESTUDIANTIL_CRUMB,
      { label: "Observador", to: paths.app.observador.getHref() },
      { label: "Modificar anotación" },
    ],
  },
  component: EditarAnotacionPage,
})

const AsistenciaManualPage = lazyRouteComponent(
  () => import("@/features/academic-management/asistencia/pages/asistencia-manual-page"),
  "AsistenciaManualPage",
)

export const asistenciaManualRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.asistenciaManual.path,
  validateSearch: asistenciaManualSearchSchema,
  staticData: {
    breadcrumb: [
      GESTION_ACADEMICA_CRUMB,
      { label: "Asistencia", to: paths.app.asistencia.getHref() },
      { label: "Asistencia manual" },
    ],
  },
  component: AsistenciaManualPage,
})

const AsistenciaDiariaPage = lazyRouteComponent(
  () => import("@/features/academic-management/asistencia/pages/asistencia-diaria-page"),
  "AsistenciaDiariaPage",
)

export const asistenciaDiariaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.asistenciaDiaria.path,
  validateSearch: asistenciaDiariaSearchSchema,
  staticData: {
    breadcrumb: [
      GESTION_ACADEMICA_CRUMB,
      { label: "Asistencia", to: paths.app.asistencia.getHref() },
      { label: "Asistencia diaria", to: paths.app.asistenciaDiaria.getHref() },
    ],
  },
  component: AsistenciaDiariaPage,
})

const RevisionAsistenciaPage = lazyRouteComponent(
  () => import("@/features/academic-management/asistencia/pages/revision-asistencia-page"),
  "RevisionAsistenciaPage",
)

// A.2.APR.3: la sesión con una corrección por aprobar, en solo lectura.
export const asistenciaRevisionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.asistenciaRevision.path,
  validateSearch: asistenciaRevisionSearchSchema,
  staticData: {
    breadcrumb: [
      GESTION_ACADEMICA_CRUMB,
      { label: "Asistencia", to: paths.app.asistencia.getHref() },
      { label: "Aprobación de cambios", to: paths.app.asistenciaRevision.getHref() },
    ],
  },
  component: RevisionAsistenciaPage,
})

const EspaciosPage = lazyRouteComponent(
  () => import("@/features/comunicaciones/espacios/pages/espacios-page"),
  "EspaciosPage",
)

const EspacioDetallePage = lazyRouteComponent(
  () => import("@/features/comunicaciones/espacios/pages/espacio-detalle-page"),
  "EspacioDetallePage",
)

export const espaciosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.comunicacionesEspacios.path,
  staticData: {
    breadcrumb: [
      { label: "Gestión comunicaciones", to: paths.app.comunicacionesChat.getHref() },
      { label: "Espacios académicos" },
    ],
  },
  component: EspaciosPage,
})

export const espacioDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.comunicacionesEspacio.path,
  staticData: {
    breadcrumb: [
      { label: "Gestión comunicaciones", to: paths.app.comunicacionesChat.getHref() },
      { label: "Espacios académicos", to: paths.app.comunicacionesEspacios.getHref() },
      { label: "Espacio" },
    ],
  },
  component: EspacioDetallePage,
})

const CuestionarioInicioPage = lazyRouteComponent(
  () => import("@/features/comunicaciones/cuestionario/pages/cuestionario-inicio-page"),
  "CuestionarioInicioPage",
)

const CuestionarioIntentoPage = lazyRouteComponent(
  () => import("@/features/comunicaciones/cuestionario/pages/cuestionario-intento-page"),
  "CuestionarioIntentoPage",
)

export const cuestionarioInicioRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.comunicacionesCuestionario.path,
  staticData: {
    breadcrumb: [
      { label: "Gestión comunicaciones", to: paths.app.comunicacionesChat.getHref() },
      { label: "Espacios académicos", to: paths.app.comunicacionesEspacios.getHref() },
      { label: "Cuestionario en línea" },
    ],
  },
  component: CuestionarioInicioPage,
})

export const cuestionarioIntentoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.comunicacionesCuestionarioIntento.path,
  staticData: {
    breadcrumb: (params: Record<string, string>) => [
      { label: "Gestión comunicaciones", to: paths.app.comunicacionesChat.getHref() },
      { label: "Espacios académicos", to: paths.app.comunicacionesEspacios.getHref() },
      { label: "Cuestionario en línea", to: paths.app.comunicacionesCuestionario.getHref(params.actividadId) },
      { label: "Intento" },
    ],
  },
  component: CuestionarioIntentoPage,
})

const ChatPage = lazyRouteComponent(
  () => import("@/features/comunicaciones/chat/pages/chat-page"),
  "ChatPage",
)

export const chatRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.comunicacionesChat.path,
  validateSearch: chatSearchSchema,
  staticData: {
    breadcrumb: [
      { label: "Gestión comunicaciones", to: paths.app.comunicacionesChat.getHref() },
      { label: "Mensajería interna", to: paths.app.comunicacionesChat.getHref() },
    ],
  },
  component: ChatPage,
})

export const comunicadosTerritorialRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.comunicacionesComunicadosTerritorial.path,
  validateSearch: comunicadosTerritorialSearchSchema,
  staticData: {
    breadcrumb: [
      {
        label: "Comunicados institucionales",
        to: paths.app.comunicacionesComunicadosTerritorial.getHref(),
      },
    ],
  },
  component: lazyRouteComponent(
    () => import("@/features/comunicaciones/territorial/pages/comunicados-territorial-page"),
    "ComunicadosTerritorialPage",
  ),
})

export const comunicadoNuevoRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.comunicacionesComunicadoNuevo.path,
  staticData: {
    breadcrumb: [
      { label: "Comunicados institucionales", to: paths.app.comunicacionesComunicados.getHref() },
      { label: "Nuevo comunicado", to: paths.app.comunicacionesComunicadoNuevo.getHref() },
    ],
  },
  component: lazyRouteComponent(
    () => import("@/features/comunicaciones/comunicados/pages/nuevo-comunicado-page"),
    "NuevoComunicadoPage",
  ),
})

// "Comunicados institucionales" (M.1.LIS.1 / M.1.REC.1): Publicados, Recibidos y Anteriores.
export const comunicadosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.comunicacionesComunicados.path,
  validateSearch: comunicadosSearchSchema,
  staticData: {
    breadcrumb: [{ label: "Comunicados institucionales", to: paths.app.comunicacionesComunicados.getHref() }],
  },
  component: lazyRouteComponent(
    () => import("@/features/comunicaciones/comunicados/pages/comunicados-page"),
    "ComunicadosPage",
  ),
})

// Detalle y seguimiento (M.1.DET.1).
export const comunicadoDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.comunicacionesComunicadoDetalle.path,
  staticData: {
    breadcrumb: (params: Record<string, string>) => [
      { label: "Comunicados institucionales", to: paths.app.comunicacionesComunicados.getHref() },
      { label: "Detalle", to: paths.app.comunicacionesComunicadoDetalle.getHref(params.id) },
    ],
  },
  component: lazyRouteComponent(
    () => import("@/features/comunicaciones/comunicados/pages/comunicado-detalle-page"),
    "ComunicadoDetallePage",
  ),
})

// Modificar comunicado (M.1.EDI.1): solo el autor; título, mensaje y adjuntos.
export const comunicadoEditarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.comunicacionesComunicadoEditar.path,
  staticData: {
    breadcrumb: (params: Record<string, string>) => [
      { label: "Comunicados institucionales", to: paths.app.comunicacionesComunicados.getHref() },
      { label: "Modificar comunicado", to: paths.app.comunicacionesComunicadoEditar.getHref(params.id) },
    ],
  },
  component: lazyRouteComponent(
    () => import("@/features/comunicaciones/comunicados/pages/editar-comunicado-page"),
    "EditarComunicadoPage",
  ),
})

const ProcesosPage = lazyRouteComponent(() => import("@/features/comunicaciones/procesos/pages/procesos-page"), "ProcesosPage")

export const procesosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.comunicacionesProcesos.path,
  staticData: {
    breadcrumb: [
      { label: "Gestión comunicaciones", to: paths.app.comunicacionesChat.getHref() },
      { label: "Procesos de postulación y elección", to: paths.app.comunicacionesProcesos.getHref() },
    ],
  },
  component: ProcesosPage,
})

const ProcesoDetallePage = lazyRouteComponent(() => import("@/features/comunicaciones/procesos/pages/proceso-detalle-page"), "ProcesoDetallePage")

export const procesoDetalleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.comunicacionesProcesoDetalle.path,
  staticData: {
    breadcrumb: [
      { label: "Gestión comunicaciones", to: paths.app.comunicacionesChat.getHref() },
      { label: "Procesos de postulación y elección", to: paths.app.comunicacionesProcesos.getHref() },
      { label: "Detalle" },
    ],
  },
  component: ProcesoDetallePage,
})

export const puestoJornadaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.comunicacionesPuestoJornada.path,
  staticData: {
    breadcrumb: (params: Record<string, string>) => [
      { label: "Gestión comunicaciones", to: paths.app.comunicacionesChat.getHref() },
      { label: "Procesos de postulación y elección", to: paths.app.comunicacionesProcesos.getHref() },
      { label: "Puesto de votación", to: paths.app.comunicacionesPuestoJornada.getHref(params.id) },
    ],
  },
  component: lazyRouteComponent(() => import("@/features/comunicaciones/procesos/pages/puesto-jornada-page"), "PuestoJornadaPage"),
})

// M.4.PUE.8: equipo de votación del puesto. Fuera de /app y del sitio público: sin sesión, sin menú y sin
// la navegación del sitio (es un equipo en la mesa de votación).
const puestoEquipoRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: paths.puestoEquipo.path,
  head: () => ({
    meta: [
      { title: `Puesto de votación · ${APP_NAME}` },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: lazyRouteComponent(() => import("@/features/comunicaciones/procesos/pages/puesto-equipo-page"), "PuestoEquipoPage"),
})

const PendientesPage = lazyRouteComponent(() => import("@/features/offline/pages/pendientes-page"), "PendientesPage")

// Cambios guardados sin conexión (Fase 2 offline). Fuera del menú del backend:
// `isAlwaysAllowedPath` la deja pasar y se llega desde el header y el banner.
export const pendientesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.pendientes.path,
  validateSearch: pendientesSearchSchema,
  staticData: { breadcrumb: [{ label: "Cambios pendientes", to: paths.app.pendientes.getHref() }] },
  component: PendientesPage,
})

const SincronizarPage = lazyRouteComponent(() => import("@/features/offline/pages/sincronizar-page"), "SincronizarPage")

// "Sincronizar ahora" (offline de meses). Fuera del menú, como pendientes.
export const sincronizarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.sincronizar.path,
  staticData: { breadcrumb: [{ label: "Sincronizar ahora", to: paths.app.sincronizar.getHref() }] },
  component: SincronizarPage,
})

const MisDispositivosPage = lazyRouteComponent(
  () => import("@/features/devices/pages/mis-dispositivos-page"),
  "MisDispositivosPage",
)

// "Mis dispositivos" (credencial del equipo). Fuera del menú, como pendientes:
// se llega desde el menú de la cuenta. Solo en línea.
const AYUDA_CRUMB = { label: "Ayuda", to: paths.app.ayuda.getHref() }

export const evidenciaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.evidencia.path,
  staticData: { breadcrumb: [{ label: "Evidencia" }] },
  component: lazyRouteComponent(() => import("@/features/evidencia/pages/evidencia-page"), "EvidenciaPage"),
})

export const ayudaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.ayuda.path,
  validateSearch: ayudaSearchSchema,
  staticData: { breadcrumb: [AYUDA_CRUMB] },
  component: lazyRouteComponent(() => import("@/features/ayuda/pages/ayuda-pages"), "AyudaInicioPage"),
})

export const ayudaModuloRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.ayudaModulo.path,
  staticData: {
    breadcrumb: (params: Record<string, string>) => {
      const { modulo } = buscarArticulo(params.modulo)
      return [AYUDA_CRUMB, { label: modulo?.nombre ?? "Módulo", to: paths.app.ayudaModulo.getHref(params.modulo) }]
    },
  },
  component: lazyRouteComponent(() => import("@/features/ayuda/pages/ayuda-pages"), "AyudaModuloPage"),
})

export const ayudaArticuloRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.ayudaArticulo.path,
  staticData: {
    breadcrumb: (params: Record<string, string>) => {
      const { modulo, articulo } = buscarArticulo(params.modulo, params.articulo)
      return [
        AYUDA_CRUMB,
        { label: modulo?.nombre ?? "Módulo", to: paths.app.ayudaModulo.getHref(params.modulo) },
        { label: articulo?.titulo ?? "Artículo", to: paths.app.ayudaArticulo.getHref(params.modulo, params.articulo) },
      ]
    },
  },
  component: lazyRouteComponent(() => import("@/features/ayuda/pages/ayuda-pages"), "AyudaArticuloPage"),
})

export const miCuentaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.miCuenta.path,
  validateSearch: miCuentaSearchSchema,
  staticData: { breadcrumb: [{ label: "Mi cuenta", to: paths.app.miCuenta.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/cuenta/pages/mi-cuenta-page"), "MiCuentaPage"),
})

// Portal del acudiente › Matrícula › Prematrícula (W.5). Llega por el menú del perfil Acudiente (PORTAL_PREMATRICULA).
export const portalEncuestasRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalEncuestas.path,
  staticData: { breadcrumb: [{ label: "Encuestas", to: paths.app.portalEncuestas.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/encuestas/pages/encuestas-portal-page"), "EncuestasPortalPage"),
})

export const portalEncuestaResponderRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalEncuestaResponder.path,
  validateSearch: portalEncuestaSearchSchema,
  staticData: {
    breadcrumb: [
      { label: "Encuestas", to: paths.app.portalEncuestas.getHref() },
      { label: "Responder", to: paths.app.portalEncuestas.getHref() },
    ],
  },
  component: lazyRouteComponent(() => import("@/features/portal/encuestas/pages/responder-encuesta-page"), "ResponderEncuestaPage"),
})

export const portalPrematriculaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalPrematricula.path,
  staticData: { breadcrumb: [{ label: "Prematrícula", to: paths.app.portalPrematricula.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/prematricula/pages/prematricula-page"), "PrematriculaPage"),
})

// Portal › Matrícula › Postulación a especialidades (W.6) y Constancia de estudio (W.7): PORTAL_POSTULACION y PORTAL_CONSTANCIA.
export const portalPostulacionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalPostulacion.path,
  validateSearch: (search: Record<string, unknown>): { matricula?: number } => {
    const matricula = Number(search.matricula)
    return Number.isInteger(matricula) && matricula > 0 ? { matricula } : {}
  },
  staticData: { breadcrumb: [{ label: "Postulación a especialidades", to: paths.app.portalPostulacion.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/postulacion/pages/postulacion-page"), "PostulacionPage"),
})

export const portalConstanciaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalConstancia.path,
  staticData: { breadcrumb: [{ label: "Constancia de estudio", to: paths.app.portalConstancia.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/constancia/pages/constancia-page"), "ConstanciaPage"),
})

// Encuesta anónima del portal (D.7.ENC.4). Etapa 2: la abre solo el ítem oculto PORTAL_ENCUESTAS, que el back da al habilitarla.
export const portalEncuestaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalEncuesta.path,
  staticData: {
    breadcrumb: (params: Record<string, string>) => [
      { label: "Inicio", to: paths.app.inicio.getHref() },
      { label: "Encuesta", to: paths.app.portalEncuesta.getHref(params.id) },
    ],
  },
  component: lazyRouteComponent(() => import("@/features/portal/encuestas/pages/encuesta-page"), "EncuestaPage"),
})

// Portal › Académico (W.1 a W.4): el ítem de menú de cada pantalla lo da el back (PORTAL_AGENDA, PORTAL_ASISTENCIA, PORTAL_HORARIO, PORTAL_INFORMES).
export const portalAgendaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalAgenda.path,
  validateSearch: portalAgendaSearchSchema,
  staticData: { breadcrumb: [{ label: "Agenda", to: paths.app.portalAgenda.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/academico/agenda/pages/agenda-page"), "AgendaPage"),
})

export const portalAsistenciaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalAsistencia.path,
  validateSearch: portalAsistenciaSearchSchema,
  staticData: { breadcrumb: [{ label: "Asistencia", to: paths.app.portalAsistencia.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/academico/asistencia/pages/asistencia-portal-page"), "AsistenciaPortalPage"),
})

export const portalHorarioRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalHorario.path,
  staticData: { breadcrumb: [{ label: "Horario", to: paths.app.portalHorario.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/academico/horario/pages/horario-page"), "HorarioPage"),
})

export const portalInformesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalInformes.path,
  staticData: { breadcrumb: [{ label: "Informes de período", to: paths.app.portalInformes.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/academico/informes/pages/informes-page"), "InformesPage"),
})

export const portalInformesPerfilRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalInformesPerfil.path,
  validateSearch: portalPerfilSearchSchema,
  staticData: {
    breadcrumb: [
      { label: "Informes de período", to: paths.app.portalInformes.getHref() },
      { label: "Perfil por tipo de actividad", to: paths.app.portalInformesPerfil.getHref() },
    ],
  },
  component: lazyRouteComponent(() => import("@/features/portal/academico/informes/pages/perfil-page"), "PerfilPage"),
})

// Portal › Seguimiento (W.8 a W.14): el ítem de cada pantalla lo da el back (PORTAL_ANOTACIONES … PORTAL_ACTIVIDADES).
export const portalAnotacionesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalAnotaciones.path,
  staticData: { breadcrumb: [{ label: "Anotaciones y reconocimientos", to: paths.app.portalAnotaciones.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/seguimiento/anotaciones/pages/anotaciones-page"), "AnotacionesPage"),
})

export const portalObservacionesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalObservaciones.path,
  staticData: { breadcrumb: [{ label: "Observaciones y sugerencias", to: paths.app.portalObservaciones.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/seguimiento/observaciones/pages/observaciones-page"), "ObservacionesPage"),
})

export const portalCitacionesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalCitaciones.path,
  staticData: { breadcrumb: [{ label: "Citaciones", to: paths.app.portalCitaciones.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/seguimiento/citaciones/pages/citaciones-page"), "CitacionesPage"),
})

export const portalCompromisosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalCompromisos.path,
  staticData: { breadcrumb: [{ label: "Compromisos", to: paths.app.portalCompromisos.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/seguimiento/compromisos/pages/compromisos-page"), "CompromisosPage"),
})

export const portalProcesosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalProcesos.path,
  staticData: { breadcrumb: [{ label: "Procesos disciplinarios", to: paths.app.portalProcesos.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/seguimiento/procesos/pages/procesos-page"), "ProcesosPage"),
})

export const portalPlanRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalPlan.path,
  staticData: { breadcrumb: [{ label: "Plan de acompañamiento", to: paths.app.portalPlan.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/seguimiento/plan/pages/plan-page"), "PlanPage"),
})

export const portalActividadesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalActividades.path,
  staticData: { breadcrumb: [{ label: "Actividades y servicio social", to: paths.app.portalActividades.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/seguimiento/actividades/pages/actividades-page"), "ActividadesPage"),
})

export const portalFamiliaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalFamilia.path,
  staticData: { breadcrumb: [{ label: "Familia y vivienda", to: paths.app.portalFamilia.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/seguimiento/familia/pages/familia-page"), "FamiliaPage"),
})

// Portal › Comunicaciones (W.16, W.17, M.4): el ítem de cada pantalla lo da el back (PORTAL_COMUNICADOS, PORTAL_MENSAJES, PORTAL_MIS_PROCESOS).
export const portalComunicadosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalComunicados.path,
  validateSearch: portalComunicadosSearchSchema,
  staticData: { breadcrumb: [{ label: "Comunicados", to: paths.app.portalComunicados.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/comunicaciones/comunicados/pages/comunicados-portal-page"), "ComunicadosPortalPage"),
})

export const portalMensajesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalMensajes.path,
  validateSearch: portalMensajesSearchSchema,
  staticData: { breadcrumb: [{ label: "Mensajes", to: paths.app.portalMensajes.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/comunicaciones/mensajes/pages/mensajes-portal-page"), "MensajesPortalPage"),
})

export const portalMisProcesosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.portalMisProcesos.path,
  validateSearch: portalMisProcesosSearchSchema,
  staticData: { breadcrumb: [{ label: "Mis procesos", to: paths.app.portalMisProcesos.getHref() }] },
  component: lazyRouteComponent(() => import("@/features/portal/comunicaciones/mis-procesos/pages/mis-procesos-portal-page"), "MisProcesosPortalPage"),
})

export const misDispositivosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.misDispositivos.path,
  staticData: { breadcrumb: [{ label: "Mis dispositivos", to: paths.app.misDispositivos.getHref() }] },
  component: MisDispositivosPage,
})

const NotificacionesPage = lazyRouteComponent(
  () => import("@/features/notificaciones/pages/notificaciones-page"),
  "NotificacionesPage",
)

const NOTIFICACIONES_CRUMB = { label: "Notificaciones", to: paths.app.notificaciones.getHref() }

export const notificacionesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.notificaciones.path,
  validateSearch: notificacionesSearchSchema,
  staticData: { breadcrumb: [NOTIFICACIONES_CRUMB] },
  component: NotificacionesPage,
})

const PreferenciasNotificacionesPage = lazyRouteComponent(
  () => import("@/features/notificaciones/pages/preferencias-page"),
  "PreferenciasNotificacionesPage",
)

export const notificacionesPreferenciasRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: paths.app.notificacionesPreferencias.path,
  staticData: {
    breadcrumb: [
      NOTIFICACIONES_CRUMB,
      { label: "Preferencias", to: paths.app.notificacionesPreferencias.getHref() },
    ],
  },
  component: PreferenciasNotificacionesPage,
})

const routeTree = rootRoute.addChildren([
  puestoEquipoRoute,
  publicLayoutRoute.addChildren([
    homeRoute,
    verificarRoute,
    verificarDocumentoRoute,
    verificarBoletinRoute,
    inscribirRoute,
    consultarInscripcionRoute,
    confirmarCorreoRoute,
    noFuiYoRoute,
    politicaDatosRoute,
    convocatoriaRoute,
    ayudaPublicaRoute,
  ]),
  authLayoutRoute.addChildren([
    loginRoute,
    forgotPasswordRoute,
    verificacionRoute,
    configurarVerificacionRoute,
    elegirPerfilRoute,
    aceptarPoliticaRoute,
    checkEmailRoute,
    restorePasswordRoute,
    activateRoute,
  ]),
  appLayoutRoute.addChildren([
    appIndexRoute,
    inicioRoute,
    desgloseRoute,
    estudiantesDesgloseRoute,
    consultaAcudientesRoute,
    sinAccesoRoute,
    moduloNoDisponibleRoute,
    coberturaReservaCupoRoute,
    coberturaInscritosRoute,
    coberturaInscritoDetalleRoute,
    coberturaReservaDetalleRoute,
    coberturaReservaAsignarGrupoRoute,
    coberturaInscripcionDetalleRoute,
    coberturaInscripcionEditarRoute,
    coberturaInscripcionNuevaRoute,
    coberturaConfigGrupoRoute,
    coberturaConfigPeriodoRoute,
    coberturaMatriculaRoute,
    coberturaMatriculaAgregarRoute,
    coberturaMatriculaEditarRoute,
    coberturaMatriculaConfiguracionRoute,
    coberturaMatriculaImportacionesRoute,
    coberturaMatriculaImportarRoute,
    coberturaMatriculaDetalleRoute,
    coberturaComplementariaRoute,
    coberturaPromocionRoute,
    coberturaActualizacionDatosRoute,
    coberturaInformesReportesRoute,
    coberturaInformesMatriculaRoute,
    coberturaConvocatoriaNuevaRoute,
    coberturaConvocatoriaDetalleRoute,
    coberturaConvocatoriaEditarRoute,
    coberturaConvocatoriaSeleccionarRoute,
    coberturaPostulacionNuevaRoute,
    coberturaPostulacionDetalleRoute,
    coberturaPostulacionCambiarCupoRoute,
    auditsLayoutRoute.addChildren([
      auditoriaSesionesRoute,
      auditoriaTablasRoute,
      auditoriaTablaDetalleRoute,
      auditoriaSesionOperacionesRoute,
      bitacoraRoute,
      bitacoraModuloRoute,
      bitacoraDocumentosRoute,
    ]),
    rolesMenusRoute,
    listasValorRoute,
    areasOficialesRoute,
    criteriosPrioridadRoute,
    criterioPrioridadNuevoRoute,
    criterioPrioridadDetalleRoute,
    criterioPrioridadModificarRoute,
    superadministradoresRoute,
    superadministradorNuevoRoute,
    superadministradorEditarRoute,
    superadministradorDetalleRoute,
    supervisoresTerritorialesRoute,
    supervisorNuevoRoute,
    supervisorEditarRoute,
    supervisorDetalleRoute,
    administradoresTerritorialesRoute,
    administradorNuevoRoute,
    administradorEditarRoute,
    administradorDetalleRoute,
    parametrosEdadRoute,
    licenciaRoute,
    parametrosInclusionRoute,
    relacionesAlumnoGrupoRoute,
    festivosRoute,
    conservacionDatosRoute,
    conservacionPoliticaNuevaRoute,
    conservacionPoliticaEditarRoute,
    conservacionVencidoDetalleRoute,
    tarjetasInicioRoute,
    tarjetasInicioNuevaRoute,
    tarjetasInicioEditarRoute,
    tarjetasInicioDetalleRoute,
    desempenoCiclosRoute,
    desempenoCicloDetalleRoute,
    desempenoEvaluacionesRoute,
    desempenoEvaluacionDetalleRoute,
    desempenoPautaObservacionRoute,
    desempenoEncuestasResultadosRoute,
    desempenoEncuestasCicloRoute,
    desempenoRecursosSolicitudesRoute,
    desempenoRecursoDetalleRoute,
    desempenoConsolidadoRoute,
    desempenoMiEvaluacionRoute,
    desempenoConfiguracionRoute,
    desempenoProtocoloAgregarRoute,
    desempenoProtocoloEditarRoute,
    desempenoProtocoloDetalleRoute,
    configuracionReportesDocumentosRoute,
    configuracionReportesDocumentoConfigurarRoute,
    configuracionReportesPlantillasRoute,
    configuracionReportesPlantillaNuevaRoute,
    configuracionReportesPlantillaConfigurarRoute,
    configuracionReportesAvisoConfigurarRoute,
    configuracionReportesExternosRoute,
    configuracionReportesExternoConfigurarRoute,
    textosPublicosRoute,
    textosPublicosNuevaRoute,
    textosPublicosEditarRoute,
    textosPublicosDetalleRoute,
    periodosAcademicosRoute,
    periodosAcademicosAgregarRoute,
    periodosAcademicosEditarRoute,
    periodosAcademicosVerRoute,
    periodosGradoAgregarRoute,
    periodosGradoEditarRoute,
    periodosGrupoAgregarRoute,
    periodosGrupoEditarRoute,
    gestionAcademicaInformesRoute,
    planillaInformeRoute,
    estadisticaRendimientoRoute,
    gestionAcademicaReferentesCurricularesRoute,
    gestionAcademicaReferentesCurricularesDetalleRoute,
    establishmentLayoutRoute.addChildren([
      establishmentsRoute,
      campusesRoute,
      campusAddRoute,
      campusDetailRoute,
      campusEditRoute,
      employeesRoute,
      employeeAddRoute,
      employeeDetailRoute,
      employeeEditRoute,
      employeeRolesRoute,
      employeeRolePermissionsRoute,
      addEstablishmentRoute,
      establishmentDetailRoute,
      editEstablishmentRoute,
    ]),
    planeadorRoute,
    planeadorActividadCrearRoute,
    planeadorUnidadesRoute,
    planeadorUnidadCrearRoute,
    planeadorUnidadEditarRoute,
    planeadorUnidadDetalleRoute,
    planeadorActividadEditarRoute,
    planeadorSeguimientoAdaptacionesRoute,
    planeadorAprobacionRoute,
    planeadorRecursoPreviewRoute,
    planeadorPlanillaRoute,
    planeadorEstadisticaRoute,
    seguimientoEnsenanzaRoute,
    seguimientoEnsenanzaAgendaRoute,
    asistenciaRoute,
    catalogoAnotacionesRoute,
    configuracionGeRoute,
    inclusionOrientacionRoute,
    atencionNuevaRoute,
    atencionFichaRoute,
    piarNuevoRoute,
    piarFichaRoute,
    piarEscalamientoRoute,
    piarHistorialRoute,
    historiaDetalleRoute,
    observadorRoute,
    observadorNuevaRoute,
    observadorEditarRoute,
    asistenciaManualRoute,
    asistenciaDiariaRoute,
    asistenciaRevisionRoute,
    convivenciaRoute,
    convivenciaNuevoRoute,
    convivenciaCasoRoute,
    convivenciaEditarRoute,
    convivenciaProcesoNuevoRoute,
    convivenciaProcesoRoute,
    convivenciaComiteIntegrantesRoute,
    convivenciaSesionNuevaRoute,
    convivenciaSesionRoute,
    convivenciaSesionEditarRoute,
    citacionesCompromisosRoute,
    citacionNuevaRoute,
    compromisoNuevoRoute,
    compromisoDetalleRoute,
    reconocimientosRoute,
    reconocimientoDetalleRoute,
    actividadesExtracurricularesRoute,
    actividadNuevaRoute,
    actividadDetalleRoute,
    actividadEditarRoute,
    servicioSocialEstudianteRoute,
    reintegracionRoute,
    reintegracionAbrirRoute,
    reintegracionCasoRoute,
    reintegracionConvivenciaRoute,
    prevencionRetencionRoute,
    misReportesConsumoRoute,
    prevencionHistorialRoute,
    prevencionValorarRoute,
    prevencionPlanNuevoRoute,
    prevencionPlanEditarRoute,
    prevencionPlanDetalleRoute,
    prevencionValoracionDetalleRoute,
    prevencionPlanCasoRoute,
    prevencionSaludMentalNuevoRoute,
    prevencionSenalSaludMentalRoute,
    prevencionAcompNuevoRoute,
    prevencionAcompDetalleRoute,
    prevencionAcompEditarRoute,
    prevencionGestionAlertaRoute,
    prevencionEstrategiaNuevaRoute,
    prevencionEstrategiaEditarRoute,
    prevencionEstrategiaDetalleRoute,
    prevencionCaracterizacionRoute,
    prevencionCaracterizacionEditarRoute,
    prevencionHistorialAcademicoRoute,
    observacionesSugerenciasRoute,
    chatRoute,
    comunicadoNuevoRoute,
    comunicadosRoute,
    comunicadoDetalleRoute,
    comunicadoEditarRoute,
    comunicadosTerritorialRoute,
    procesosRoute,
    procesoDetalleRoute,
    puestoJornadaRoute,
    espaciosRoute,
    espacioDetalleRoute,
    cuestionarioInicioRoute,
    cuestionarioIntentoRoute,
    notificacionesRoute,
    pendientesRoute,
    sincronizarRoute,
    miCuentaRoute,
    portalEncuestasRoute,
    portalEncuestaResponderRoute,
    portalPrematriculaRoute,
    portalPostulacionRoute,
    portalConstanciaRoute,
    portalEncuestaRoute,
    portalAgendaRoute,
    portalAsistenciaRoute,
    portalHorarioRoute,
    portalInformesRoute,
    portalInformesPerfilRoute,
    portalAnotacionesRoute,
    portalObservacionesRoute,
    portalCitacionesRoute,
    portalCompromisosRoute,
    portalProcesosRoute,
    portalPlanRoute,
    portalActividadesRoute,
    portalFamiliaRoute,
    portalComunicadosRoute,
    portalMensajesRoute,
    portalMisProcesosRoute,
    evidenciaRoute,
    ayudaRoute,
    ayudaModuloRoute,
    ayudaArticuloRoute,
    misDispositivosRoute,
    notificacionesPreferenciasRoute,
  ]),
])

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  scrollRestoration: true,
  defaultStructuralSharing: true,
  defaultNotFoundComponent: NotFoundPage,
  defaultErrorComponent: ErrorPage,
  // Mensaje de carga si la navegación tarda más de 400 ms; una vez visible, mínimo 300 ms (sin parpadeo).
  defaultPendingComponent: PageLoading,
  defaultPendingMs: 400,
  defaultPendingMinMs: 300,
})

// Para que «Volver» de los detalles de Gestión estudiantil nombre la pantalla de la que se vino.
registrarRecorrido(router)

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}
