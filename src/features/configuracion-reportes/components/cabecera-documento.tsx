import { TableScreenHeader, TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowCounterClockwiseIcon, EyeIcon, FloppyDiskIcon, XIcon } from "@/components/ui/icons"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import { ETIQUETA_PESTANA, PESTANAS_DOCUMENTO, type DocumentoDetalle, type PestanaDocumento } from "@/features/configuracion-reportes/api/types"
import { EstadoDocumentoBadge } from "@/features/configuracion-reportes/components/estado-documento-badge"

/**
 * Cabecera del documento (R.1.TEX.1): ruta de regreso, título con su estado, las acciones (Restablecer a la base, Vista
 * previa, Cancelar y Guardar) y las pestañas. Una pestaña que el documento no tiene queda deshabilitada y dice por qué.
 * Quien solo consulta (Superadministrador) ve Vista previa y Cerrar.
 */
export function CabeceraDocumento({
  detalle,
  pestana,
  onPestana,
  hayCambios,
  guardando,
  onSalir,
  onCancelar,
  onGuardar,
  onVistaPrevia,
  onRestablecer,
}: {
  detalle: DocumentoDetalle
  pestana: PestanaDocumento
  onPestana: (pestana: PestanaDocumento) => void
  hayCambios: boolean
  guardando: boolean
  /** Vuelve al listado (con confirmación si hay cambios sin guardar). */
  onSalir: () => void
  onCancelar: () => void
  onGuardar: () => void
  onVistaPrevia: () => void
  onRestablecer: () => void
}) {
  const acciones = (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
      {!detalle.soloLectura && (
        <Button type="button" size="sm" variant="outline" color="neutral" disabled={!detalle.puedeRestablecer || guardando} onClick={onRestablecer}>
          <ArrowCounterClockwiseIcon data-icon="inline-start" />
          Restablecer a la base
        </Button>
      )}
      <Button type="button" size="sm" variant="outline" color="neutral" onClick={onVistaPrevia}>
        <EyeIcon data-icon="inline-start" />
        Vista previa
      </Button>
      {detalle.soloLectura ? (
        <Button type="button" size="sm" variant="outline" color="neutral" onClick={onSalir}>
          <XIcon data-icon="inline-start" />
          Cerrar
        </Button>
      ) : (
        <>
          <Button type="button" size="sm" variant="outline" color="neutral" disabled={guardando} onClick={hayCambios ? onCancelar : onSalir}>
            <XIcon data-icon="inline-start" />
            {hayCambios ? "Cancelar" : "Cerrar"}
          </Button>
          <Button type="button" size="sm" disabled={!hayCambios || guardando} onClick={onGuardar}>
            <FloppyDiskIcon data-icon="inline-start" />
            Guardar
          </Button>
        </>
      )}
    </div>
  )

  return (
    <TableScreenHeader>
      <TableScreenTitle
        ruta="Documentos"
        onVolver={onSalir}
        action={acciones}
        description={detalle.soloLectura ? `Establecimiento: ${detalle.establecimiento}` : undefined}
      >
        <span className="inline-flex flex-wrap items-center gap-2">
          {detalle.nombre}
          <EstadoDocumentoBadge estado={detalle.estado} />
          {detalle.soloLectura && (
            <Badge variant="soft" color="neutral">
              Solo lectura
            </Badge>
          )}
        </span>
      </TableScreenTitle>
      <TableScreenTabs>
        <Tabs value={pestana} onValueChange={(v) => onPestana(v as PestanaDocumento)}>
          <TabsList className="border-b-0" aria-label="Secciones del documento">
            {PESTANAS_DOCUMENTO.map((p) =>
              detalle.pestanas.includes(p) ? (
                <TabsTrigger key={p} value={p}>
                  {ETIQUETA_PESTANA[p]}
                </TabsTrigger>
              ) : (
                <Tooltip key={p}>
                  <TooltipTrigger render={<span tabIndex={0} className="inline-flex h-full" />}>
                    <TabsTrigger value={p} disabled>
                      {ETIQUETA_PESTANA[p]}
                    </TabsTrigger>
                  </TooltipTrigger>
                  <TooltipContent>Este documento no tiene {ETIQUETA_PESTANA[p].toLowerCase()}.</TooltipContent>
                </Tooltip>
              ),
            )}
          </TabsList>
        </Tabs>
      </TableScreenTabs>
    </TableScreenHeader>
  )
}
