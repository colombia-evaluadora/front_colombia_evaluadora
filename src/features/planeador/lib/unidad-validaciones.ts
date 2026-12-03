import { validarTexto } from "@/features/academic-management/commons/utils/errores-backend"
import type { UnidadInfoGeneral } from "@/features/planeador/api/mutations/update-unidad"

/**
 * Límites de la unidad: los mismos que valida el back en
 * `fn_unidad_validar_campos` / `fn_unidad_validar_contenidos_titulos`
 * (sso V492.1). Si el back cambia uno, cambialo acá también.
 */
export const UNIDAD_LIMITES = {
  nombre: 150,
  descripcion: 500,
  objetivo: 250,
  seccionTitulo: 200,
  seccionDescripcion: 500,
} as const

/** Mínimos de §4 (`fn_unidad_validar_*`): descripción y objetivos solo si se llenan. */
export const UNIDAD_MINIMOS = {
  nombre: 4,
  descripcion: 10,
  objetivo: 3,
  seccionTitulo: 4,
} as const

/**
 * Clave de cada error = id del control en el DOM, para poder enfocar el
 * primero al enviar (`enfocarPrimerError`). Las listas usan la posición.
 */
export const unidadCampoId = {
  grado: "unidad-grado",
  asignatura: "unidad-asignatura",
  nombre: "unidad-nombre",
  descripcion: "unidad-descripcion",
  calculo: "unidad-calculo",
  notaMaxima: "unidad-nota-maxima",
  objetivo: (i: number) => `unidad-objetivo-${i}`,
  seccionTitulo: (i: number) => `unidad-seccion-${i}-titulo`,
  seccionDescripcion: (i: number) => `unidad-seccion-${i}-descripcion`,
} as const

export type UnidadErrores = Record<string, string>

/**
 * Validación de "Información general" de la unidad (alta y edición). Devuelve
 * los errores indexados por id de control y en el orden visual del form, así
 * el primero es el que hay que enfocar. Los mensajes del backend
 * (`fn_unidad_validar_*`) quedan solo como respaldo.
 */
export function validarUnidadDraft(draft: UnidadInfoGeneral): UnidadErrores {
  const errores: UnidadErrores = {}
  const poner = (id: string, msg: string | undefined) => {
    if (msg) errores[id] = msg
  }

  if (draft.gradoId == null) poner(unidadCampoId.grado, "Selecciona el grado")
  if (draft.asignaturaId == null) poner(unidadCampoId.asignatura, "Selecciona la asignatura")

  poner(
    unidadCampoId.nombre,
    validarTexto(draft.nombre, { campo: "El nombre", max: UNIDAD_LIMITES.nombre, obligatorio: true, puntuacion: false, min: UNIDAD_MINIMOS.nombre }),
  )
  poner(
    unidadCampoId.descripcion,
    validarTexto(draft.descripcion, { campo: "La descripción", max: UNIDAD_LIMITES.descripcion, obligatorio: false, min: UNIDAD_MINIMOS.descripcion }),
  )

  ;(draft.objetivos ?? []).forEach((objetivo, i) => {
    poner(
      unidadCampoId.objetivo(i),
      validarTexto(objetivo, {
        campo: `El objetivo ${i + 1}`,
        max: UNIDAD_LIMITES.objetivo,
        min: UNIDAD_MINIMOS.objetivo,
        obligatorio: true,
        mensajeVacio: `El objetivo ${i + 1} está vacío: escríbelo o quítalo de la lista`,
      }),
    )
  })

  ;(draft.contenidos ?? []).forEach((seccion, i) => {
    poner(
      unidadCampoId.seccionTitulo(i),
      validarTexto(seccion.titulo, {
        campo: `El título de la sección ${i + 1}`,
        max: UNIDAD_LIMITES.seccionTitulo,
        min: UNIDAD_MINIMOS.seccionTitulo,
        obligatorio: true,
        mensajeVacio: `El título de la sección ${i + 1} está vacío: escríbelo o quita la sección`,
      }),
    )
    poner(
      unidadCampoId.seccionDescripcion(i),
      validarTexto(seccion.descripcion, {
        campo: `La descripción de la sección ${i + 1}`,
        max: UNIDAD_LIMITES.seccionDescripcion,
        obligatorio: true,
        mensajeVacio: `La descripción de la sección ${i + 1} está vacía: escríbela o quita la sección`,
      }),
    )
  })

  // Nota máxima (R34): solo aplica si la unidad trae el formato de la escala (edición).
  if (draft.formatoMaximo != null && draft.notaMaxima != null) {
    const max = draft.formatoMaximo
    if (!Number.isFinite(draft.notaMaxima) || draft.notaMaxima <= 0 || draft.notaMaxima > max) {
      errores[unidadCampoId.notaMaxima] = `La nota máxima debe ser mayor que 0 y no superar ${max}`
    }
  }

  return errores
}

/**
 * Campo al que pertenece un mensaje de error del backend (`fn_unidad_validar_*`), o `undefined`
 * si no es de un campo concreto. El duplicado R26 («El nombre ya existe en …») va a Nombre.
 */
export function campoDeErrorBackend(mensaje: string): string | undefined {
  const m = mensaje.toLowerCase()
  if (m.includes("nombre ya existe") || m.includes("el nombre")) return unidadCampoId.nombre
  if (m.includes("la descripción")) return unidadCampoId.descripcion
  if (m.includes("nota máxima")) return unidadCampoId.notaMaxima
  if (m.includes("forma de cálculo")) return unidadCampoId.calculo
  const objetivo = /objetivo número (\d+)/i.exec(mensaje)?.[1]
  if (objetivo) return unidadCampoId.objetivo(Number(objetivo) - 1)
  if (m.includes("grado")) return unidadCampoId.grado
  if (m.includes("asignatura")) return unidadCampoId.asignatura
  return undefined
}

/** Aviso de página al intentar guardar con errores (el detalle va en cada campo). */
export const UNIDAD_ERRORES_MENSAJE = "Revisa los campos marcados en rojo antes de guardar."
