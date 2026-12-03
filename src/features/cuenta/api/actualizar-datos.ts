import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { postMultipart } from "@/lib/files"

import { camelizar } from "@/features/coverage/matricula-complementaria/api/convocatorias"
import { actualizacionKeys } from "@/features/coverage/actualizacion-datos/api/actualizacion"

// Mi cuenta › Actualizar mis datos (W.18.DAT.2; Sección 2.19 y 13.5, Reglas 43 y 69): lo que el acudiente o el
// estudiante puede actualizar según la ventana y la Configuración del establecimiento (C.6.CFG.1), y la solicitud
// de corrección de datos de identidad. El envío de la solicitud está en el SSO (pendientes-back, tarea 30); la
// lectura y el guardado del portal están pendientes en el back (tarea 30, «Mi cuenta»).

const BASE = "/portal/actualizacion-datos"

export type PerfilPortal = "ACUDIENTE" | "ESTUDIANTE"
export type TipoCampoPortal = "TEXTO" | "TELEFONO" | "LISTA" | "FECHA"

export interface OpcionPortal {
  value: string
  label: string
}

/** Un campo que el perfil puede actualizar (marcado para él en la Configuración). */
export interface CampoPortal {
  codigo: string
  nombre: string
  /** «Domicilio del estudiante (2.3)». */
  bloque: string
  tipo: TipoCampoPortal
  valor: string
  /** Solo en `LISTA` (ubicación, municipio). */
  opciones: OpcionPortal[] | null
}

/** Dato de identidad del estudiante: no se actualiza, se pide su corrección (Regla 43). */
export interface DatoIdentidad {
  /** TIPO_DOCUMENTO, IDENTIFICACION, PRIMER_NOMBRE… (los del POST de solicitudes). */
  campo: string
  nombre: string
  tipo: TipoCampoPortal
  valor: string
  opciones: OpcionPortal[] | null
  /** Con una solicitud Pendiente de ese dato: el valor pedido (no se puede pedir otra). */
  solicitudPendiente: string | null
}

export interface EstudiantePortal {
  matricula: number
  nombre: string
  /** Grupo, como en el prototipo: «6°A». */
  grupo: string
  /** Los datos del estudiante que el perfil puede actualizar (domicilio y teléfono del estudiante). */
  campos: CampoPortal[]
  identidad: DatoIdentidad[]
}

/** Los datos propios del acudiente (domicilio, teléfono, información laboral), una vez para todos sus estudiantes. */
export interface AcudientePortal {
  nombre: string
  campos: CampoPortal[]
}

export interface PortalActualizacion {
  perfil: PerfilPortal
  /** La ventana está abierta hoy (interruptor encendido y dentro de las fechas). */
  abierta: boolean
  fechaInicio: string | null
  fechaCierre: string | null
  /** Solo con perfil acudiente. */
  acudiente: AcudientePortal | null
  /** El acudiente ve a cada estudiante a su cargo; el estudiante, a sí mismo. */
  estudiantes: EstudiantePortal[]
}

const all = ["portal-actualizacion-datos"] as const
export const portalActualizacionKeys = { all }

/** `null` si el usuario no es acudiente ni estudiante (la pestaña no se muestra). */
export function usePortalActualizacionQuery() {
  return useQuery({
    queryKey: portalActualizacionKeys.all,
    queryFn: async () => camelizar<PortalActualizacion>(await evalCol.getRow(BASE)),
    retry: false,
  })
}

export function useGuardarDatosPortal() {
  const queryClient = useQueryClient()
  return useMutation({
    // `matricula: null` = los datos del acudiente; con matrícula, los de ese estudiante.
    mutationFn: (v: { matricula: number | null; campos: { codigo: string; valor: string }[] }) =>
      evalCol.putRow(BASE, { MATRICULA: v.matricula, CAMPOS: v.campos.map((c) => ({ CODIGO: c.codigo, VALOR: c.valor })) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: portalActualizacionKeys.all }),
  })
}

export function useSolicitarCorreccion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (v: { matricula: number; campo: string; valor: string; motivo: string; soporte: File }) =>
      postMultipart(
        `/eval-col${BASE}/solicitudes`,
        { MATRICULA: v.matricula, CAMPO: v.campo, VALOR: v.valor, MOTIVO: v.motivo },
        { SOPORTE: v.soporte },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portalActualizacionKeys.all })
      // La solicitud aparece en Cobertura › Actualización de datos › Solicitudes de corrección.
      queryClient.invalidateQueries({ queryKey: actualizacionKeys.solicitudes })
    },
  })
}
