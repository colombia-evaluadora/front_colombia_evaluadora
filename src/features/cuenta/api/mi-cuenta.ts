import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { camelizar } from "@/features/coverage/matricula-complementaria/api/convocatorias"

// Mi cuenta › Mis datos (S.8.CTA.1, S.8.CTA.1e–1g, W.18.DAT.1, W.18.DAT.2a; sso V579.6).

const BASE = "/usuarios/mi-cuenta"

/** Autorización que el funcionario dio a un establecimiento (S.8.CTA.1e). */
export interface AutorizacionEstablecimientoCuenta {
  establecimiento: string
  /** yyyy-MM-ddTHH:mm */
  autorizoEl: string
}

export interface ContactoCuenta {
  telefono: string
  direccion: string
  /** Solo el sector Oficial pide la dirección (Regla 93). */
  conDireccion: boolean
}

export interface MiCuenta {
  nombre: string
  /** «CC 79111222». */
  documento: string | null
  /** «Funcionario · IE Central (Responsable de enseñanza)», «Acudiente · Ana Ruiz Gómez y Tomás Ruiz Gómez». */
  perfiles: string[]
  correo: string
  /** Correo nuevo que espera la confirmación del enlace (W.18.DAT.2a). */
  correoPendiente: string | null
  /** Solo el funcionario tiene datos de contacto (S.8.CTA.1f). */
  contacto: ContactoCuenta | null
  autorizaciones: AutorizacionEstablecimientoCuenta[]
}

const all = ["mi-cuenta"] as const
export const miCuentaKeys = { all }

export function useMiCuentaQuery({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: miCuentaKeys.all,
    queryFn: async () => camelizar<MiCuenta>(await evalCol.getRow(BASE)),
    retry: false,
    enabled,
  })
}

export function useGuardarContacto() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (v: { telefono: string; direccion: string }) =>
      evalCol.putRow(`${BASE}/contacto`, { TELEFONO: v.telefono, DIRECCION: v.direccion }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: miCuentaKeys.all }),
  })
}
