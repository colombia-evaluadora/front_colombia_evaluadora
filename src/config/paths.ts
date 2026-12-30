export const paths = {
  home: {
    path: "/",
    getHref: () => "/",
  },

  // Sitio público (Guía UX §22): rutas sin sesión, con la cabecera del sitio.
  publico: {
    inscribir: { path: "/inscribir", getHref: () => "/inscribir" },
    consultarInscripcion: { path: "/consultar-inscripcion", getHref: () => "/consultar-inscripcion" },
    verificar: { path: "/verificar", getHref: () => "/verificar" },
    // U.6.COR: enlaces de los correos de cambio de correo.
    confirmarCorreo: { path: "/confirmar-correo", getHref: () => "/confirmar-correo" },
    noFuiYo: { path: "/no-fui-yo", getHref: () => "/no-fui-yo" },
    // Página pública de la política de tratamiento de datos (la enlaza U.5.ACE.1).
    politicaDatos: { path: "/politica-de-datos", getHref: () => "/politica-de-datos" },
    // U.9.CON: convocatoria y resultados de un proceso de Comunicaciones, sin sesión.
    convocatoria: {
      path: "/convocatoria/$procesoId",
      getHref: (procesoId: string) => `/convocatoria/${encodeURIComponent(procesoId)}`,
    },
    ayuda: { path: "/ayuda", getHref: () => "/ayuda" },
  },

  // Ruta común del QR de los documentos (Adm. §12.4); el boletín redirige a la suya.
  verificarDocumento: {
    path: "/verificar/$codigo",
    getHref: (codigo: string) => `/verificar/${encodeURIComponent(codigo)}`,
  },

  verificarBoletin: {
    path: "/verificar/b/$codigo",
    getHref: (codigo: string) => `/verificar/b/${encodeURIComponent(codigo)}`,
  },

  // Equipo de votación del puesto (M.4.PUE.8): público, sin sesión ni menú; lo activa el jurado con un código.
  puestoEquipo: { path: "/puesto", getHref: () => "/puesto" },

  auth: {
    login: {
      path: "/login",
      getHref: (redirectTo?: string | null) =>
        `/login${redirectTo ? `?redirectTo=${encodeURIComponent(redirectTo)}` : ""}`,
    },
    verificacion: { path: "/verificacion", getHref: () => "/verificacion" },
    aceptarPolitica: {
      path: "/aceptar-politica",
      getHref: (redirectTo?: string | null) =>
        `/aceptar-politica${redirectTo ? `?redirectTo=${encodeURIComponent(redirectTo)}` : ""}`,
    },
    configurarVerificacion: { path: "/configurar-verificacion", getHref: () => "/configurar-verificacion" },
    elegirPerfil: {
      path: "/elegir-perfil",
      getHref: (redirectTo?: string | null) =>
        `/elegir-perfil${redirectTo ? `?redirectTo=${encodeURIComponent(redirectTo)}` : ""}`,
    },
    forgotPassword: {
      path: "/forgot-password",
      getHref: () => "/forgot-password",
    },
    checkEmail: {
      path: "/check-email",
      getHref: (token?: string | null) =>
        `/check-email${token ? `?token=${encodeURIComponent(token)}` : ""}`,
    },
    restorePassword: {
      path: "/restore-password",
      getHref: (token?: string | null) =>
        `/restore-password${token ? `?token=${encodeURIComponent(token)}` : ""}`,
    },
    // Destino del enlace "Activa tu cuenta".
    activate: {
      path: "/activate",
      getHref: (token?: string | null) =>
        `/activate${token ? `?token=${encodeURIComponent(token)}` : ""}`,
    },
  },

  app: {
    root: {
      path: "/app",
      getHref: () => "/app",
    },
    // Primera vista del menú de todos los roles (Administración del Sistema, Sección 4.5).
    inicio: {
      path: "inicio",
      getHref: () => "/app/inicio",
    },
    // Detalle de la consulta de los acudientes del grupo (H.1.RGR.1b), desde la tarjeta del Responsable de grupo.
    inicioConsultaAcudientes: {
      path: "inicio/consulta-acudientes",
      getHref: () => "/app/inicio/consulta-acudientes",
    },
    // Desglose de un indicador del Inicio (H.1.IND.*): vista aparte, no modal.
    inicioDesglose: {
      path: "inicio/desglose/$codigo",
      getHref: (codigo: string) => `/app/inicio/desglose/${encodeURIComponent(codigo)}`,
    },
    // Estudiantes de una celda del desglose (H.1.IND.3: «Faltan por matricular»), con el regreso al desglose.
    inicioDesgloseEstudiantes: {
      path: "inicio/desglose/$codigo/estudiantes",
      getHref: (codigo: string) => `/app/inicio/desglose/${encodeURIComponent(codigo)}/estudiantes`,
    },
    coberturaReservaCupo: {
      path: "cobertura/reserva-de-cupo",
      getHref: () => "/app/cobertura/reserva-de-cupo",
    },
    coberturaInscritos: {
      path: "cobertura/inscritos",
      getHref: () => "/app/cobertura/inscritos",
    },
    coberturaReservaDetalle: {
      path: "cobertura/inscritos/reservas/$reservaId",
      getHref: (reservaId: string) => `/app/cobertura/inscritos/reservas/${reservaId}`,
    },
    coberturaReservaAsignarGrupo: {
      path: "cobertura/inscritos/reservas/$reservaId/asignar-grupo",
      getHref: (reservaId: string) => `/app/cobertura/inscritos/reservas/${reservaId}/asignar-grupo`,
    },
    coberturaConfigGrupo: {
      path: "cobertura/inscritos/configuracion/grupos/$grupoId",
      getHref: (grupoId: string) => `/app/cobertura/inscritos/configuracion/grupos/${grupoId}`,
    },
    coberturaConfigPeriodo: {
      path: "cobertura/inscritos/configuracion/periodos/$periodoId",
      getHref: (periodoId: string) => `/app/cobertura/inscritos/configuracion/periodos/${periodoId}`,
    },
    coberturaInscripcionNueva: {
      path: "cobertura/inscritos/nueva-inscripcion",
      getHref: () => "/app/cobertura/inscritos/nueva-inscripcion",
    },
    coberturaInscripcionEditar: {
      path: "cobertura/inscritos/inscripciones/$inscripcionId/editar",
      getHref: (inscripcionId: string) => `/app/cobertura/inscritos/inscripciones/${inscripcionId}/editar`,
    },
    coberturaInscripcionDetalle: {
      path: "cobertura/inscritos/inscripciones/$inscripcionId",
      getHref: (inscripcionId: string) => `/app/cobertura/inscritos/inscripciones/${inscripcionId}`,
    },
    coberturaInscritoDetalle: {
      path: "cobertura/inscritos/$enrollmentId",
      getHref: (enrollmentId: string) =>
        `/app/cobertura/inscritos/${enrollmentId}`,
    },
    coberturaMatricula: {
      path: "cobertura/matricula",
      getHref: () => "/app/cobertura/matricula",
    },
    coberturaMatriculaAgregar: {
      path: "cobertura/matricula/agregar",
      getHref: () => "/app/cobertura/matricula/agregar",
    },
    coberturaMatriculaConfiguracion: {
      path: "cobertura/matricula/configuracion",
      getHref: () => "/app/cobertura/matricula/configuracion",
    },
    // Importaciones (C.1.IMP): la lista; el asistente es un modal sobre ella (`?importar=<tipo>`).
    coberturaMatriculaImportaciones: {
      path: "cobertura/matricula/importaciones",
      getHref: () => "/app/cobertura/matricula/importaciones",
    },
    // Ruta vieja del asistente: redirige a la lista con el modal abierto.
    coberturaMatriculaImportar: {
      path: "cobertura/matricula/importaciones/$tipo",
      getHref: (tipo: "matriculas" | "barreras" | "simat") => `/app/cobertura/matricula/importaciones/${tipo}`,
    },
    // Bajo `detalle/`: un `$id` suelto chocaría con `agregar` y `configuracion`.
    coberturaMatriculaDetalle: {
      path: "cobertura/matricula/detalle/$matriculaId",
      getHref: (matriculaId: string) => `/app/cobertura/matricula/detalle/${matriculaId}`,
    },
    coberturaMatriculaEditar: {
      path: "cobertura/matricula/detalle/$matriculaId/editar",
      getHref: (matriculaId: string) => `/app/cobertura/matricula/detalle/${matriculaId}/editar`,
    },
    // Matrícula complementaria por adscripción (Sección 2.16.2): mismo prefijo
    // para que el ítem del menú quede marcado en todas sus pantallas.
    coberturaComplementaria: {
      path: "cobertura/matricula-complementaria",
      getHref: () => "/app/cobertura/matricula-complementaria",
    },
    // Promoción y nivelación (Sección 4.7): pestañas Reprobados y Áreas pendientes.
    coberturaPromocion: {
      path: "cobertura/promocion-nivelacion",
      getHref: () => "/app/cobertura/promocion-nivelacion",
    },
    // Actualización de datos (Sección 2.19; Regla 69): pestañas Configuración y Solicitudes de corrección.
    coberturaActualizacionDatos: {
      path: "cobertura/actualizacion-datos",
      getHref: () => "/app/cobertura/actualizacion-datos",
    },
    // Informes y reportes (Sección 3.9): consultas e informes de todos los períodos (Regla 55).
    coberturaInformesReportes: {
      path: "cobertura/informes-reportes",
      getHref: () => "/app/cobertura/informes-reportes",
    },
    coberturaInformesMatricula: {
      path: "cobertura/informes-reportes/matricula/$matriculaId",
      getHref: (matriculaId: string) => `/app/cobertura/informes-reportes/matricula/${matriculaId}`,
    },
    coberturaConvocatoriaNueva: {
      path: "cobertura/matricula-complementaria/convocatorias/nueva",
      getHref: () => "/app/cobertura/matricula-complementaria/convocatorias/nueva",
    },
    coberturaConvocatoriaDetalle: {
      path: "cobertura/matricula-complementaria/convocatorias/detalle/$convocatoriaId",
      getHref: (id: number | string) => `/app/cobertura/matricula-complementaria/convocatorias/detalle/${id}`,
    },
    coberturaConvocatoriaEditar: {
      path: "cobertura/matricula-complementaria/convocatorias/detalle/$convocatoriaId/editar",
      getHref: (id: number | string) => `/app/cobertura/matricula-complementaria/convocatorias/detalle/${id}/editar`,
    },
    coberturaConvocatoriaSeleccionar: {
      path: "cobertura/matricula-complementaria/convocatorias/detalle/$convocatoriaId/seleccionar",
      getHref: (id: number | string) => `/app/cobertura/matricula-complementaria/convocatorias/detalle/${id}/seleccionar`,
    },
    coberturaPostulacionNueva: {
      path: "cobertura/matricula-complementaria/postulaciones/nueva",
      getHref: () => "/app/cobertura/matricula-complementaria/postulaciones/nueva",
    },
    coberturaPostulacionDetalle: {
      path: "cobertura/matricula-complementaria/postulaciones/detalle/$postulacionId",
      getHref: (id: number | string) => `/app/cobertura/matricula-complementaria/postulaciones/detalle/${id}`,
    },
    coberturaPostulacionCambiarCupo: {
      path: "cobertura/matricula-complementaria/postulaciones/detalle/$postulacionId/cambiar-cupo",
      getHref: (id: number | string) => `/app/cobertura/matricula-complementaria/postulaciones/detalle/${id}/cambiar-cupo`,
    },
    // Mismo prefijo para las dos vistas: el ítem del menú se marca en ambas.
    auditoriaSesiones: {
      path: "registro-de-actividad/sesiones",
      getHref: () => "/app/registro-de-actividad/sesiones",
    },
    auditoriaSesionOperaciones: {
      path: "registro-de-actividad/sesiones/$sessionId/operaciones",
      getHref: (sessionId: string) =>
        `/app/registro-de-actividad/sesiones/${sessionId}/operaciones`,
    },
    auditoriaTablas: {
      path: "registro-de-actividad/tablas",
      getHref: () => "/app/registro-de-actividad/tablas",
    },
    auditoriaTablaDetalle: {
      path: "registro-de-actividad/tablas/$tableSlug",
      getHref: (tableSlug: string) => `/app/registro-de-actividad/tablas/${tableSlug}`,
    },
    bitacora: {
      path: "registro-de-actividad/bitacora",
      getHref: () => "/app/registro-de-actividad/bitacora",
    },
    /** Registro de actividad · Documentos emitidos (B.8.LIS.1). Fuera de `bitacora/` para no chocar con `$modulo`. */
    bitacoraDocumentos: {
      path: "registro-de-actividad/documentos-emitidos",
      getHref: () => "/app/registro-de-actividad/documentos-emitidos",
    },
    /** Bitácora de un módulo (`establecimiento`, `cobertura-educativa`…): se elige en la propia vista. */
    bitacoraModulo: {
      path: "registro-de-actividad/bitacora/$modulo",
      getHref: (modulo: string) => `/app/registro-de-actividad/bitacora/${modulo}`,
    },
    rolesMenus: {
      path: "administracion/roles-menus",
      getHref: () => "/app/administracion/roles-menus",
    },
    listasValor: {
      path: "administracion/listas-valor",
      getHref: () => "/app/administracion/listas-valor",
    },
    areasOficiales: {
      path: "administracion/areas-oficiales",
      getHref: () => "/app/administracion/areas-oficiales",
    },
    superadministradores: {
      path: "administracion/superadministradores",
      getHref: () => "/app/administracion/superadministradores",
    },
    superadministradorNuevo: {
      path: "administracion/superadministradores/nuevo",
      getHref: () => "/app/administracion/superadministradores/nuevo",
    },
    superadministradorEditar: {
      path: "administracion/superadministradores/editar/$id",
      getHref: (id: number | string) => `/app/administracion/superadministradores/editar/${id}`,
    },
    superadministradorDetalle: {
      path: "administracion/superadministradores/detalle/$id",
      getHref: (id: number | string) => `/app/administracion/superadministradores/detalle/${id}`,
    },
    supervisoresTerritoriales: {
      path: "administracion/supervisores-territoriales",
      getHref: () => "/app/administracion/supervisores-territoriales",
    },
    supervisorNuevo: {
      path: "administracion/supervisores-territoriales/nuevo",
      getHref: () => "/app/administracion/supervisores-territoriales/nuevo",
    },
    supervisorEditar: {
      path: "administracion/supervisores-territoriales/editar/$id",
      getHref: (id: number | string) => `/app/administracion/supervisores-territoriales/editar/${id}`,
    },
    supervisorDetalle: {
      path: "administracion/supervisores-territoriales/detalle/$id",
      getHref: (id: number | string) => `/app/administracion/supervisores-territoriales/detalle/${id}`,
    },
    administradoresTerritoriales: {
      path: "administracion/administradores-territoriales",
      getHref: () => "/app/administracion/administradores-territoriales",
    },
    administradorNuevo: {
      path: "administracion/administradores-territoriales/nuevo",
      getHref: () => "/app/administracion/administradores-territoriales/nuevo",
    },
    administradorEditar: {
      path: "administracion/administradores-territoriales/editar/$id",
      getHref: (id: number | string) => `/app/administracion/administradores-territoriales/editar/${id}`,
    },
    administradorDetalle: {
      path: "administracion/administradores-territoriales/detalle/$id",
      getHref: (id: number | string) => `/app/administracion/administradores-territoriales/detalle/${id}`,
    },
    criteriosPrioridad: {
      path: "administracion/criterios-prioridad",
      getHref: () => "/app/administracion/criterios-prioridad",
    },
    criterioPrioridadNuevo: {
      path: "administracion/criterios-prioridad/nuevo",
      getHref: () => "/app/administracion/criterios-prioridad/nuevo",
    },
    criterioPrioridadDetalle: {
      path: "administracion/criterios-prioridad/detalle/$criterioId",
      getHref: (criterioId: number | string) => `/app/administracion/criterios-prioridad/detalle/${criterioId}`,
    },
    criterioPrioridadModificar: {
      path: "administracion/criterios-prioridad/modificar/$criterioId",
      getHref: (criterioId: number | string) => `/app/administracion/criterios-prioridad/modificar/${criterioId}`,
    },
    parametrosEdad: {
      path: "administracion/parametros-edad",
      getHref: () => "/app/administracion/parametros-edad",
    },
    parametrosInclusion: {
      path: "administracion/parametros-inclusion",
      getHref: () => "/app/administracion/parametros-inclusion",
    },
    relacionesAlumnoGrupo: {
      path: "administracion/relaciones-alumno-grupo",
      getHref: () => "/app/administracion/relaciones-alumno-grupo",
    },
    festivos: {
      path: "administracion/festivos",
      getHref: () => "/app/administracion/festivos",
    },
    conservacionDatos: {
      path: "administracion/conservacion-datos",
      getHref: () => "/app/administracion/conservacion-datos",
    },
    conservacionPoliticaNueva: {
      path: "administracion/conservacion-datos/politicas/nueva",
      getHref: () => "/app/administracion/conservacion-datos/politicas/nueva",
    },
    conservacionPoliticaEditar: {
      path: "administracion/conservacion-datos/politicas/editar/$politicaId",
      getHref: (politicaId: number | string) =>
        `/app/administracion/conservacion-datos/politicas/editar/${politicaId}`,
    },
    conservacionVencidoDetalle: {
      path: "administracion/conservacion-datos/vencidos/detalle/$politica/$establecimiento",
      getHref: (politica: number | string, establecimiento: number | string) =>
        `/app/administracion/conservacion-datos/vencidos/detalle/${politica}/${establecimiento}`,
    },
    licencia: {
      path: "administracion/licencia",
      getHref: () => "/app/administracion/licencia",
    },
    tarjetasInicio: {
      path: "administracion/tarjetas-inicio",
      getHref: () => "/app/administracion/tarjetas-inicio",
    },
    tarjetasInicioNueva: {
      path: "administracion/tarjetas-inicio/nueva",
      getHref: () => "/app/administracion/tarjetas-inicio/nueva",
    },
    tarjetasInicioEditar: {
      path: "administracion/tarjetas-inicio/editar/$tarjetaId",
      getHref: (tarjetaId: number | string) => `/app/administracion/tarjetas-inicio/editar/${tarjetaId}`,
    },
    tarjetasInicioDetalle: {
      path: "administracion/tarjetas-inicio/detalle/$tarjetaId",
      getHref: (tarjetaId: number | string) => `/app/administracion/tarjetas-inicio/detalle/${tarjetaId}`,
    },
    // Evaluación del Desempeño (módulo D): Ciclos (D.1), Configuración (D.5) y el formulario del protocolo.
    desempenoCiclos: {
      path: "evaluacion-desempeno/ciclos",
      getHref: () => "/app/evaluacion-desempeno/ciclos",
    },
    desempenoCicloDetalle: {
      path: "evaluacion-desempeno/ciclos/detalle/$id",
      getHref: (id: number | string) => `/app/evaluacion-desempeno/ciclos/detalle/${id}`,
    },
    // Evaluaciones (D.2): el listado por función y la ficha de la evaluación (`?pestana=`).
    desempenoEvaluaciones: {
      path: "evaluacion-desempeno/evaluaciones",
      getHref: () => "/app/evaluacion-desempeno/evaluaciones",
    },
    desempenoEvaluacionDetalle: {
      path: "evaluacion-desempeno/evaluaciones/detalle/$id",
      getHref: (id: number | string) => `/app/evaluacion-desempeno/evaluaciones/detalle/${id}`,
    },
    // Etapa 2 (D.7): pauta de observación y resultados de las encuestas, desde la ficha; encuestas del ciclo.
    desempenoPautaObservacion: {
      path: "evaluacion-desempeno/evaluaciones/detalle/$id/pauta",
      getHref: (id: number | string) => `/app/evaluacion-desempeno/evaluaciones/detalle/${id}/pauta`,
    },
    desempenoEncuestasResultados: {
      path: "evaluacion-desempeno/evaluaciones/detalle/$id/encuestas",
      getHref: (id: number | string) => `/app/evaluacion-desempeno/evaluaciones/detalle/${id}/encuestas`,
    },
    desempenoEncuestasCiclo: {
      path: "evaluacion-desempeno/ciclos/encuestas",
      getHref: () => "/app/evaluacion-desempeno/ciclos/encuestas",
    },
    // Recursos y solicitudes sobre el evaluador (D.3): listado con pestañas (`?pestana=`) y el detalle de un recurso.
    desempenoRecursosSolicitudes: {
      path: "evaluacion-desempeno/recursos-solicitudes",
      getHref: () => "/app/evaluacion-desempeno/recursos-solicitudes",
    },
    desempenoRecursoDetalle: {
      path: "evaluacion-desempeno/recursos-solicitudes/detalle/$id",
      getHref: (id: number | string) => `/app/evaluacion-desempeno/recursos-solicitudes/detalle/${id}`,
    },
    // Consolidado (D.4): avance y resultados agregados con celdas reservadas (`?pestana=avance|resultados`).
    desempenoConsolidado: {
      path: "evaluacion-desempeno/consolidado",
      getHref: () => "/app/evaluacion-desempeno/consolidado",
    },
    // Mi evaluación (D.6): la ficha del evaluado (`?pestana=`), opción personal de todo funcionario evaluable.
    desempenoMiEvaluacion: {
      path: "evaluacion-desempeno/mi-evaluacion",
      getHref: () => "/app/evaluacion-desempeno/mi-evaluacion",
    },
    desempenoConfiguracion: {
      path: "evaluacion-desempeno/configuracion",
      getHref: () => "/app/evaluacion-desempeno/configuracion",
    },
    desempenoProtocoloAgregar: {
      path: "evaluacion-desempeno/configuracion/protocolos/agregar",
      getHref: () => "/app/evaluacion-desempeno/configuracion/protocolos/agregar",
    },
    desempenoProtocoloEditar: {
      path: "evaluacion-desempeno/configuracion/protocolos/editar/$id",
      getHref: (id: number | string) => `/app/evaluacion-desempeno/configuracion/protocolos/editar/${id}`,
    },
    desempenoProtocoloDetalle: {
      path: "evaluacion-desempeno/configuracion/protocolos/detalle/$id",
      getHref: (id: number | string) => `/app/evaluacion-desempeno/configuracion/protocolos/detalle/${id}`,
    },
    // Configuración de reportes (módulo R): Documentos (R.1) y el documento por pestañas (`configurar/$id`).
    configuracionReportesDocumentos: {
      path: "configuracion-reportes/documentos",
      getHref: () => "/app/configuracion-reportes/documentos",
    },
    configuracionReportesDocumentoConfigurar: {
      path: "configuracion-reportes/documentos/configurar/$id",
      getHref: (id: number | string) => `/app/configuracion-reportes/documentos/configurar/${id}`,
    },
    // Plantillas base (R.2): el listado con sus pestañas, el documento (nuevo o existente) y un aviso por correo.
    configuracionReportesPlantillas: {
      path: "configuracion-reportes/plantillas-base",
      getHref: () => "/app/configuracion-reportes/plantillas-base",
    },
    configuracionReportesPlantillaNueva: {
      path: "configuracion-reportes/plantillas-base/nuevo",
      getHref: () => "/app/configuracion-reportes/plantillas-base/nuevo",
    },
    configuracionReportesPlantillaConfigurar: {
      path: "configuracion-reportes/plantillas-base/configurar/$id",
      getHref: (id: number | string) => `/app/configuracion-reportes/plantillas-base/configurar/${id}`,
    },
    configuracionReportesAvisoConfigurar: {
      path: "configuracion-reportes/plantillas-base/avisos/configurar/$id",
      getHref: (id: number | string) => `/app/configuracion-reportes/plantillas-base/avisos/configurar/${id}`,
    },
    // Reportes externos (R.3): el listado con sus pestañas y la configuración de una versión (`configurar/$id`).
    configuracionReportesExternos: {
      path: "configuracion-reportes/reportes-externos",
      getHref: () => "/app/configuracion-reportes/reportes-externos",
    },
    configuracionReportesExternoConfigurar: {
      path: "configuracion-reportes/reportes-externos/configurar/$id",
      getHref: (id: number | string) => `/app/configuracion-reportes/reportes-externos/configurar/${id}`,
    },
    textosPublicos: {
      path: "administracion/textos-publicos",
      getHref: () => "/app/administracion/textos-publicos",
    },
    textosPublicosNueva: {
      path: "administracion/textos-publicos/$texto/nueva",
      getHref: (texto: string) => `/app/administracion/textos-publicos/${texto}/nueva`,
    },
    textosPublicosEditar: {
      path: "administracion/textos-publicos/$texto/editar/$versionId",
      getHref: (texto: string, versionId: number | string) =>
        `/app/administracion/textos-publicos/${texto}/editar/${versionId}`,
    },
    textosPublicosDetalle: {
      path: "administracion/textos-publicos/$texto/detalle/$versionId",
      getHref: (texto: string, versionId: number | string) =>
        `/app/administracion/textos-publicos/${texto}/detalle/${versionId}`,
    },
    periodosAcademicos: {
      path: "establecimiento-educativo/periodos",
      getHref: () => "/app/establecimiento-educativo/periodos",
    },
    periodosAcademicosAgregar: {
      path: "establecimiento-educativo/periodos/agregar",
      getHref: () => "/app/establecimiento-educativo/periodos/agregar",
    },
    periodosAcademicosEditar: {
      path: "establecimiento-educativo/periodos/$periodId/editar",
      getHref: (periodId: number | string) =>
        `/app/establecimiento-educativo/periodos/${periodId}/editar`,
    },
    // Ver: la misma pantalla en solo lectura (Sección 7.4, acciones por fila).
    periodosAcademicosVer: {
      path: "establecimiento-educativo/periodos/$periodId/ver",
      getHref: (periodId: number | string) =>
        `/app/establecimiento-educativo/periodos/${periodId}/ver`,
    },
    // Pantalla del grado (Sección 5.3), fuera de las pestañas del período.
    periodosGradoAgregar: {
      path: "establecimiento-educativo/periodos/$periodId/grados/agregar",
      getHref: (periodId: number | string) =>
        `/app/establecimiento-educativo/periodos/${periodId}/grados/agregar`,
    },
    periodosGradoEditar: {
      path: "establecimiento-educativo/periodos/$periodId/grados/editar/$gradeId",
      getHref: (periodId: number | string, gradeId: number | string) =>
        `/app/establecimiento-educativo/periodos/${periodId}/grados/editar/${gradeId}`,
    },
    // Pantalla del grupo (Sección 5.3): datos del grupo y su pestaña Horario.
    periodosGrupoAgregar: {
      path: "establecimiento-educativo/periodos/$periodId/grados/editar/$gradeId/grupos/agregar",
      getHref: (periodId: number | string, gradeId: number | string) =>
        `/app/establecimiento-educativo/periodos/${periodId}/grados/editar/${gradeId}/grupos/agregar`,
    },
    periodosGrupoEditar: {
      path: "establecimiento-educativo/periodos/$periodId/grados/editar/$gradeId/grupos/editar/$groupId",
      getHref: (periodId: number | string, gradeId: number | string, groupId: number | string) =>
        `/app/establecimiento-educativo/periodos/${periodId}/grados/editar/${gradeId}/grupos/editar/${groupId}`,
    },
    establishments: {
      root: {
          path: "establecimiento-educativo",
          getHref: () => "/app/establecimiento-educativo",
      },

      general: {
          path: "establecimiento-educativo/general",
          getHref: () => "/app/establecimiento-educativo/general",
      },

        add: {
          path: "establecimiento-educativo/agregar",
          getHref: () => "/app/establecimiento-educativo/agregar",
        },

        detail: {
          path: "establecimiento-educativo/detalle/$establishmentId",
          getHref: (establishmentId: string | number) => `/app/establecimiento-educativo/detalle/${establishmentId}`,
        },

        edit: {
          path: "establecimiento-educativo/editar/$establishmentId",
          getHref: (establishmentId: string | number) => `/app/establecimiento-educativo/editar/${establishmentId}`,
        },

      campuses: {
          path: "establecimiento-educativo/sedes",
          getHref: () => "/app/establecimiento-educativo/sedes",
      },

      campusAdd: {
          path: "establecimiento-educativo/sedes/agregar",
          getHref: () => "/app/establecimiento-educativo/sedes/agregar",
      },

      // `detalle/$id` y `editar/$id`: un param suelto se tragaría `sedes/agregar`.
      campusDetail: {
          path: "establecimiento-educativo/sedes/detalle/$campusId",
          getHref: (campusId: string | number) => `/app/establecimiento-educativo/sedes/detalle/${campusId}`,
      },

      campusEdit: {
          path: "establecimiento-educativo/sedes/editar/$campusId",
          getHref: (campusId: string | number) => `/app/establecimiento-educativo/sedes/editar/${campusId}`,
      },

      officials: {
          path: "establecimiento-educativo/funcionarios",
          getHref: () => "/app/establecimiento-educativo/funcionarios",
      },

      officialAdd: {
          path: "establecimiento-educativo/funcionarios/agregar",
          getHref: () => "/app/establecimiento-educativo/funcionarios/agregar",
      },

      officialDetail: {
          path: "establecimiento-educativo/funcionarios/detalle/$employeeId",
          getHref: (employeeId: string | number) => `/app/establecimiento-educativo/funcionarios/detalle/${employeeId}`,
      },

      officialEdit: {
          path: "establecimiento-educativo/funcionarios/editar/$employeeId",
          getHref: (employeeId: string | number) => `/app/establecimiento-educativo/funcionarios/editar/${employeeId}`,
      },

      // Roles y permisos del funcionario (Sección 4.2). El aviso de vencimiento (sso V579.11) enlaza aquí.
      officialRoles: {
          path: "establecimiento-educativo/funcionarios/roles/$employeeId",
          getHref: (employeeId: string | number) => `/app/establecimiento-educativo/funcionarios/roles/${employeeId}`,
      },

      officialRolePermissions: {
          path: "establecimiento-educativo/funcionarios/roles/$employeeId/permisos/$asignacionId",
          getHref: (employeeId: string | number, asignacionId: string | number) =>
              `/app/establecimiento-educativo/funcionarios/roles/${employeeId}/permisos/${asignacionId}`,
      },

      academicPeriods: {
          path: "establecimiento-educativo/periodos",
          getHref: () => "/app/establecimiento-educativo/periodos",
      },
  },

    // Mismo prefijo `planeador` para todas sus vistas (un solo ítem del menú).
    planeadorActividades: {
      path: "planeador/actividades",
      getHref: () => "/app/planeador/actividades",
    },
    planeadorEstadistica: {
      path: "planeador/estadistica",
      getHref: () => "/app/planeador/estadistica",
    },
    planeadorActividadCrear: {
      path: "planeador/actividades/agregar",
      getHref: () => "/app/planeador/actividades/agregar",
    },
    planeadorActividadEditar: {
      path: "planeador/actividades/$actividadId/editar",
      getHref: (actividadId: string) => `/app/planeador/actividades/${actividadId}/editar`,
    },
    planeadorSeguimientoAdaptaciones: {
      path: "planeador/actividades/$actividadId/seguimiento-adaptaciones",
      getHref: (actividadId: string) => `/app/planeador/actividades/${actividadId}/seguimiento-adaptaciones`,
    },
    planeadorAprobacion: {
      path: "planeador/aprobaciones/$solicitudId",
      getHref: (solicitudId: string) => `/app/planeador/aprobaciones/${solicitudId}`,
    },
    planeadorUnidades: {
      path: "planeador/unidades",
      getHref: () => "/app/planeador/unidades",
    },
    planeadorUnidadDetalle: {
      path: "planeador/unidades/$unidadId",
      getHref: (unidadId: string) => `/app/planeador/unidades/${unidadId}`,
    },
    planeadorUnidadCrear: {
      path: "planeador/unidades/agregar",
      getHref: () => "/app/planeador/unidades/agregar",
    },
    planeadorUnidadEditar: {
      path: "planeador/unidades/editar/$unidadId",
      getHref: (unidadId: string) => `/app/planeador/unidades/editar/${unidadId}`,
    },
    // El recurso viaja por `search`: uno recién agregado aún no tiene id.
    planeadorRecursoPreview: {
      path: "planeador/recursos/vista-previa",
      getHref: () => "/app/planeador/recursos/vista-previa",
    },
    planeadorPlanilla: {
      path: "planeador/planilla",
      getHref: () => "/app/planeador/planilla",
    },
    gestionAcademicaInformes: {
      path: "gestion-academica/informes",
      getHref: () => "/app/gestion-academica/informes",
    },
    gestionAcademicaInformesEstadistica: {
      path: "gestion-academica/informes/estadistica",
      getHref: () => "/app/gestion-academica/informes/estadistica",
    },
    // Por (grupo, asignatura, período): una asignatura puede tener varios docentes.
    gestionAcademicaInformesPlanilla: {
      path: "gestion-academica/informes/planilla/$grupoId/$asignaturaId/$periodoId",
      getHref: (grupoId: number | string, asignaturaId: number | string, periodoId: number | string) =>
        `/app/gestion-academica/informes/planilla/${grupoId}/${asignaturaId}/${periodoId}`,
    },
    gestionAcademicaReferentesCurriculares: {
      path: "gestion-academica/referentes-curriculares",
      getHref: () => "/app/gestion-academica/referentes-curriculares",
    },
    gestionAcademicaReferentesCurricularesDetalle: {
      path: "gestion-academica/referentes-curriculares/detalle/$curricularReferenceId",
      getHref: (curricularReferenceId: number | string) =>
        `/app/gestion-academica/referentes-curriculares/detalle/${curricularReferenceId}`,
    },
    // Cuelga de la URL del ítem de menú SEGUIMIENTO_ENSENANZA (sso V838), que es la que abre el guard.
    seguimientoEnsenanza: {
      path: "gestion-academica/seguimiento-ensenanza",
      getHref: () => "/app/gestion-academica/seguimiento-ensenanza",
    },
    seguimientoEnsenanzaAgenda: {
      path: "gestion-academica/seguimiento-ensenanza/$funcionarioId/agenda",
      getHref: (funcionarioId: number | string) =>
        `/app/gestion-academica/seguimiento-ensenanza/${funcionarioId}/agenda`,
    },
    asistencia: {
      path: "asistencia",
      getHref: () => "/app/asistencia",
    },
    asistenciaManual: {
      path: "asistencia/manual",
      getHref: () => "/app/asistencia/manual",
    },
    asistenciaDiaria: {
      path: "asistencia/diaria",
      getHref: () => "/app/asistencia/diaria",
    },
    asistenciaRevision: {
      path: "asistencia/revisar",
      getHref: () => "/app/asistencia/revisar",
    },
    convivencia: {
      path: "gestion-estudiantil/convivencia",
      getHref: () => "/app/gestion-estudiantil/convivencia",
    },
    convivenciaNuevo: {
      path: "gestion-estudiantil/convivencia/nuevo",
      getHref: () => "/app/gestion-estudiantil/convivencia/nuevo",
    },
    convivenciaCaso: {
      path: "gestion-estudiantil/convivencia/caso/$casoId",
      getHref: (casoId: number | string) => `/app/gestion-estudiantil/convivencia/caso/${casoId}`,
    },
    convivenciaEditar: {
      path: "gestion-estudiantil/convivencia/caso/$casoId/editar",
      getHref: (casoId: number | string) => `/app/gestion-estudiantil/convivencia/caso/${casoId}/editar`,
    },
    catalogoAnotaciones: {
      path: "gestion-estudiantil/catalogo-anotaciones",
      getHref: () => "/app/gestion-estudiantil/catalogo-anotaciones",
    },
    configuracionGe: {
      path: "gestion-estudiantil/configuracion",
      getHref: () => "/app/gestion-estudiantil/configuracion",
    },
    convivenciaProcesoNuevo: {
      path: "gestion-estudiantil/convivencia/procesos/nuevo",
      getHref: () => "/app/gestion-estudiantil/convivencia/procesos/nuevo",
    },
    convivenciaProceso: {
      path: "gestion-estudiantil/convivencia/procesos/$procesoId",
      getHref: (procesoId: number | string) => `/app/gestion-estudiantil/convivencia/procesos/${procesoId}`,
    },
    convivenciaComiteIntegrantes: {
      path: "gestion-estudiantil/convivencia/comite/integrantes",
      getHref: () => "/app/gestion-estudiantil/convivencia/comite/integrantes",
    },
    convivenciaSesionNueva: {
      path: "gestion-estudiantil/convivencia/comite/sesion/nueva",
      getHref: () => "/app/gestion-estudiantil/convivencia/comite/sesion/nueva",
    },
    convivenciaSesion: {
      path: "gestion-estudiantil/convivencia/comite/sesion/$sesionId",
      getHref: (sesionId: number | string) => `/app/gestion-estudiantil/convivencia/comite/sesion/${sesionId}`,
    },
    convivenciaSesionEditar: {
      path: "gestion-estudiantil/convivencia/comite/sesion/$sesionId/editar",
      getHref: (sesionId: number | string) => `/app/gestion-estudiantil/convivencia/comite/sesion/${sesionId}/editar`,
    },
    inclusionOrientacion: {
      path: "gestion-estudiantil/inclusion-orientacion",
      getHref: () => "/app/gestion-estudiantil/inclusion-orientacion",
    },
    atencionNueva: {
      path: "gestion-estudiantil/inclusion/orientacion/atencion/nueva",
      getHref: () => "/app/gestion-estudiantil/inclusion/orientacion/atencion/nueva",
    },
    atencionFicha: {
      path: "gestion-estudiantil/inclusion/orientacion/atencion/$atencionId",
      getHref: (atencionId: number | string) => `/app/gestion-estudiantil/inclusion/orientacion/atencion/${atencionId}`,
    },
    piarNuevo: {
      path: "gestion-estudiantil/inclusion/piar/nuevo",
      getHref: () => "/app/gestion-estudiantil/inclusion/piar/nuevo",
    },
    piarFicha: {
      path: "gestion-estudiantil/inclusion/piar/$piarId",
      getHref: (piarId: number | string) => `/app/gestion-estudiantil/inclusion/piar/${piarId}`,
    },
    piarEscalamiento: {
      path: "gestion-estudiantil/inclusion/piar/ajustes/$ajusteId/escalamiento",
      getHref: (ajusteId: number | string) => `/app/gestion-estudiantil/inclusion/piar/ajustes/${ajusteId}/escalamiento`,
    },
    piarHistorial: {
      path: "gestion-estudiantil/inclusion/piar/$piarId/historial",
      getHref: (piarId: number | string) => `/app/gestion-estudiantil/inclusion/piar/${piarId}/historial`,
    },
    historiaDetalle: {
      path: "gestion-estudiantil/inclusion/historia/$historiaId",
      getHref: (historiaId: number | string) => `/app/gestion-estudiantil/inclusion/historia/${historiaId}`,
    },
    observador: {
      path: "gestion-estudiantil/observador",
      getHref: () => "/app/gestion-estudiantil/observador",
    },
    citacionesCompromisos: {
      path: "gestion-estudiantil/citaciones-compromisos",
      getHref: () => "/app/gestion-estudiantil/citaciones-compromisos",
    },
    citacionNueva: {
      path: "gestion-estudiantil/citaciones-compromisos/nueva",
      getHref: () => "/app/gestion-estudiantil/citaciones-compromisos/nueva",
    },
    compromisoNuevo: {
      path: "gestion-estudiantil/citaciones-compromisos/nuevo-compromiso",
      getHref: () => "/app/gestion-estudiantil/citaciones-compromisos/nuevo-compromiso",
    },
    compromisoDetalle: {
      path: "gestion-estudiantil/citaciones-compromisos/compromiso/$compromisoId",
      getHref: (compromisoId: number | string) =>
        `/app/gestion-estudiantil/citaciones-compromisos/compromiso/${compromisoId}`,
    },
    reconocimientos: {
      path: "gestion-estudiantil/reconocimientos",
      getHref: () => "/app/gestion-estudiantil/reconocimientos",
    },
    reconocimientoDetalle: {
      path: "gestion-estudiantil/reconocimientos/$reconocimientoId",
      getHref: (reconocimientoId: number | string) => `/app/gestion-estudiantil/reconocimientos/${reconocimientoId}`,
    },
    actividadesExtracurriculares: {
      path: "gestion-estudiantil/actividades-extracurriculares",
      getHref: () => "/app/gestion-estudiantil/actividades-extracurriculares",
    },
    actividadNueva: {
      path: "gestion-estudiantil/actividades-extracurriculares/nueva",
      getHref: () => "/app/gestion-estudiantil/actividades-extracurriculares/nueva",
    },
    actividadDetalle: {
      path: "gestion-estudiantil/actividades-extracurriculares/$actividadId",
      getHref: (actividadId: number | string) =>
        `/app/gestion-estudiantil/actividades-extracurriculares/${actividadId}`,
    },
    actividadEditar: {
      path: "gestion-estudiantil/actividades-extracurriculares/$actividadId/editar",
      getHref: (actividadId: number | string) =>
        `/app/gestion-estudiantil/actividades-extracurriculares/${actividadId}/editar`,
    },
    servicioSocialEstudiante: {
      path: "gestion-estudiantil/actividades-extracurriculares/servicio-social/$matricula",
      getHref: (matricula: number | string) =>
        `/app/gestion-estudiantil/actividades-extracurriculares/servicio-social/${matricula}`,
    },
    reintegracion: {
      path: "gestion-estudiantil/reintegracion",
      getHref: () => "/app/gestion-estudiantil/reintegracion",
    },
    reintegracionAbrir: {
      path: "gestion-estudiantil/reintegracion/abrir",
      getHref: () => "/app/gestion-estudiantil/reintegracion/abrir",
    },
    reintegracionCaso: {
      path: "gestion-estudiantil/reintegracion/caso/$casoId",
      getHref: (casoId: number | string) => `/app/gestion-estudiantil/reintegracion/caso/${casoId}`,
    },
    reintegracionConvivencia: {
      path: "gestion-estudiantil/reintegracion/caso/$casoId/convivencia",
      getHref: (casoId: number | string) => `/app/gestion-estudiantil/reintegracion/caso/${casoId}/convivencia`,
    },
    prevencionRetencion: {
      path: "gestion-estudiantil/prevencion-retencion",
      getHref: () => "/app/gestion-estudiantil/prevencion-retencion",
    },
    misReportesConsumo: {
      path: "gestion-estudiantil/prevencion-retencion/consumo/mis-reportes",
      getHref: () => "/app/gestion-estudiantil/prevencion-retencion/consumo/mis-reportes",
    },
    prevencionValorar: {
      path: "gestion-estudiantil/prevencion-retencion/valorar",
      getHref: () => "/app/gestion-estudiantil/prevencion-retencion/valorar",
    },
    prevencionPlanNuevo: {
      path: "gestion-estudiantil/prevencion-retencion/plan/nuevo",
      getHref: () => "/app/gestion-estudiantil/prevencion-retencion/plan/nuevo",
    },
    prevencionPlanEditar: {
      path: "gestion-estudiantil/prevencion-retencion/plan/$planId/editar",
      getHref: (planId: number | string) => `/app/gestion-estudiantil/prevencion-retencion/plan/${planId}/editar`,
    },
    prevencionPlanDetalle: {
      path: "gestion-estudiantil/prevencion-retencion/plan/$planId",
      getHref: (planId: number | string) => `/app/gestion-estudiantil/prevencion-retencion/plan/${planId}`,
    },
    prevencionPlanCaso: {
      path: "gestion-estudiantil/prevencion-retencion/plan/$planId/caso-convivencia",
      getHref: (planId: number | string) =>
        `/app/gestion-estudiantil/prevencion-retencion/plan/${planId}/caso-convivencia`,
    },
    prevencionValoracionDetalle: {
      path: "gestion-estudiantil/prevencion-retencion/valoracion/$valoracionId",
      getHref: (valoracionId: number | string) =>
        `/app/gestion-estudiantil/prevencion-retencion/valoracion/${valoracionId}`,
    },
    prevencionHistorial: {
      path: "gestion-estudiantil/prevencion-retencion/historial/$matricula",
      getHref: (matricula: number | string) => `/app/gestion-estudiantil/prevencion-retencion/historial/${matricula}`,
    },
    prevencionEstrategiaNueva: {
      path: "gestion-estudiantil/prevencion-retencion/estrategias/nueva",
      getHref: () => "/app/gestion-estudiantil/prevencion-retencion/estrategias/nueva",
    },
    prevencionEstrategiaEditar: {
      path: "gestion-estudiantil/prevencion-retencion/estrategias/$estrategiaId/editar",
      getHref: (estrategiaId: number | string) =>
        `/app/gestion-estudiantil/prevencion-retencion/estrategias/${estrategiaId}/editar`,
    },
    prevencionEstrategiaDetalle: {
      path: "gestion-estudiantil/prevencion-retencion/estrategias/$estrategiaId",
      getHref: (estrategiaId: number | string) => `/app/gestion-estudiantil/prevencion-retencion/estrategias/${estrategiaId}`,
    },
    prevencionCaracterizacion: {
      path: "gestion-estudiantil/prevencion-retencion/caracterizacion/$matricula",
      getHref: (matricula: number | string) =>
        `/app/gestion-estudiantil/prevencion-retencion/caracterizacion/${matricula}`,
    },
    prevencionCaracterizacionEditar: {
      path: "gestion-estudiantil/prevencion-retencion/caracterizacion/$matricula/editar",
      getHref: (matricula: number | string) =>
        `/app/gestion-estudiantil/prevencion-retencion/caracterizacion/${matricula}/editar`,
    },
    prevencionHistorialAcademico: {
      path: "gestion-estudiantil/prevencion-retencion/historial-academico/$matricula",
      getHref: (matricula: number | string) =>
        `/app/gestion-estudiantil/prevencion-retencion/historial-academico/${matricula}`,
    },
    prevencionSaludMentalNuevo: {
      path: "gestion-estudiantil/prevencion-retencion/salud-mental/nuevo",
      getHref: () => "/app/gestion-estudiantil/prevencion-retencion/salud-mental/nuevo",
    },
    prevencionSenalSaludMental: {
      path: "gestion-estudiantil/prevencion-retencion/salud-mental/$senalId",
      getHref: (senalId: number | string) => `/app/gestion-estudiantil/prevencion-retencion/salud-mental/${senalId}`,
    },
    prevencionAcompNuevo: {
      path: "gestion-estudiantil/prevencion-retencion/acompanamientos/$tipo/nuevo",
      getHref: (tipo: "embarazo" | "consumo") => `/app/gestion-estudiantil/prevencion-retencion/acompanamientos/${tipo}/nuevo`,
    },
    prevencionAcompDetalle: {
      path: "gestion-estudiantil/prevencion-retencion/acompanamientos/$acompId",
      getHref: (acompId: number | string) => `/app/gestion-estudiantil/prevencion-retencion/acompanamientos/${acompId}`,
    },
    prevencionGestionAlerta: {
      path: "gestion-estudiantil/prevencion-retencion/gestion-alertas/$gestionId",
      getHref: (gestionId: number | string) => `/app/gestion-estudiantil/prevencion-retencion/gestion-alertas/${gestionId}`,
    },
    prevencionAcompEditar: {
      path: "gestion-estudiantil/prevencion-retencion/acompanamientos/$acompId/editar",
      getHref: (acompId: number | string) =>
        `/app/gestion-estudiantil/prevencion-retencion/acompanamientos/${acompId}/editar`,
    },
    observacionesSugerencias: {
      path: "gestion-estudiantil/observaciones-sugerencias",
      getHref: () => "/app/gestion-estudiantil/observaciones-sugerencias",
    },
    observadorNueva: {
      path: "gestion-estudiantil/observador/nueva",
      getHref: () => "/app/gestion-estudiantil/observador/nueva",
    },
    observadorEditar: {
      path: "gestion-estudiantil/observador/editar/$anotacionId",
      getHref: (anotacionId: number | string) => `/app/gestion-estudiantil/observador/editar/${anotacionId}`,
    },
    comunicacionesChat: {
      path: "comunicaciones/chat",
      getHref: () => "/app/comunicaciones/chat",
    },
    comunicacionesComunicadosTerritorial: {
      path: "comunicaciones/comunicados-territorial",
      getHref: () => "/app/comunicaciones/comunicados-territorial",
    },
    comunicacionesComunicados: {
      path: "comunicaciones/comunicados",
      getHref: () => "/app/comunicaciones/comunicados",
    },
    comunicacionesComunicadoDetalle: {
      path: "comunicaciones/comunicados/detalle/$id",
      getHref: (id: number | string) => `/app/comunicaciones/comunicados/detalle/${id}`,
    },
    comunicacionesComunicadoEditar: {
      path: "comunicaciones/comunicados/editar/$id",
      getHref: (id: number | string) => `/app/comunicaciones/comunicados/editar/${id}`,
    },
    comunicacionesComunicadoNuevo: {
      path: "comunicaciones/comunicados/nuevo",
      getHref: () => "/app/comunicaciones/comunicados/nuevo",
    },
    comunicacionesProcesos: {
      path: "comunicaciones/procesos",
      getHref: () => "/app/comunicaciones/procesos",
    },
    comunicacionesProcesoDetalle: {
      path: "comunicaciones/procesos/detalle/$id",
      getHref: (id: number | string) => `/app/comunicaciones/procesos/detalle/${id}`,
    },
    // M.4.PUE.3: vista del jurado de un puesto de votación.
    comunicacionesPuestoJornada: {
      path: "comunicaciones/procesos/puesto/$id",
      getHref: (id: number | string) => `/app/comunicaciones/procesos/puesto/${id}`,
    },
    comunicacionesEspacios: {
      path: "comunicaciones/espacios",
      getHref: () => "/app/comunicaciones/espacios",
    },
    comunicacionesEspacio: {
      path: "comunicaciones/espacios/detalle/$id",
      getHref: (id: string) => `/app/comunicaciones/espacios/detalle/${id}`,
    },
    comunicacionesCuestionario: {
      path: "comunicaciones/espacios/cuestionario/$actividadId",
      getHref: (actividadId: number | string) => `/app/comunicaciones/espacios/cuestionario/${actividadId}`,
    },
    comunicacionesCuestionarioIntento: {
      path: "comunicaciones/espacios/cuestionario/$actividadId/intento/$intentoId",
      getHref: (actividadId: number | string, intentoId: number | string) =>
        `/app/comunicaciones/espacios/cuestionario/${actividadId}/intento/${intentoId}`,
    },
    notificaciones: {
      path: "notificaciones",
      getHref: () => "/app/notificaciones",
    },
    notificacionesPreferencias: {
      path: "notificaciones/preferencias",
      getHref: () => "/app/notificaciones/preferencias",
    },
    // Cambios guardados sin conexión (outbox, Fase 2 offline). Fuera del menú del backend.
    pendientes: {
      path: "pendientes",
      getHref: () => "/app/pendientes",
    },
    // Día de sincronización (offline de meses, D-11). Fuera del menú del backend.
    sincronizar: {
      path: "sincronizar",
      getHref: () => "/app/sincronizar",
    },
    // "Mis dispositivos" (credencial del equipo, D-3/D-8). Fuera del menú del backend.
    miCuenta: {
      path: "mi-cuenta",
      getHref: () => "/app/mi-cuenta",
    },
    // Botones de evidencias del boletín digital (A.5.DOC.2): el permiso es del archivo, no del menú.
    evidencia: {
      path: "evidencia/$id",
      getHref: (id: number | string) => `/app/evidencia/${id}`,
    },
    // Centro de ayuda (S.8.AYU.1): de toda persona con sesión, sin depender de permisos.
    ayuda: {
      path: "ayuda",
      getHref: () => "/app/ayuda",
    },
    ayudaModulo: {
      path: "ayuda/$modulo",
      getHref: (modulo: string) => `/app/ayuda/${modulo}`,
    },
    ayudaArticulo: {
      path: "ayuda/$modulo/$articulo",
      getHref: (modulo: string, articulo: string) => `/app/ayuda/${modulo}/${articulo}`,
    },
    misDispositivos: {
      path: "mis-dispositivos",
      getHref: () => "/app/mis-dispositivos",
    },
    // Portal del acudiente (W.*): sus pantallas cuelgan de /app/portal; el estudiante lo elige la cabecera.
    portalEncuestas: {
      path: "portal/encuestas",
      getHref: () => "/app/portal/encuestas",
    },
    portalEncuestaResponder: {
      path: "portal/encuestas/responder/$id",
      getHref: (id: number | string) => `/app/portal/encuestas/responder/${id}`,
    },
    portalPrematricula: {
      path: "portal/prematricula",
      getHref: () => "/app/portal/prematricula",
    },
    // Portal › Matrícula (W.6 y W.7): Postulación a especialidades y Constancia de estudio.
    portalPostulacion: {
      path: "portal/postulacion",
      getHref: () => "/app/portal/postulacion",
    },
    portalConstancia: {
      path: "portal/constancia",
      getHref: () => "/app/portal/constancia",
    },
    // Portal › Académico (W.1 a W.4): Agenda, Asistencia, Horario e Informes de período.
    portalAgenda: {
      path: "portal/agenda",
      getHref: () => "/app/portal/agenda",
    },
    portalAsistencia: {
      path: "portal/asistencia",
      getHref: () => "/app/portal/asistencia",
    },
    portalHorario: {
      path: "portal/horario",
      getHref: () => "/app/portal/horario",
    },
    portalInformes: {
      path: "portal/informes-de-periodo",
      getHref: () => "/app/portal/informes-de-periodo",
    },
    portalInformesPerfil: {
      path: "portal/informes-de-periodo/perfil",
      getHref: () => "/app/portal/informes-de-periodo/perfil",
    },
    // Portal › Seguimiento (W.8 a W.14): Anotaciones, Observaciones, Citaciones, Compromisos, Procesos, Plan y Actividades.
    portalAnotaciones: {
      path: "portal/anotaciones",
      getHref: () => "/app/portal/anotaciones",
    },
    portalObservaciones: {
      path: "portal/observaciones",
      getHref: () => "/app/portal/observaciones",
    },
    portalCitaciones: {
      path: "portal/citaciones",
      getHref: () => "/app/portal/citaciones",
    },
    portalCompromisos: {
      path: "portal/compromisos",
      getHref: () => "/app/portal/compromisos",
    },
    portalProcesos: {
      path: "portal/procesos-disciplinarios",
      getHref: () => "/app/portal/procesos-disciplinarios",
    },
    portalPlan: {
      path: "portal/plan-de-acompanamiento",
      getHref: () => "/app/portal/plan-de-acompanamiento",
    },
    portalActividades: {
      path: "portal/actividades-y-servicio-social",
      getHref: () => "/app/portal/actividades-y-servicio-social",
    },
    portalFamilia: {
      path: "portal/familia-y-vivienda",
      getHref: () => "/app/portal/familia-y-vivienda",
    },
    // Portal › Comunicaciones (W.16, W.17, M.4): Comunicados, Mensajes y Mis procesos del acudiente y del estudiante.
    portalComunicados: {
      path: "portal/comunicados",
      getHref: () => "/app/portal/comunicados",
    },
    portalMensajes: {
      path: "portal/mensajes",
      getHref: () => "/app/portal/mensajes",
    },
    portalMisProcesos: {
      path: "portal/mis-procesos",
      getHref: () => "/app/portal/mis-procesos",
    },
    // Encuesta anónima de Evaluación del Desempeño (D.7.ENC.4, etapa 2): se llega por el aviso de la campana.
    portalEncuesta: {
      path: "portal/encuestas/$id",
      getHref: (id: number | string) => `/app/portal/encuestas/${id}`,
    },
    // Destino del guard de `/app`; lleva `?desde=<ruta pedida>`.
    sinAcceso: {
      path: "sin-acceso",
      getHref: () => "/app/sin-acceso",
    },
    moduloNoDisponible: {
      path: "modulo-no-disponible",
      getHref: () => "/app/modulo-no-disponible",
    },
  },
} as const
