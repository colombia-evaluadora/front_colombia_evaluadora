import type {
  AusenciaPorInformar,
  RegistroAsistenciaFila,
} from "@/features/portal/academico/api/types"
import { fechaCompleta, fechaDiaMes } from "@/features/portal/academico/utils/fechas"

export const ASISTENCIA_DIARIA = "Asistencia diaria"
export const MAX_EXCUSA_MB = 10
export const TIPOS_EXCUSA = ["application/pdf", "image/jpeg", "image/png"]

export interface ResumenAsignatura {
  asignatura: string
  fallas: number
  justificadas: number
  retrasos: number
}

export interface ResumenAsistencia {
  fallas: number
  fallasJustificadas: number
  retrasos: number
  retrasosJustificados: number
  asignaturasConFallas: number
  /** Solo asignaturas con algo, en el orden en que aparecen (la más reciente primero) y con más fallas arriba. */
  porAsignatura: ResumenAsignatura[]
}

export function resumirAsistencia(filas: RegistroAsistenciaFila[]): ResumenAsistencia {
  const porAsignatura = new Map<string, ResumenAsignatura>()
  const resumen: ResumenAsistencia = {
    fallas: 0,
    fallasJustificadas: 0,
    retrasos: 0,
    retrasosJustificados: 0,
    asignaturasConFallas: 0,
    porAsignatura: [],
  }
  for (const f of filas) {
    const falla = f.registro === "FALLA"
    if (falla) resumen.fallas += 1
    else resumen.retrasos += 1
    if (f.justificada) {
      if (falla) resumen.fallasJustificadas += 1
      else resumen.retrasosJustificados += 1
    }
    if (f.asignatura == null) continue
    const fila = porAsignatura.get(f.asignatura) ?? {
      asignatura: f.asignatura,
      fallas: 0,
      justificadas: 0,
      retrasos: 0,
    }
    if (falla) {
      fila.fallas += 1
      if (f.justificada) fila.justificadas += 1
    } else fila.retrasos += 1
    porAsignatura.set(f.asignatura, fila)
  }
  resumen.porAsignatura = [...porAsignatura.values()].sort((a, b) => b.fallas - a.fallas)
  resumen.asignaturasConFallas = resumen.porAsignatura.filter((a) => a.fallas > 0).length
  return resumen
}

/** «1 justificada», «3 justificadas» o «Ninguna justificada» (femenino para fallas, masculino para retrasos). */
export function textoJustificadas(cantidad: number, genero: "f" | "m") {
  const [uno, ninguno] = genero === "f" ? ["justificada", "Ninguna"] : ["justificado", "Ninguno"]
  if (cantidad === 0) return `${ninguno} ${uno}`
  return cantidad === 1 ? `1 ${uno}` : `${cantidad} ${uno}s`
}

export const claveAusencia = (a: Pick<AusenciaPorInformar, "fecha" | "asignaturaId">) =>
  `${a.fecha}|${a.asignaturaId ?? ""}`

/** Opciones del select «Ausencia»: «22/04/2027 · Inglés · Falla». */
export function opcionesAusencia(ausencias: AusenciaPorInformar[]) {
  return ausencias.map((a) => ({
    value: claveAusencia(a),
    label: `${fechaCompleta(a.fecha)} · ${a.asignatura ?? ASISTENCIA_DIARIA} · Falla`,
  }))
}

export const ayudaLimite = (a: AusenciaPorInformar | undefined) =>
  a?.fechaLimite ? `Puede informarla hasta el ${fechaDiaMes(a.fechaLimite)}.` : undefined

export interface AvisoBorrador {
  ausencia: string
  explicacion: string
  excusa: File | null
}

export type ErroresAviso = Partial<Record<keyof AvisoBorrador, string>>

/** La Guía gana sobre el `*` del prototipo: basta una explicación de 5 a 200 caracteres o una excusa. */
export function validarAviso({ ausencia, explicacion, excusa }: AvisoBorrador): ErroresAviso {
  const errores: ErroresAviso = {}
  const texto = explicacion.trim()
  if (!ausencia) errores.ausencia = "Seleccione la ausencia."
  if (texto.length > 200) errores.explicacion = "La explicación admite hasta 200 caracteres."
  else if (texto.length === 0 && !excusa) errores.explicacion = "Escriba una explicación o cargue una excusa."
  else if (texto.length > 0 && texto.length < 5)
    errores.explicacion = "La explicación debe tener al menos 5 caracteres."
  if (excusa) {
    if (!TIPOS_EXCUSA.includes(excusa.type)) errores.excusa = "La excusa debe ser un PDF, JPG o PNG."
    else if (excusa.size > MAX_EXCUSA_MB * 1024 * 1024)
      errores.excusa = `La excusa no puede superar ${MAX_EXCUSA_MB} MB.`
  }
  return errores
}
