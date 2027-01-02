import { useState } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CheckIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import { useAplicarEquivalencias } from "@/features/configuracion-reportes/api/mutations/reportes-externos"
import { useEquivalenciasQuery } from "@/features/configuracion-reportes/api/query/use-reportes-externos-query"
import { LIMITES_REPORTE, type ColumnaReporte, type Equivalencia } from "@/features/configuracion-reportes/api/types-reportes-externos"
import { cambiosEquivalencias, codigoExternoValido, codigosIniciales, contarSinEquivalencia } from "@/features/configuracion-reportes/lib/reportes-externos"

interface Props {
  reporteId: number
  sistemaDestino: string
  columna: ColumnaReporte
  /** Reporte que no es Borrador: se consulta sin editar. */
  soloLectura: boolean
  onClose: () => void
}

/** Equivalencias de una columna (R.3.CFG.4): el código externo de cada valor de la lista; trae precargado el Código oficial. */
export function DialogEquivalencias({ reporteId, sistemaDestino, columna, soloLectura, onClose }: Props) {
  const q = useEquivalenciasQuery(reporteId, columna.id)
  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Equivalencias — columna {columna.orden}</DialogTitle>
          <DialogDescription>
            {columna.datoNombre} → código del {sistemaDestino}
          </DialogDescription>
        </DialogHeader>
        {q.isError ? (
          <ErrorNoticeBanner error={q.error} />
        ) : q.data ? (
          <ContenidoEquivalencias reporteId={reporteId} columna={columna} equivalencias={q.data} soloLectura={soloLectura} onClose={onClose} />
        ) : (
          <Skeleton className="h-64 w-full" />
        )}
      </DialogContent>
    </Dialog>
  )
}

function ContenidoEquivalencias({
  reporteId,
  columna,
  equivalencias,
  soloLectura,
  onClose,
}: {
  reporteId: number
  columna: ColumnaReporte
  equivalencias: Equivalencia[]
  soloLectura: boolean
  onClose: () => void
}) {
  const { notify } = useNotify()
  const aplicar = useAplicarEquivalencias()
  const [codigos, setCodigos] = useState(() => codigosIniciales(equivalencias))
  const cambios = cambiosEquivalencias(equivalencias, codigos)
  const sinEquivalencia = contarSinEquivalencia(equivalencias, codigos)
  const largo = equivalencias.some((e) => !codigoExternoValido(codigos[e.valorId] ?? ""))

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">{equivalencias.length} valores en la lista</span>
        {sinEquivalencia > 0 && (
          <Badge variant="soft" color="warning">
            {sinEquivalencia} Sin equivalencia
          </Badge>
        )}
      </div>
      <ErrorNoticeBanner error={aplicar.error} />
      <div className="max-h-96 overflow-y-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Valor de la Lista de Valores</TableHead>
              <TableHead>Código externo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {equivalencias.map((e) => {
              const codigo = codigos[e.valorId] ?? ""
              return (
                <TableRow key={e.valorId}>
                  <TableCell className="whitespace-normal">{e.nombre}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Input
                        variant="outlined"
                        aria-label={`Código externo de ${e.nombre}`}
                        className="w-40"
                        maxLength={LIMITES_REPORTE.codigoExternoMax}
                        disabled={soloLectura}
                        value={codigo}
                        onChange={(ev) => setCodigos((c) => ({ ...c, [e.valorId]: ev.target.value }))}
                      />
                      {!codigo.trim() && (
                        <Badge variant="soft" color="warning">
                          Sin equiv.
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" color="neutral" disabled={aplicar.isPending} onClick={onClose}>
          <XIcon data-icon="inline-start" />
          {cambios.length > 0 ? "Cancelar" : "Cerrar"}
        </Button>
        {!soloLectura && (
          <Button
            type="button"
            disabled={cambios.length === 0 || largo || aplicar.isPending}
            onClick={() =>
              aplicar.mutate(
                { id: reporteId, columna: columna.id, items: cambios },
                {
                  onSuccess: () => {
                    notify(`Se aplicaron las equivalencias de «${columna.encabezado}».`, { variant: "success" })
                    onClose()
                  },
                },
              )
            }
          >
            {aplicar.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <CheckIcon data-icon="inline-start" />}
            Aplicar
          </Button>
        )}
      </DialogFooter>
    </>
  )
}
