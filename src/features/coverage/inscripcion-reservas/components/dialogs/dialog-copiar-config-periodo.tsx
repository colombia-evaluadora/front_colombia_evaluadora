import { useState } from "react"
import { format, parseISO } from "date-fns"

import { Button } from "@/components/ui/button"
import { MarcoOpciones } from "@/components/marco-opciones"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { CopyIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"

import { useCopiarConfigPeriodo } from "@/features/coverage/inscripcion-reservas/api/mutations/configuracion"
import { nombrePeriodo } from "@/features/coverage/inscripcion-reservas/api/query/use-configuracion-query"
import type {
  PeriodoInscripcionConfig,
  ResultadoCopia,
} from "@/features/coverage/inscripcion-reservas/api/types/configuracion"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"

const MODO = { MANUAL: "Manual", AUTOMATICA: "Automática" } as const

/** Copiar configuración de un período a otros períodos en Inscripciones. */
export function CopiarConfigPeriodoDialog({
  origen,
  periodos,
  onOpenChange,
}: {
  origen: PeriodoInscripcionConfig | null
  periodos: PeriodoInscripcionConfig[]
  onOpenChange: (open: boolean) => void
}) {
  // Se monta con `key` por origen: todos los demás marcados por defecto.
  return (
    <Dialog open={origen != null} onOpenChange={(o) => !o && onOpenChange(false)}>
      {origen && (
        <Contenido
          key={origen.id}
          origen={origen}
          destinos={periodos.filter((p) => p.id !== origen.id)}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  )
}

function Contenido({
  origen,
  destinos,
  onClose,
}: {
  origen: PeriodoInscripcionConfig
  destinos: PeriodoInscripcionConfig[]
  onClose: () => void
}) {
  const copiar = useCopiarConfigPeriodo()
  const [marcados, setMarcados] = useState(() => destinos.map((p) => p.id))
  const [intentado, setIntentado] = useState(false)
  const [aviso, setAviso] = useState<Notice | null>(null)
  const [resultado, setResultado] = useState<ResultadoCopia | null>(null)
  const sinDestino = marcados.length === 0

  function confirmar() {
    setIntentado(true)
    if (sinDestino) return
    copiar.mutate(
      { id: origen.id, destinos: marcados },
      {
        onSuccess: setResultado,
        onError: (e) => setAviso({ id: Date.now(), message: getErrorMessage(e) }),
      },
    )
  }

  if (resultado) return <Resultado origen={origen} resultado={resultado} onClose={onClose} />

  const valores: [string, string][] = [
    [
      "Fecha de liberación de reservas",
      origen.fechaLiberacionReservas
        ? format(parseISO(origen.fechaLiberacionReservas), "dd/MM/yyyy")
        : "—",
    ],
    ["Modo de aceptación de traslados", MODO[origen.modoTraslado]],
    ["Plazo de respuesta del traslado", `${origen.plazoRespuestaTraslado} días`],
    ["Confirmación del acudiente", origen.requiereConfirmacionAcudiente ? "Sí" : "No"],
  ]

  return (
    <DialogContent className="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle className="leading-snug">Copiar configuración de {nombrePeriodo(origen)}</DialogTitle>
      </DialogHeader>
      <NoticeBanner notice={aviso} onClose={() => setAviso(null)} variant="error" />

      <div className="grid gap-5 text-sm">
        <section className="grid gap-2">
          <h3 className="text-sm font-medium">Valores que se copian</h3>
          <dl className="grid grid-cols-2 gap-4 rounded-lg border border-border p-4 sm:grid-cols-4">
            {valores.map(([label, valor]) => (
              <div key={label} className="grid content-start gap-1">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd>{valor}</dd>
              </div>
            ))}
          </dl>
        </section>

        <MarcoOpciones
          id="copiar-config-destinos"
          label="Copiar a"
          required
          contentClassName="flex-col items-start gap-y-3"
          error={intentado && sinDestino ? "Elija al menos un período." : undefined}
          descripcion="Solo períodos en Inscripciones."
        >
          {destinos.length === 0 ? (
            <p className="text-muted-foreground">No hay otros períodos en Inscripciones.</p>
          ) : (
            destinos.map((p) => (
              <label key={p.id} className="flex w-fit cursor-pointer items-center gap-2">
                <Checkbox
                  checked={marcados.includes(p.id)}
                  onCheckedChange={(c) =>
                    setMarcados(c ? [...marcados, p.id] : marcados.filter((x) => x !== p.id))
                  }
                />
                {nombrePeriodo(p)}
              </label>
            ))
          )}
        </MarcoOpciones>

        <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
      </div>

      <DialogFooter>
        <Button variant="outline" color="neutral"
          disabled={copiar.isPending}
          onClick={() => !copiar.isPending && onClose()}
        >
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
        <Button disabled={copiar.isPending || destinos.length === 0} onClick={confirmar}>
          {copiar.isPending ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <CopyIcon data-icon="inline-start" />
          )}
          Copiar
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}

/** Resultado de la copia: en qué períodos se copió y en cuáles no, con el motivo. */
function Resultado({
  origen,
  resultado,
  onClose,
}: {
  origen: PeriodoInscripcionConfig
  resultado: ResultadoCopia
  onClose: () => void
}) {
  const filas = [
    ...resultado.copiados.map((p) => ({ ...p, copiada: true })),
    ...resultado.noCopiados.map((p) => ({ ...p, copiada: false })),
  ]
  return (
    <DialogContent className="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>Resultado de copiar la configuración</DialogTitle>
      </DialogHeader>
      <div className="grid gap-4 text-sm">
        <p>
          Origen: <strong>{nombrePeriodo(origen)}</strong>
        </p>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-border text-left">
              <th className="py-2 pr-4 font-bold">Período destino</th>
              <th className="py-2 font-bold">Resultado</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((p) => (
              <tr key={p.id} className="border-b border-border last:border-0">
                <td className="py-2 pr-4">{p.periodo}</td>
                <td className="py-2">
                  <Badge variant="soft" color={p.copiada ? "success" : "warning"}>
                    {p.copiada ? "Copiada" : "No copiada"}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {resultado.noCopiados.map((p) => (
          <Aviso key={p.id} tono="warning">
            La configuración no se copió a {p.periodo} porque {p.motivo}.
          </Aviso>
        ))}
      </div>
      <DialogFooter>
        <Button variant="outline" color="neutral" onClick={onClose}>
          <XIcon data-icon="inline-start" />
          Cerrar
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
