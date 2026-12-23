import { useMutation } from "@tanstack/react-query"

import { downloadReport } from "@/lib/report-client"

/** Mismo PDF que Matrícula; cada descarga es un documento emitido independiente (con su número y QR). */
export function useDescargarConstancia() {
  return useMutation({
    mutationFn: async ({ matriculaId, dirigidaA }: { matriculaId: number; dirigidaA: string }) => {
      const r = await downloadReport("matricula-constancia", {
        format: "pdf",
        filters: { IDS: [matriculaId], DIRIGIDA_A: dirigidaA, BORRADOR: "N" },
      })
      if (r.status !== "ok") throw new Error(r.message)
    },
  })
}
