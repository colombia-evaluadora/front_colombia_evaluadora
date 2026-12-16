/** Un parámetro JSONB del cuerpo viaja como texto: query-service deja vacío un objeto anidado y el back no guarda nada. */
export const aJsonb = (valor: unknown): string => JSON.stringify(valor)

/** Los JSONB de respuesta pueden llegar ya objeto o como texto, según el cliente del gateway. */
export const jsonDe = <T>(valor: T | string): T => (typeof valor === "string" ? (JSON.parse(valor) as T) : valor)
