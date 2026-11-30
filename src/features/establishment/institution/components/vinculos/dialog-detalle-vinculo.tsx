import { useState } from "react"

import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { PencilIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/api-client"

import { useVinculoQuery } from "@/features/establishment/institution/api/query/use-vinculos"
import type { VinculoDetalle } from "@/features/establishment/institution/api/types/vinculo"
import { EstadoVinculoBadge } from "@/features/establishment/institution/components/vinculos/estado-vinculo-badge"
import { SoportesVinculo } from "@/features/establishment/institution/components/vinculos/soportes-vinculo"
import {
  antecedenteTexto,
  documentoVinculo,
  ESTADO_VINCULO_UI,
  fechaHoraVinculo,
} from "@/features/establishment/institution/utils/vinculos"

interface DialogDetalleVinculoProps {
  /** Id del vínculo abierto; undefined = cerrado. Llega de la URL. */
  id: number | undefined
  onClose: () => void
  puedeGuardar: boolean
  onModificar: (id: number) => void
}

/**
 * Ver detalle de un vínculo (E.1.VIN.1a): datos, revisor y fecha, antecedente de matrícula, soportes reservados
 * e historial de la verificación. «Modificar» va como acción secundaria: en modo ver no hay acción principal.
 */
export function DialogDetalleVinculo({
  id,
  onClose,
  puedeGuardar,
  onModificar,
}: DialogDetalleVinculoProps) {
  const { data, isPending, isError, error } = useVinculoQuery(id)
  const [notice, setNotice] = useState<Notice | null>(null)

  return (
    <Dialog open={id != null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Vínculo de participación</DialogTitle>
          <DialogDescription>{data ? `${data.persona} · ${data.alcance}` : " "}</DialogDescription>
        </DialogHeader>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />
        {isError ? (
          <NoticeBanner
            notice={{ id: 1, message: getErrorMessage(error) }}
            onClose={onClose}
            variant="error"
          />
        ) : isPending || !data ? (
          <Skeleton className="h-72 w-full" />
        ) : (
          <div className="flex max-h-[65vh] flex-col gap-4 overflow-y-auto pr-0.5">
            <FichaDatos datos={datosDetalle(data)} />
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">Soportes</h3>
              <SoportesVinculo
                soportes={data.soportes}
                onError={(mensaje) => setNotice({ id: Date.now(), message: mensaje })}
              />
            </section>
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">Historial de la verificación</h3>
              <ol className="flex flex-col gap-2">
                {data.historial.map((h, i) => (
                  <li
                    key={i}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-border px-3 py-2 text-sm"
                  >
                    <EstadoVinculoBadge estado={h.estado} />
                    <span className="tabular-nums text-muted-foreground">
                      {fechaHoraVinculo(h.fecha)}
                    </span>
                    {h.usuario ? <span>{h.usuario}</span> : null}
                    {h.motivo ? (
                      <p className="w-full whitespace-pre-line text-muted-foreground">{h.motivo}</p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}
        {data && puedeGuardar ? (
          <DialogFooter>
            <Button
              size="sm"
              variant="outline"
              color="neutral"
              onClick={() => onModificar(data.id)}
            >
              <PencilIcon data-icon="inline-start" />
              Modificar
            </Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function datosDetalle(d: VinculoDetalle): DatoFicha[] {
  const datos: DatoFicha[] = [
    { etiqueta: "Persona", valor: d.persona },
    { etiqueta: "Documento", valor: documentoVinculo(d.tipoDocumento, d.documento) || "—" },
    { etiqueta: "Tipo de vínculo", valor: d.tipo },
    { etiqueta: "Estado de verificación", valor: <EstadoVinculoBadge estado={d.estado} /> },
    { etiqueta: "Condición acreditada", valor: d.condicion, ancho: true },
    { etiqueta: "Alcance de la validación", valor: d.alcance, ancho: true },
  ]
  if (d.estado !== "PENDIENTE") {
    datos.push(
      { etiqueta: `${ESTADO_VINCULO_UI[d.estado].label} por`, valor: d.revisor ?? "—" },
      { etiqueta: "Fecha", valor: fechaHoraVinculo(d.revisadoAt) },
    )
  }
  if (d.estado === "RECHAZADO" && d.motivoRechazo) {
    datos.push({ etiqueta: "Motivo del rechazo", valor: d.motivoRechazo, ancho: true })
  }
  datos.push(
    { etiqueta: "Matrícula histórica", valor: antecedenteTexto(d.antecedente) },
    { etiqueta: "Registrado", valor: fechaHoraVinculo(d.registradoAt) },
  )
  return datos
}
