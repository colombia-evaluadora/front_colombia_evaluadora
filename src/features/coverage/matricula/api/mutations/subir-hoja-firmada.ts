import { useMutation, useQueryClient } from "@tanstack/react-query"

import { postMultipart } from "@/lib/files"
import { runOrQueue } from "@/lib/offline/outbox/engine"
import { registerOutboxHandler } from "@/lib/offline/outbox/registry"
import { invalidarMatriculas, matriculaKeys } from "@/features/coverage/matricula/api/query-keys"

// Hoja de matrícula firmada (bloque 2.14): un archivo; reemplaza la anterior.
// Pendiente en el back (docs/matricula/pendientes-back.md, tarea 8).
// Fase 2 offline: se encola con el archivo cifrado; reemplaza la anterior, así el reintento es seguro.
registerOutboxHandler<{ matriculaId: string; archivo: string; nombre: string }>({
  kind: "matricula.hoja-firmada",
  version: 1,
  entityKey: (p) => `matricula:${p.matriculaId}:hoja-firmada`,
  coalesce: (_prev, next) => next,
  send: async (p, ctx) =>
    postMultipart(`/eval-col/cobertura-academica/matricula/${p.matriculaId}/hoja-firmada`, {}, { ARCHIVO: await ctx.getFile(p.archivo) }),
  invalidates: () => [matriculaKeys.all],
  describe: (p) => ({ titulo: "Hoja de matrícula firmada", detalle: p.nombre, ruta: "/app/cobertura/matricula" }),
})

async function subirHojaFirmada({ matriculaId, archivo }: { matriculaId: string; archivo: File }) {
  const r = await runOrQueue("matricula.hoja-firmada", { matriculaId, archivo: "hoja", nombre: archivo.name }, { files: { hoja: archivo } })
  return { queued: r.queued }
}

export function useSubirHojaFirmada() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: subirHojaFirmada,
    networkMode: "always",
    onSuccess: () => invalidarMatriculas(queryClient),
  })
}
