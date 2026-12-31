import type { ComunicacionCargos } from "@/features/portal/seguimiento/procesos/api/types"
import { ArchivoDelProceso } from "@/features/portal/seguimiento/procesos/components/archivo-proceso"
import { ConfirmarRecibido } from "@/features/portal/seguimiento/procesos/components/confirmar-recibido"
import { fechaOGuion } from "@/features/portal/seguimiento/utils/fechas"

export function BloqueCargos({ cargos, matriculaId }: { cargos: ComunicacionCargos; matriculaId: number }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">
          Cargos{cargos.comunicadoEl ? ` · comunicados el ${fechaOGuion(cargos.comunicadoEl)}` : ""}
        </h3>
        <ConfirmarRecibido
          matriculaId={matriculaId}
          recibo={cargos}
          titulo="Confirmar recibido de los cargos"
          efecto="Confirma que recibió la comunicación de los cargos. Esta acción no se puede deshacer."
        />
      </div>
      <ol className="flex flex-col gap-4">
        {cargos.items.map((c) => (
          <li key={c.orden} className="flex flex-col gap-1 text-sm">
            <p className="font-medium">
              {c.orden}. {[c.codigo, c.nombre].filter(Boolean).join(" ")} · {c.gravedad}
              {c.norma ? ` · ${c.norma}` : ""}
            </p>
            <p className="whitespace-pre-line [overflow-wrap:anywhere]">{c.descripcion}</p>
            {c.pruebas.length > 0 ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>Pruebas:</span>
                {c.pruebas.map((p, i) => (
                  <span key={`${p.archivo?.archivoId ?? "sin-archivo"}-${i}`} className="flex flex-wrap items-center gap-1">
                    {p.descripcion}
                    {p.archivo ? <ArchivoDelProceso archivo={p.archivo} /> : null}
                  </span>
                ))}
              </div>
            ) : null}
          </li>
        ))}
      </ol>
      {cargos.pruebas.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span>Pruebas de la apertura:</span>
          {cargos.pruebas.map((p, i) => (
            <span key={`${p.archivo?.archivoId ?? "sin-archivo"}-${i}`} className="flex flex-wrap items-center gap-1">
              {p.descripcion}
              {p.archivo ? <ArchivoDelProceso archivo={p.archivo} /> : null}
            </span>
          ))}
        </div>
      ) : null}
      {cargos.plazoDescargos ? (
        <p className="text-sm">
          Plazo para descargos: {fechaOGuion(cargos.plazoDescargos)}. Su estudiante puede presentar descargos y
          pruebas, y asistir con usted a la diligencia.
        </p>
      ) : null}
    </div>
  )
}
