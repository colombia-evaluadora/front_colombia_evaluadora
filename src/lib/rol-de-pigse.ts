const NOMBRES = new Set(["Administrador territorial", "Supervisor territorial"])

/** Se administran en PIGSE: aquí el servidor los conserva solo para que PIGSE lea los datos conectados. */
export const esRolDePigse = (nombre: string) => NOMBRES.has(nombre)
