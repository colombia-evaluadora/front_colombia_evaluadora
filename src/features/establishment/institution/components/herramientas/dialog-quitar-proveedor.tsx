import { useState } from "react"

import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { RemoveCircleOutlineIcon, SpinnerIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"

import { useQuitarProveedor } from "@/features/establishment/institution/api/mutations/herramientas-externas"
import type { HerramientaExterna } from "@/features/establishment/institution/api/types/herramienta-externa"

interface DialogQuitarProveedorProps {
  /** Fila Configurada; null = cerrado. */
  herramienta: HerramientaExterna | null
  onClose: () => void
}

/**
 * Quitar proveedor (E.1.HER.3; Regla 118): advierte que la herramienta deja de ofrecerse y que lo ya asociado
 * se conserva. El botón principal va en rojo porque apaga un registro (CLAUDE.md §13); que es reversible lo
 * dice el texto.
 */
export function DialogQuitarProveedor({ herramienta, onClose }: DialogQuitarProveedorProps) {
  const { notify } = useNotify()
  const [notice, setNotice] = useState<Notice | null>(null)
  const quitar = useQuitarProveedor()
  const busy = quitar.isPending

  function cerrar() {
    if (busy) return
    setNotice(null)
    onClose()
  }

  async function confirmar() {
    if (!herramienta?.configuracionId) return
    setNotice(null)
    try {
      await quitar.mutateAsync(herramienta.configuracionId)
      onClose()
      notify("Proveedor quitado.", { variant: "success" })
    } catch (error) {
      setNotice({ id: Date.now(), message: getErrorMessage(error) })
    }
  }

  return (
    <AlertDialog open={herramienta != null} onOpenChange={(abierto) => !abierto && cerrar()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <WarningIcon aria-hidden className="size-5 shrink-0 text-orange" />
            Quitar proveedor
          </AlertDialogTitle>
          <AlertDialogDescription>
            Se dejará de ofrecer <strong>{herramienta?.herramienta}</strong> (
            {herramienta?.proveedor}) en los espacios académicos de su establecimiento. Lo ya
            asociado se sigue abriendo, pero no se podrá modificar mientras no haya proveedor. Puede
            configurar uno de nuevo cuando quiera.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={busy}>
            <XIcon data-icon="inline-start" />
            Volver
          </AlertDialogCancel>
          <AlertDialogAction
            color="destructive"
            disabled={busy}
            aria-busy={busy}
            onClick={confirmar}
          >
            {busy ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <RemoveCircleOutlineIcon data-icon="inline-start" />
            )}
            Quitar proveedor
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
