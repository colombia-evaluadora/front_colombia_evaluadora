/** Lo que la entidad territorial decide sobre los cupos (Cobertura Educativa, Sección 3.10) se atiende en PIGSE. */
const TARJETAS_DE_PIGSE: readonly string[] = ["CO_PROYECCIONES_CUPO", "CO_SOLICITUDES_RETIRO", "CO_DEMANDA_NO_ATENDIDA"]

export function sinTarjetasDePigse<T extends { codigo: string }>(tarjetas: T[]): T[] {
  return tarjetas.filter(({ codigo }) => !TARJETAS_DE_PIGSE.includes(codigo))
}
