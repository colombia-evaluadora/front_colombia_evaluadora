/**
 * Listas de valores de Evaluación del Desempeño (contrato, «Listas de valores nuevas»), como las serviría
 * `GET /eval-col/select/:CATEGORIA`. Las marcadas incompletas en el contrato traen solo los valores del prototipo.
 */
export const LISTAS_DESEMPENO: Record<string, [valor: string, nombre: string][]> = {
  ED_ESTADO_EVALUACION: [
    ["EN_SEGUIMIENTO", "En seguimiento"],
    ["VALORADA", "Valorada"],
    ["NOTIFICADA", "Notificada"],
    ["EN_RECURSO", "En recurso"],
    ["EN_FIRME", "En firme"],
    ["EXCLUIDA", "Excluida del ciclo"],
    ["ANULADA", "Anulada"],
  ],
  ED_ESTADO_CICLO: [
    ["PROGRAMADO", "Programado"],
    ["ABIERTO", "Abierto"],
    ["CERRADO", "Cerrado"],
  ],
  ED_TIPO_ETAPA: [
    ["PLANEACION", "Planeación"],
    ["SEGUIMIENTO", "Seguimiento"],
    ["VALORACION_INTERMEDIA", "Valoración intermedia"],
    ["VALORACION_FINAL", "Valoración final"],
    ["NOTIFICACION_RECURSOS", "Notificación y recursos"],
  ],
  ED_ESTADO_ETAPA: [
    ["PROGRAMADA", "Programada"],
    ["EN_CURSO", "En curso"],
    ["TERMINADA", "Terminada"],
  ],
  ED_TIPO_EVALUADO: [
    ["DOCENTE", "Docente"],
    ["DOCENTE_ORIENTADOR", "Docente orientador"],
    ["COORDINADOR", "Coordinador"],
    ["RECTOR", "Rector"],
  ],
  ED_TIPO_COMPETENCIA: [
    ["FUNCIONAL", "Funcional"],
    ["COMPORTAMENTAL", "Comportamental"],
  ],
  ED_AREA_GESTION: [
    ["ACADEMICA", "Académica"],
    ["ADMINISTRATIVA", "Administrativa"],
  ],
  ED_NIVEL_DESEMPENO: [
    ["SOBRESALIENTE", "Sobresaliente"],
    ["SATISFACTORIO", "Satisfactorio"],
    ["NO_SATISFACTORIO", "No satisfactorio"],
  ],
  ED_CONDICION_VINCULACION: [
    ["PROPIEDAD_CARRERA", "En propiedad y en carrera"],
    ["PERIODO_PRUEBA", "En período de prueba"],
  ],
  // Incompleta en el prototipo (solo «No cumple tres meses de servicio»); se agrega el período de prueba, que tampoco
  // se evalúa en el ciclo anual (Pedro Gómez en D.1.PAR.1).
  ED_MOTIVO_EXCLUSION: [
    ["MENOS_TRES_MESES", "No cumple tres meses de servicio"],
    ["PERIODO_PRUEBA", "En período de prueba"],
  ],
  ED_ALCANCE_APOYO: [
    ["CICLO", "Todo el ciclo"],
    ["EVALUACION", "Solo esta evaluación"],
    ["SEDE_JORNADA", "Por sede y jornada"],
  ],
  ED_TIPO_EVIDENCIA: [
    ["PLANEACION", "Planeación"],
    ["OBSERVACION_CLASE", "Observación de clase"],
    ["SEGUIMIENTO", "Seguimiento"],
    ["REGISTRO_ACADEMICO", "Planeación o registro académico"],
  ],
  ED_ESTADO_COMPROMISO: [
    ["EN_CONCERTACION", "En concertación"],
    ["CONCERTADO", "Concertado"],
    ["DEVUELTO", "Devuelto"],
  ],
  ED_ESTADO_PLAN: [
    ["EN_CONCERTACION", "En concertación"],
    ["CONCERTADO", "Concertado"],
    ["CERRADO", "Cerrado"],
  ],
  ED_ESTADO_ACCION: [
    ["PENDIENTE", "Pendiente"],
    ["EN_CURSO", "En curso"],
    ["CUMPLIDA", "Cumplida"],
    ["NO_CUMPLIDA", "No cumplida"],
  ],
  ED_TIPO_NOTIFICACION: [
    ["PERSONAL", "Personal"],
    ["ELECTRONICA", "Electrónica"],
    ["EDICTO", "Por edicto"],
  ],
  ED_TIPO_RECURSO: [
    ["REPOSICION", "Reposición"],
    ["APELACION", "Apelación"],
  ],
  ED_TIPO_SOLICITUD: [
    ["IMPEDIMENTO", "Impedimento"],
    ["RECUSACION", "Recusación"],
  ],
  // Fase 5 (D.3): decisiones y estados de los recursos y de las solicitudes sobre el evaluador.
  ED_DECISION_RECURSO: [
    ["CONFIRMA", "Confirma la evaluación"],
    ["MODIFICA", "Modifica la evaluación"],
  ],
  ED_ESTADO_RECURSO: [
    ["PRESENTADO", "Presentado"],
    ["RESUELTO", "Resuelto"],
  ],
  ED_DECISION_SOLICITUD: [
    ["ACEPTADA", "Aceptada"],
    ["RECHAZADA", "Rechazada"],
  ],
  ED_ESTADO_SOLICITUD: [
    ["PRESENTADA", "Presentada"],
    ["DECIDIDA", "Decidida"],
  ],
  ED_AGRUPAR_CONSOLIDADO: [
    ["ESTABLECIMIENTO", "Establecimiento"],
    ["SEDE", "Sede"],
    ["TIPO_EVALUADO", "Tipo de evaluado"],
    ["AREA_GESTION", "Área de gestión evaluada"],
  ],
  ED_FORMATO_EXPORTACION: [
    ["XLSX", "Excel (.xlsx)"],
    ["CSV", "CSV (.csv)"],
  ],
  // Lista general del sistema, no propia del módulo (el prototipo solo muestra A).
  CALENDARIO: [
    ["A", "A"],
    ["B", "B"],
  ],
  // Etapa 2 (Anexo A de Administración del Sistema).
  ED_RESULTADO_PAUTA: [
    ["SE_OBSERVO", "Se observó"],
    ["PARCIAL", "Se observó parcialmente"],
    ["NO_SE_OBSERVO", "No se observó"],
    ["NO_APLICA", "No aplica"],
  ],
  ED_RESPUESTA_ENCUESTA: [
    ["SIEMPRE", "Siempre"],
    ["CASI_SIEMPRE", "Casi siempre"],
    ["A_VECES", "A veces"],
    ["NUNCA", "Nunca"],
  ],
  ED_DESTINATARIO_ENCUESTA: [
    ["ESTUDIANTES", "Estudiantes de Básica secundaria y Media"],
    ["ACUDIENTES", "Acudientes de estudiantes menores"],
  ],
}
