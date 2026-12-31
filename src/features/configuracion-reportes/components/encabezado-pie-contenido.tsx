import { useState, type ReactNode } from "react"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { TableScreenBody } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { FloppyDiskIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"

import { useEncabezadoQuery } from "@/features/configuracion-reportes/api/query/use-encabezado-query"
import type { EncabezadoPie, EncabezadoRef, PestanaPagina } from "@/features/configuracion-reportes/api/types"
import { CabeceraDocumentos } from "@/features/configuracion-reportes/components/cabecera-documentos"
import { PestanaEncabezadoPie } from "@/features/configuracion-reportes/components/pestana-encabezado-pie"
import { useEncabezadoForm } from "@/features/configuracion-reportes/hooks/use-encabezado-form"

interface CabeceraProps {
  onPestana: (pestana: PestanaPagina) => void
  /** Quien solo consulta (Superadministrador) ve el título con «Solo lectura» y elige el establecimiento. */
  soloLectura: boolean
  selector: ReactNode
}

/**
 * Pestaña Encabezado y pie de Documentos (R.1.ENC.1 y 2): el encabezado y pie del establecimiento con su vista previa.
 * `habilitado` espera a que el Superadministrador elija el establecimiento.
 */
export function EncabezadoPieContenido({ referencia, habilitado, ...cabecera }: CabeceraProps & { referencia: EncabezadoRef; habilitado: boolean }) {
  const q = useEncabezadoQuery(referencia, habilitado)

  if (!q.data) {
    return (
      <>
        <CabeceraDocumentos pestana="ENCABEZADO" onPestana={cabecera.onPestana} soloLectura={cabecera.soloLectura} acciones={cabecera.selector} />
        <TableScreenBody>{q.isError ? <ErrorNoticeBanner error={q.error} /> : <Skeleton className="h-96 w-full" />}</TableScreenBody>
      </>
    )
  }

  // Al guardar cambia la fecha de modificación: el formulario se vuelve a armar con lo guardado.
  return <EncabezadoPieFormulario key={`${q.data.ajustado}|${q.data.ultimaModificacion}`} encabezado={q.data} referencia={referencia} {...cabecera} />
}

function EncabezadoPieFormulario({ encabezado, referencia, onPestana, soloLectura, selector }: CabeceraProps & { encabezado: EncabezadoPie; referencia: EncabezadoRef }) {
  const form = useEncabezadoForm({ encabezado, referencia })
  const [destino, setDestino] = useState<PestanaPagina | null>(null)
  const soloConsulta = encabezado.soloLectura || soloLectura

  const irA = (pestana: PestanaPagina) => (form.hayCambios ? setDestino(pestana) : onPestana(pestana))

  const botones = soloConsulta ? null : (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
      {/* Es una pestaña, no un formulario que se cierra: Cancelar solo aparece con cambios y vuelve a lo guardado. */}
      {form.hayCambios ? (
        <Button type="button" size="sm" variant="outline" color="neutral" disabled={form.guardando} onClick={form.cancelar}>
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
      ) : null}
      <Button type="button" size="sm" disabled={!form.hayCambios || form.guardando} onClick={form.guardar}>
        <FloppyDiskIcon data-icon="inline-start" />
        Guardar
      </Button>
    </div>
  )

  return (
    <>
      <CabeceraDocumentos
        pestana="ENCABEZADO"
        onPestana={irA}
        soloLectura={soloConsulta}
        acciones={
          selector || botones ? (
            <div className="flex flex-wrap items-center justify-end gap-3">
              {selector}
              {botones}
            </div>
          ) : undefined
        }
      />
      <TableScreenBody>
        <NoticeOutlet className="mb-4" />
        <ErrorNoticeBanner error={form.errorGuardar} />
        <PestanaEncabezadoPie
          referencia={referencia}
          valor={form.valores}
          datos={encabezado.establecimiento}
          onChange={form.cambiar}
          soloLectura={soloConsulta}
          errores={form.errores}
        />
      </TableScreenBody>
      <ConfirmDiscardDialog
        open={destino != null}
        onOpenChange={(abierto) => !abierto && setDestino(null)}
        onConfirm={() => destino && onPestana(destino)}
      />
    </>
  )
}
