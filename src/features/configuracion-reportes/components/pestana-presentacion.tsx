import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { DropzoneArchivo } from "@/components/dropzone-archivo"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { ImageIcon, TrashIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import { useModelosOpcionesQuery } from "@/features/configuracion-reportes/api/query/use-modelos-opciones-query"
import { useSubirMarcaAgua } from "@/features/configuracion-reportes/api/mutations/subir-marca-agua"
import type { BorradorPresentacion, DocumentoRef, PresentacionDocumento } from "@/features/configuracion-reportes/api/types"
import { CampoEntrada, CampoLista, TituloPestana } from "@/features/configuracion-reportes/components/campos-documento"
import { MARGEN_MAX, MARGEN_MIN, type CampoPresentacion, type ErroresPestana } from "@/features/configuracion-reportes/lib/validacion-pestanas"

/**
 * Pestaña Presentación (R.1.PRE.1): modelo gráfico (obligatorio en los documentos de nivel G), marca de agua (PNG que se
 * sube al elegirlo y se referencia al guardar) y márgenes en mm (vacío = los de la plantilla base; el carné no los ofrece).
 */
export function PestanaPresentacion({
  documento,
  presentacion,
  valor,
  onChange,
  soloLectura,
  bloqueadaPorBase,
  errores,
}: {
  documento: DocumentoRef
  presentacion: PresentacionDocumento
  valor: BorradorPresentacion
  onChange: (cambio: Partial<BorradorPresentacion>) => void
  soloLectura: boolean
  bloqueadaPorBase: boolean
  errores: ErroresPestana<CampoPresentacion>
}) {
  const modelos = useModelosOpcionesQuery(documento, presentacion.requiereModelo)
  const subida = useSubirMarcaAgua()
  const opcionesModelo = (modelos.data ?? []).map((m) => ({ value: String(m.id), label: m.nombre }))
  const marcaAgua = valor.marcaAgua != null ? valor.marcaAguaNombre || "Marca de agua guardada" : null
  const errorMarca = errores.marcaAgua

  const subir = (archivo: File | null) => {
    if (!archivo) return
    subida.mutate(
      { ...documento, archivo },
      { onSuccess: (marca) => onChange({ marcaAgua: marca.id, marcaAguaNombre: marca.nombre }) },
    )
  }

  return (
    <section className="flex flex-col gap-4 pt-4 pb-6" aria-label="Presentación">
      <TituloPestana titulo="Presentación" queNoSeAjusta="la presentación" bloqueadaPorBase={bloqueadaPorBase} />
      <ErrorNoticeBanner error={modelos.error} />
      <div className="grid gap-x-4 gap-y-5 md:grid-cols-2">
        {presentacion.requiereModelo && (
          <CampoLista
            id="presentacion-modelo"
            label="Modelo gráfico"
            required
            value={valor.fkModelo != null ? String(valor.fkModelo) : ""}
            options={opcionesModelo}
            onChange={(v) => onChange({ fkModelo: Number(v) })}
            disabled={soloLectura}
            error={errores.fkModelo}
          />
        )}
        {presentacion.admiteMargenes && (
          <CampoEntrada
            id="presentacion-margenes"
            label="Márgenes (mm)"
            entero
            maxDigits={2}
            value={valor.margenMm}
            onChange={(v) => onChange({ margenMm: v })}
            placeholder={presentacion.margenMm != null ? `${presentacion.margenMm} (el de la plantilla base)` : "El de la plantilla base"}
            description={`De ${MARGEN_MIN} a ${MARGEN_MAX}, iguales en los cuatro lados; vacío usa los de la plantilla base.`}
            disabled={soloLectura}
            error={errores.margenMm}
          />
        )}
        <div className="flex flex-col gap-1.5 md:col-span-2">
          <span className="text-sm font-medium">Marca de agua</span>
          {marcaAgua ? (
            <div className="flex items-center justify-between gap-3 rounded-sm border border-input px-3 py-2">
              <span className="flex min-w-0 items-center gap-2 text-sm">
                <ImageIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                <span className="truncate">{marcaAgua}</span>
              </span>
              {!soloLectura && (
                <span className={ACTIONS_BUTTON_HOVER_CLASS}>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          color="neutral"
                          size="icon-sm"
                          aria-label="Quitar la marca de agua"
                          onClick={() => onChange({ marcaAgua: null, marcaAguaNombre: "" })}
                        />
                      }
                    >
                      <TrashIcon />
                    </TooltipTrigger>
                    <TooltipContent>Quitar la marca de agua</TooltipContent>
                  </Tooltip>
                </span>
              )}
            </div>
          ) : (
            <DropzoneArchivo
              id="presentacion-marca-agua"
              label="Marca de agua"
              archivo={null}
              onChange={subir}
              accept=".png,image/png"
              titulo="Arrastre o haga clic para cargar"
              descripcion="PNG con transparencia, máx. 2 MB"
              disabled={soloLectura || subida.isPending}
              error={errorMarca}
            />
          )}
          {subida.isPending && <p className="text-sm text-muted-foreground">Subiendo la marca de agua…</p>}
          {!errorMarca && marcaAgua == null && !subida.isPending && !subida.isError && (
            <p className="text-sm text-muted-foreground">Se imprime atenuada en el centro de cada hoja.</p>
          )}
          {errorMarca && marcaAgua != null && <FieldError>{errorMarca}</FieldError>}
          <ErrorNoticeBanner error={subida.error} />
        </div>
      </div>
    </section>
  )
}
