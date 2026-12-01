/** Los cuatro plazos de inclusión, en días hábiles (G.10.INC.1 y G.10.INC.2). */
export interface PlazosInclusion {
  diasAvisoPiar: number
  diasAtencionEscalado: number
  diasHistoriaSinActualizar: number
  diasConfirmarRecepcion: number
}

/** `GET /configuracion/parametros-inclusion` (V740.4-5), columna `datos`. `ajustado: false` = hereda de la entidad. */
export interface ParametrosInclusion extends PlazosInclusion {
  establecimiento: number
  ajustado: boolean
  predeterminados: PlazosInclusion
  puedeEditar: boolean
}

/** `GET /configuracion/parametros-inclusion/territorial`: predeterminados de la entidad territorial. */
export interface ParametrosInclusionTerritorial extends PlazosInclusion {
  puedeEditar: boolean
}
