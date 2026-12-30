import type { AnotacionRow, CodigoAnotacion } from "@/features/gestion-estudiantil/observador/api/types"

/** La mediación junta a dos o más solo al registrar: al modificar, la anotación es de un estudiante. */
export const faltanParaMediacion = (mediacion: boolean, estudiantes: number, editar: boolean) =>
  !editar && mediacion && estudiantes < 2

/** El catálogo solo trae códigos habilitados: al modificar, el de la anotación se agrega aunque ya no lo esté. */
export function conCodigoActual(codigos: CodigoAnotacion[], a: AnotacionRow | undefined): CodigoAnotacion[] {
  if (!a || codigos.some((c) => c.id === a.fk_tcomportamiento)) return codigos
  return [
    ...codigos,
    {
      id: a.fk_tcomportamiento,
      codigo: a.codigo,
      descripcion: a.descripcion,
      fk_tlv_tipo: a.fk_tlv_tipo,
      tipo_nombre: a.tipo_nombre,
      fk_tlv_situacion: a.fk_tlv_situacion,
      situacion_codigo: null,
      situacion_nombre: a.situacion_nombre,
      tipo_codigo: a.tipo_codigo,
    },
  ]
}
