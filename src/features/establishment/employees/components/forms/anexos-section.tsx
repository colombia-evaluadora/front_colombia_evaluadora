import type { ReactNode } from "react"
import { EstadoVacio } from "@/components/estado-vacio"

import { Button } from "@/components/ui/button"
import { ConfirmRemoveButton } from "@/components/confirm-remove-button"
import { EyeIcon, FileDownloadOutlinedIcon, FileTextIcon, InfoIcon } from "@/components/ui/icons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ACTIONS_BUTTON_HOVER_CLASS, actionsOverlayClass } from "@/components/table-row-actions"
import { useNotify } from "@/components/notice/notice-context"
import { useIsMobile } from "@/hooks/use-mobile"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import { fetchArchivoViewUrl } from "@/lib/files"
import { formatBytes } from "@/lib/image-file"

import type { Anexo } from "@/features/establishment/employees/api/types/funcionario"
import { DialogAnexo } from "@/features/establishment/employees/components/dialogs/dialog-anexo"

/** Un anexo del alta, todavía sin subir: se carga después de crear al funcionario. */
export interface AnexoPendiente {
  key: number
  name: string
  description: string
  file: File
}

interface AnexosSectionProps {
  establishmentName: string
  annexes: Anexo[]
  pending: AnexoPendiente[]
  readOnly: boolean
  /** «Agregar documento» va en la cabecera del acordeón: abre el diálogo desde afuera. */
  adding: boolean
  onAddingChange: (adding: boolean) => void
  onAdd: (values: { name: string; description: string; file: File }) => Promise<void>
  onRemove: (annexId: number) => Promise<void>
  onRemovePending: (key: number) => void
}

interface FilaAnexo {
  key: string
  name: string
  description: string
  archivo: ReactNode
  acciones: ReactNode
}

/** Descarga por un enlace temporal: la URL es del mismo origen (`/api/...` o `blob:`), así que `download` se respeta. */
function descargarUrl(url: string, fileName: string) {
  const a = document.createElement("a")
  a.href = url
  a.download = fileName
  a.rel = "noopener"
  document.body.append(a)
  a.click()
  a.remove()
}

/**
 * Ver y descargar (Regla 81). Los anexos guardados piden un token de vista a file-service; los
 * pendientes del alta todavía no se subieron y se abren desde el archivo elegido (URL `blob:`,
 * que se libera un minuto después para no cortar la pestaña que lo está cargando).
 */
async function verAnexo(fileId: number) {
  const { url } = await fetchArchivoViewUrl(fileId)
  window.open(url, "_blank", "noopener,noreferrer")
}

async function descargarAnexo(fileId: number, fileName: string) {
  const { url } = await fetchArchivoViewUrl(fileId)
  descargarUrl(url, fileName)
}

function conArchivoLocal(file: File, accion: (url: string) => void) {
  const url = URL.createObjectURL(file)
  accion(url)
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

function AccionIcono({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button type="button" variant="ghost" color="neutral" size="icon-sm" aria-label={label} onClick={onClick} />}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

/** Documentos anexos del funcionario (Regla 81): cada establecimiento ve, agrega y quita los suyos. */
export function AnexosSection({
  establishmentName,
  annexes,
  pending,
  readOnly,
  adding,
  onAddingChange,
  onAdd,
  onRemove,
  onRemovePending,
}: AnexosSectionProps) {
  const { notify } = useNotify()
  const empty = annexes.length === 0 && pending.length === 0
  const movil = useIsMobile()

  // La pantalla tiene su NoticeProvider: los errores de axios no salen solos.
  const intentar = (accion: () => Promise<void>) => {
    accion().catch((error) => notify(getErrorMessage(error), { variant: "error" }))
  }

  const filas: FilaAnexo[] = [
    ...annexes.map((annex) => ({
      key: `anexo-${annex.id}`,
      name: annex.name,
      description: annex.description,
      archivo: (
        <span className="inline-flex items-center gap-1.5">
          <FileTextIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          {annex.fileName}
          {annex.size != null ? ` · ${formatBytes(annex.size)}` : ""}
        </span>
      ),
      acciones: (
        <>
          <AccionIcono label="Ver archivo" onClick={() => intentar(() => verAnexo(annex.fileId))}>
            <EyeIcon />
          </AccionIcono>
          <AccionIcono label="Descargar archivo" onClick={() => intentar(() => descargarAnexo(annex.fileId, annex.fileName))}>
            <FileDownloadOutlinedIcon />
          </AccionIcono>
          {readOnly ? null : (
            <ConfirmRemoveButton
              label="Eliminar documento"
              title="Eliminar documento anexo"
              description={`Se quitará «${annex.name}» de los documentos del funcionario.`}
              color="destructive"
              onConfirm={() => onRemove(annex.id)}
            />
          )}
        </>
      ),
    })),
    ...pending.map((annex) => ({
      key: `pendiente-${annex.key}`,
      name: annex.name,
      description: annex.description,
      archivo: (
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <FileTextIcon className="size-4 shrink-0" aria-hidden />
          {annex.file.name} · {formatBytes(annex.file.size)} · se carga al guardar
        </span>
      ),
      acciones: (
        <>
          <AccionIcono
            label="Ver archivo"
            onClick={() => conArchivoLocal(annex.file, (url) => window.open(url, "_blank", "noopener,noreferrer"))}
          >
            <EyeIcon />
          </AccionIcono>
          <AccionIcono label="Descargar archivo" onClick={() => conArchivoLocal(annex.file, (url) => descargarUrl(url, annex.file.name))}>
            <FileDownloadOutlinedIcon />
          </AccionIcono>
          {readOnly ? null : (
            <ConfirmRemoveButton
              label="Quitar documento"
              title="Quitar documento anexo"
              description={`Se quitará «${annex.name}».`}
              color="destructive"
              onConfirm={() => onRemovePending(annex.key)}
            />
          )}
        </>
      ),
    })),
  ]

  let lista: ReactNode = null
  if (movil)
    // Celular: una tarjeta por documento, sin scroll lateral ni palabras partidas.
    lista = (
      <div className="flex flex-col gap-3">
        {filas.map((fila) => (
          <article key={fila.key} className="rounded-lg border border-border bg-card p-3 text-sm">
            <p className="font-semibold wrap-break-word">{fila.name}</p>
            <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5">
              <dt className="text-muted-foreground">Descripción</dt>
              <dd className="min-w-0 wrap-break-word">{fila.description}</dd>
              <dt className="text-muted-foreground">Archivo</dt>
              <dd className="min-w-0 wrap-break-word [&>span]:inline [&>span>svg]:mr-1.5 [&>span>svg]:inline">{fila.archivo}</dd>
            </dl>
            <div className={cn("mt-3 flex flex-wrap justify-end gap-1 border-t border-border pt-2", ACTIONS_BUTTON_HOVER_CLASS)}>
              {fila.acciones}
            </div>
          </article>
        ))}
      </div>
    )
  else
    lista = (
      <div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre documento</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead>Archivo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((fila) => (
              <TableRow key={fila.key} className="group/row">
                <TableCell>{fila.name}</TableCell>
                <TableCell className="whitespace-normal">{fila.description}</TableCell>
                <TableCell className="relative">
                  {fila.archivo}
                  <div className={actionsOverlayClass(false, "background")}>{fila.acciones}</div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    )

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm">
        <InfoIcon className="size-4 shrink-0 text-blue" aria-hidden />
        Solo se ven los documentos que cargó {establishmentName || "este establecimiento"}.
      </div>

      {empty ? (
        <EstadoVacio icono={<FileTextIcon />}>El funcionario no tiene documentos anexos.</EstadoVacio>
      ) : (
        lista
      )}

      <DialogAnexo open={adding && !readOnly} onOpenChange={onAddingChange} onAdd={onAdd} />
    </div>
  )
}
