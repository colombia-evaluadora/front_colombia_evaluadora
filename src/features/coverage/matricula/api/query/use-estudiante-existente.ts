import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { matriculaKeys } from "@/features/coverage/matricula/api/query-keys"

// Estudiante ya registrado al digitar el documento en el alta (Reglas 3 y 8).
// Pendiente en el back (docs/matricula/pendientes-back.md, tarea 9).

export interface EstudianteExistente {
  firstName: string
  secondName: string
  lastName: string
  secondLastName: string
  /** yyyy-MM-dd */
  birthDate: string
  gender: string
  /** Ya enmascarados por el back (Guía UX §5): «a***@g***.com», «******4321». */
  correoEnmascarado: string
  telefonoEnmascarado: string
  /** Acudiente de su última matrícula, para confirmar que es el estudiante correcto. */
  ultimoAcudiente: {
    parentesco: string
    nombre: string
    correoEnmascarado: string
    telefonoEnmascarado: string
    /** Para precargarlo en el formulario; vacíos si el back aún no los manda. */
    parentescoId: string
    tipoDocumentoId: string
    documento: string
  } | null
  /** Código del tipo de documento (TI, RC…). */
  tipoDocumento: string
  /** Viene de un traslado (AGR.2): matrícula Retirada por traslado en otro establecimiento en el período. */
  traslado: { institucion: string; gradoValor: string; gradoNombre: string; periodo: string } | null
  /** Caso de reintegración abierto en un establecimiento donde quien consulta tiene asignación (Regla 14). */
  casoReintegracion: { estado: string; reingresoAprobado: boolean } | null
}

interface Row {
  primer_nombre: string
  segundo_nombre: string | null
  primer_apellido: string
  segundo_apellido: string | null
  fecha_nacimiento: string | null
  correo_enmascarado: string | null
  telefono_enmascarado: string | null
  ultimo_acudiente_parentesco: string | null
  ultimo_acudiente_nombre: string | null
  ultimo_acudiente_correo_enmascarado?: string | null
  ultimo_acudiente_telefono_enmascarado?: string | null
  ultimo_acudiente_fk_tlv_parentesco?: number | null
  ultimo_acudiente_fk_tlv_tipo_documento?: number | null
  ultimo_acudiente_documento?: string | null
  tipo_documento?: string | null
  traslado_institucion?: string | null
  traslado_grado_valor?: number | null
  traslado_grado_nombre?: string | null
  traslado_periodo?: string | null
  fk_tlv_genero?: number | null
  caso_reintegracion?: string | null
  caso_reingreso_aprobado?: boolean | null
}

function useDebounced(valor: string, ms = 600) {
  const [debounced, setDebounced] = useState(valor)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(valor), ms)
    return () => clearTimeout(id)
  }, [valor, ms])
  return debounced
}

/** Se identifica por el número, sin importar el tipo (Regla 3). `null` si no existe. */
export function useEstudianteExistenteQuery(documento: string) {
  const doc = useDebounced(documento.trim())
  const { data } = useQuery({
    queryKey: matriculaKeys.estudianteExistente(doc),
    queryFn: async (): Promise<EstudianteExistente | null> => {
      const rows = await evalCol.getRows<Row>(
        `/cobertura-academica/matricula/estudiante-existente?DOCUMENTO=${encodeURIComponent(doc)}`,
      )
      const r = rows[0]
      if (!r) return null
      return {
        firstName: r.primer_nombre,
        secondName: r.segundo_nombre ?? "",
        lastName: r.primer_apellido,
        secondLastName: r.segundo_apellido ?? "",
        // El back la manda como timestamp («2022-03-14T00:00:00.000Z»).
        birthDate: r.fecha_nacimiento?.slice(0, 10) ?? "",
        gender: r.fk_tlv_genero != null ? String(r.fk_tlv_genero) : "",
        correoEnmascarado: r.correo_enmascarado ?? "",
        telefonoEnmascarado: r.telefono_enmascarado ?? "",
        ultimoAcudiente: r.ultimo_acudiente_nombre
          ? {
              parentesco: r.ultimo_acudiente_parentesco ?? "",
              nombre: r.ultimo_acudiente_nombre,
              correoEnmascarado: r.ultimo_acudiente_correo_enmascarado ?? "",
              telefonoEnmascarado: r.ultimo_acudiente_telefono_enmascarado ?? "",
              parentescoId: r.ultimo_acudiente_fk_tlv_parentesco != null ? String(r.ultimo_acudiente_fk_tlv_parentesco) : "",
              tipoDocumentoId: r.ultimo_acudiente_fk_tlv_tipo_documento != null ? String(r.ultimo_acudiente_fk_tlv_tipo_documento) : "",
              documento: r.ultimo_acudiente_documento ?? "",
            }
          : null,
        tipoDocumento: r.tipo_documento ?? "",
        traslado: r.traslado_institucion
          ? {
              institucion: r.traslado_institucion,
              gradoValor: String(r.traslado_grado_valor ?? ""),
              gradoNombre: r.traslado_grado_nombre ?? "",
              periodo: r.traslado_periodo ?? "",
            }
          : null,
        casoReintegracion: r.caso_reintegracion
          ? { estado: r.caso_reintegracion, reingresoAprobado: r.caso_reingreso_aprobado === true }
          : null,
      }
    },
    enabled: doc.length >= 5,
    staleTime: 60_000,
  })
  // Mientras se espera la última tecla, el resultado es del documento anterior: no se entrega.
  return { data: doc === documento.trim() ? data : undefined }
}
