import { DropzoneArchivo } from "@/components/dropzone-archivo"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { ImageIcon, RemoveCircleOutlineIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/** Marca de agua de un documento: el PNG guardado con Quitar, o la zona para cargarlo (se sube al elegirlo y se referencia al guardar). */
export function CampoMarcaAgua({
  id,
  marca,
  onSubir,
  onQuitar,
  subiendo,
  errorSubida,
  soloLectura,
  error,
}: {
  id: string
  marca: { id: number | null; nombre: string }
  onSubir: (archivo: File) => void
  onQuitar: () => void
  subiendo: boolean
  errorSubida: unknown
  soloLectura: boolean
  error?: string
}) {
  const nombre = marca.id != null ? marca.nombre || "Marca de agua guardada" : null

  return (
    <div className="flex flex-col gap-1.5 md:col-span-2">
      <span className="text-sm font-medium">Marca de agua</span>
      {nombre ? (
        <div className="flex items-center justify-between gap-3 rounded-sm border border-input px-3 py-2">
          <span className="flex min-w-0 items-center gap-2 text-sm">
            <ImageIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            <span className="truncate">{nombre}</span>
          </span>
          {!soloLectura && (
            <span className={ACTIONS_BUTTON_HOVER_CLASS}>
              <Tooltip>
                <TooltipTrigger
                  render={<Button type="button" variant="ghost" color="neutral" size="icon-sm" aria-label="Quitar la marca de agua" onClick={onQuitar} />}
                >
                  <RemoveCircleOutlineIcon />
                </TooltipTrigger>
                <TooltipContent>Quitar la marca de agua</TooltipContent>
              </Tooltip>
            </span>
          )}
        </div>
      ) : (
        <DropzoneArchivo
          id={id}
          label="Marca de agua"
          archivo={null}
          onChange={(archivo) => archivo && onSubir(archivo)}
          accept=".png,image/png"
          titulo="Arrastre o haga clic para cargar"
          descripcion="PNG con transparencia, máx. 2 MB"
          disabled={soloLectura || subiendo}
          error={error}
        />
      )}
      {subiendo && <p className="text-sm text-muted-foreground">Subiendo la marca de agua…</p>}
      {!error && nombre == null && !subiendo && !errorSubida && (
        <p className="text-sm text-muted-foreground">Se imprime atenuada en el centro de cada hoja.</p>
      )}
      {error && nombre != null && <FieldError>{error}</FieldError>}
      <ErrorNoticeBanner error={errorSubida} />
    </div>
  )
}
