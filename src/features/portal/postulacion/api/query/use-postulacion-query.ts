import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import { conParametros, dia } from "@/features/portal/academico/api/query/consulta"
import { postulacionKeys } from "@/features/portal/postulacion/api/query-keys"
import type {
  EstadoConvocatoria,
  EstadoPostulacion,
  FichaEspecialidad,
  FormaConvocatoria,
  Postulacion,
  RegistradaPor,
} from "@/features/portal/postulacion/api/types"

export const POSTULACION_BASE = "/portal/matricula/postulacion"

interface OpcionJson {
  orden: number
  receptor: string | null
  es_adscripcion: boolean | null
  sede: string | null
  jornada: string | null
  grado: string | null
  especialidad: string | null
  cupo_id: number
}

interface PostulacionJson {
  anio: number
  grado: string | null
  grupo: string | null
  jornada: string | null
  establecimiento: string | null
  convocatoria: {
    id: number
    receptor: string | null
    forma: FormaConvocatoria
    estado: EstadoConvocatoria
    inicio: string
    cierre: string
    publicacion: string | null
    limite_matricula: string
    lista_espera: boolean | null
  } | null
  postulacion: {
    id: number
    numero: string
    estado: EstadoPostulacion
    registrada_por: RegistradaPor
    registro: string
    resultado_publicado: boolean | null
    posicion: number | null
    limite_matricula: string | null
    motivo_anulacion: string | null
    opcion: OpcionJson
  } | null
  puede_postular: boolean | null
  puede_modificar: boolean | null
  puede_anular: boolean | null
  opciones: {
    especialidad_principal_id: number | null
    convocatorias: Array<{
      id: number
      receptor_id: number
      receptor: string | null
      cierre_postulacion: string
      limite_matricula: string
      especialidades: Array<{ id: number; nombre: string; ficha: Partial<FichaEspecialidad> | null }>
      cupos: Array<{
        id: number
        label: string
        especialidad_id: number
        cupo: number
        disponibles: number
        en_espera: number
      }>
    }>
  } | null
}

const diaOpcional = (fecha: string | null | undefined) => (fecha ? dia(fecha) : null)

export const toPostulacion = (p: PostulacionJson): Postulacion => ({
  anio: p.anio,
  grado: p.grado ?? "",
  grupo: p.grupo ?? "",
  jornada: p.jornada ?? "",
  establecimiento: p.establecimiento ?? "",
  convocatoria: p.convocatoria
    ? {
        id: p.convocatoria.id,
        receptor: p.convocatoria.receptor ?? "",
        forma: p.convocatoria.forma,
        estado: p.convocatoria.estado,
        inicio: dia(p.convocatoria.inicio),
        cierre: dia(p.convocatoria.cierre),
        publicacion: diaOpcional(p.convocatoria.publicacion),
        limiteMatricula: dia(p.convocatoria.limite_matricula),
        listaEspera: p.convocatoria.lista_espera === true,
      }
    : null,
  postulacion: p.postulacion
    ? {
        id: p.postulacion.id,
        numero: p.postulacion.numero,
        estado: p.postulacion.estado,
        registradaPor: p.postulacion.registrada_por,
        registro: dia(p.postulacion.registro),
        resultadoPublicado: p.postulacion.resultado_publicado === true,
        posicion: p.postulacion.posicion,
        limiteMatricula: diaOpcional(p.postulacion.limite_matricula),
        motivoAnulacion: p.postulacion.motivo_anulacion ?? "",
        opcion: {
          orden: p.postulacion.opcion.orden,
          receptor: p.postulacion.opcion.receptor ?? "",
          esAdscripcion: p.postulacion.opcion.es_adscripcion === true,
          sede: p.postulacion.opcion.sede ?? "",
          jornada: p.postulacion.opcion.jornada ?? "",
          grado: p.postulacion.opcion.grado ?? "",
          especialidad: p.postulacion.opcion.especialidad ?? "",
          cupoId: p.postulacion.opcion.cupo_id,
        },
      }
    : null,
  puedePostular: p.puede_postular === true,
  puedeModificar: p.puede_modificar === true,
  puedeAnular: p.puede_anular === true,
  opciones: p.opciones
    ? {
        especialidadPrincipalId: p.opciones.especialidad_principal_id,
        convocatorias: p.opciones.convocatorias.map((c) => ({
          id: c.id,
          receptorId: c.receptor_id,
          receptor: c.receptor ?? "",
          cierre: dia(c.cierre_postulacion),
          limiteMatricula: dia(c.limite_matricula),
          especialidades: c.especialidades.map((e) => ({
            id: e.id,
            nombre: e.nombre,
            ficha: { descripcion: e.ficha?.descripcion ?? "", actividades: e.ficha?.actividades ?? "" },
          })),
          cupos: c.cupos.map((q) => ({
            id: q.id,
            label: q.label,
            especialidadId: q.especialidad_id,
            cupo: q.cupo,
            disponibles: q.disponibles,
            enEspera: q.en_espera,
          })),
        })),
      }
    : null,
})

/** La postulación a especialidades de la matrícula del estudiante elegido en la cabecera (W.6). */
export function usePostulacionQuery(matriculaId: number | null) {
  return useQuery({
    queryKey: postulacionKeys.detalle(matriculaId ?? "none"),
    queryFn: async () => {
      const [fila] = await evalCol.getRows<{ datos: PostulacionJson | null }>(
        conParametros(POSTULACION_BASE, { MATRICULA: matriculaId }),
      )
      return fila?.datos ? toPostulacion(fila.datos) : null
    },
    enabled: matriculaId != null,
  })
}

/** Motivos del diálogo Anular postulación (W.6.MOD.2). */
export function useMotivosAnulacionQuery(enabled: boolean) {
  return useQuery({
    ...selectCategoryQueryOptions("MOTIVO_ANULACION_POSTULACION"),
    select: (rows) => rows.map((r) => ({ value: String(r.pk_lista_valor), label: r.nombre })),
    enabled,
  })
}
