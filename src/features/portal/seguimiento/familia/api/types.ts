import type {
  CaracterizacionDetalle,
  EstadoCaracterizacion,
  OpcionListaCaracterizacion,
  TrayectoriaCalculada,
} from "@/features/gestion-estudiantil/prevencion/api/types"

export type OpcionFamilia = Pick<OpcionListaCaracterizacion, "lista" | "id" | "valor" | "nombre" | "orden">

/** `GET /portal/seguimiento/familia`: el detalle de funcionario sin `establecimiento`, sensibles ni documento. */
export interface DatosFamilia
  extends Pick<
    CaracterizacionDetalle,
    | "fk_tmatricula"
    | "existe"
    | "id"
    | "anio"
    | "estado_nombre"
    | "fecha_confirmacion"
    | "confirmada_por"
    | "actualizada_en"
    | "copiada_de_anio"
    | "puede_modificar"
    | "matricula"
    | "hogar"
    | "vivienda"
    | "socioeconomica"
    | "situacion"
    | "estrategias_requeridas"
  > {
  estado: EstadoCaracterizacion
  estudiante: { nombre: string; grado_grupo: string }
  trayectoria: {
    declarada: CaracterizacionDetalle["trayectoria"]["declarada"]
    calculada: Pick<TrayectoriaCalculada, "repitente" | "matricula_anio_anterior">
  }
}
