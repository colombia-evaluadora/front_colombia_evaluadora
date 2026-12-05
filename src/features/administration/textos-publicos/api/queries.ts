import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import type { Resultado, TextoPublico, VersionTexto } from "@/features/administration/textos-publicos/api/types"

/**
 * Contrato propuesto para el back (aún no existe; hoy responde MSW): `{ rows: [{ resultado }] }`, como Conservación
 * de datos. 400 validación, 404 inexistente, 409 si ya hay un borrador del texto.
 */
export const TEXTOS_BASE = "/textos-publicos"

const all = ["textos-publicos"] as const
export const textosKeys = {
  all,
  versiones: (texto: TextoPublico) => [...all, texto, "versiones"] as const,
  version: (id: number | "none") => [...all, "version", id] as const,
} as const

/** Historial de un texto, de la versión más nueva a la más vieja. */
export function useVersionesQuery(texto: TextoPublico) {
  return useQuery({
    queryKey: textosKeys.versiones(texto),
    queryFn: async () => {
      const [row] = await evalCol.getRows<Resultado<VersionTexto[]>>(`${TEXTOS_BASE}/${texto}/versiones`)
      return row?.resultado ?? []
    },
  })
}

export function useVersionQuery(id: number | null) {
  return useQuery({
    queryKey: textosKeys.version(id ?? "none"),
    queryFn: async () => (await evalCol.getRow<Resultado<VersionTexto>>(`${TEXTOS_BASE}/versiones/${id}`)).resultado,
    enabled: id != null,
  })
}

function useTextosMutation<TVars, TData>(
  mutationFn: (vars: TVars) => Promise<TData>,
  mutationConfig?: MutationConfig<(vars: TVars) => Promise<TData>>,
) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    ...rest,
    mutationFn: mutationFn as (vars: TVars) => Promise<Awaited<TData>>,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: textosKeys.all })
      onSuccess?.(...args)
    },
  })
}

export interface SaveBorradorVariables {
  texto: TextoPublico
  /** Presente = modificar ese borrador. */
  id?: number
  resumen: string
  contenido: string
}

/** Crea o modifica el borrador del texto (a lo sumo uno a la vez). */
async function saveBorrador({ texto, id, resumen, contenido }: SaveBorradorVariables) {
  const body = { RESUMEN: resumen, CONTENIDO: contenido }
  const row =
    id == null
      ? await evalCol.postRow<Resultado<VersionTexto>>(`${TEXTOS_BASE}/${texto}/versiones`, body)
      : await evalCol.putRow<Resultado<VersionTexto>>(`${TEXTOS_BASE}/versiones/${id}`, body)
  return row.resultado
}

export function useSaveBorrador({ mutationConfig }: { mutationConfig?: MutationConfig<typeof saveBorrador> } = {}) {
  return useTextosMutation(saveBorrador, mutationConfig)
}

/** Publica un borrador: desde «Vigente desde» (hoy o futura) es la vigente y la anterior pasa a Anterior. */
async function publicar({
  id,
  vigenteDesde,
  requiereAceptacion,
}: {
  id: number
  vigenteDesde: string
  requiereAceptacion: boolean
}) {
  const row = await evalCol.putRow<Resultado<VersionTexto>>(`${TEXTOS_BASE}/versiones/${id}/publicar`, {
    VIGENTE_DESDE: vigenteDesde,
    REQUIERE_ACEPTACION: requiereAceptacion,
  })
  return row.resultado
}

export function usePublicarVersion({ mutationConfig }: { mutationConfig?: MutationConfig<typeof publicar> } = {}) {
  return useTextosMutation(publicar, mutationConfig)
}
