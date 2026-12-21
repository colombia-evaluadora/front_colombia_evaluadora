import { sinHoraEnFechas } from "@/features/evaluacion-desempeno/api/fechas"
import { evalCol as base } from "@/lib/eval-col-client"

/** Cliente `eval-col` del módulo: el mismo contrato, con los DATE ya como `AAAA-MM-DD`. */
export const evalCol: typeof base = {
  ...base,
  getRows: async <T>(...a: Parameters<typeof base.getRows>) => sinHoraEnFechas(await base.getRows<T>(...a)),
  getRow: async <T>(...a: Parameters<typeof base.getRow>) => sinHoraEnFechas(await base.getRow<T>(...a)),
  postRow: async <T>(...a: Parameters<typeof base.postRow>) => sinHoraEnFechas(await base.postRow<T>(...a)),
  postRows: async <T>(...a: Parameters<typeof base.postRows>) => sinHoraEnFechas(await base.postRows<T>(...a)),
  postWriteRows: async <T>(...a: Parameters<typeof base.postWriteRows>) => sinHoraEnFechas(await base.postWriteRows<T>(...a)),
  patchRow: async <T>(...a: Parameters<typeof base.patchRow>) => sinHoraEnFechas(await base.patchRow<T>(...a)),
  putRow: async <T>(...a: Parameters<typeof base.putRow>) => sinHoraEnFechas(await base.putRow<T>(...a)),
}
