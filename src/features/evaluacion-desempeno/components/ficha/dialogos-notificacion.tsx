import { useRef } from "react"

import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"
import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { InfoIcon, PaperclipIcon, PaperPlaneTiltIcon, UploadSimpleIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"

import { useCargarProtocoloFirmado, useNotificar, type NotificarValores } from "@/features/evaluacion-desempeno/api/mutations/valoracion"
import type { NotificacionEvaluacion } from "@/features/evaluacion-desempeno/api/types"
import { fecha, fechaHora } from "@/features/evaluacion-desempeno/lib/formato"
import { MAX_MB_PROTOCOLO_FIRMADO } from "@/features/evaluacion-desempeno/lib/valoracion"

/** Lo que dice la confirmación de cada tipo (D.2.FIC.16, 16a y 16b). Ninguno lleva calificaciones. */
function datosConfirmacion(valores: NotificarValores, n: NotificacionEvaluacion, desfijacion: string | null): DatoFicha[] {
  switch (valores.tipo) {
    case "PERSONAL":
      return [
        { etiqueta: "Tipo de notificación", valor: "Personal" },
        { etiqueta: "Citación", valor: `${fechaHora(valores.fechaHora, ", ")} · ${valores.lugar.trim()}` },
        { etiqueta: "Aviso al evaluado", valor: "Sin calificaciones" },
        { etiqueta: "Efecto", valor: "Pasa a Notificada al registrar que asistió.", ancho: true },
      ]
    case "EDICTO":
      return [
        { etiqueta: "Tipo de notificación", valor: "Por edicto" },
        { etiqueta: "Fijación del edicto", valor: fecha(valores.fijacion) },
        { etiqueta: "Desfijación del edicto", valor: desfijacion ? `${fecha(desfijacion)} (calculada)` : "—" },
        { etiqueta: "Efecto", valor: "Pasa a Notificada al llegar la fecha de desfijación. El edicto no lleva calificaciones.", ancho: true },
      ]
    case "ELECTRONICA":
      return [
        { etiqueta: "Tipo de notificación", valor: "Electrónica" },
        { etiqueta: "Autorización del evaluado", valor: `Autorizada el ${fecha(n.autorizadaEl)}` },
        { etiqueta: "Envío", valor: "Correo con enlace, sin calificaciones" },
        {
          etiqueta: "Efecto",
          valor: `Pasa a Notificada cuando el evaluado abre el enlace (en ${n.diasAbrirElectronica} días hábiles).`,
          ancho: true,
        },
      ]
  }
}

/** Aviso de la página al notificar: qué sigue según el tipo. */
const avisoNotificado = (valores: NotificarValores, desfijacion: string | null, n: NotificacionEvaluacion) =>
  valores.tipo === "PERSONAL"
    ? "Citación registrada. La evaluación pasa a Notificada al registrar que asistió."
    : valores.tipo === "EDICTO"
      ? `Edicto registrado. La evaluación pasa a Notificada el ${fecha(desfijacion)}, al desfijarlo.`
      : `Correo enviado a ${n.correo}, sin calificaciones. Pasa a Notificada cuando el evaluado abra el enlace.`

/**
 * Notificar a [Nombre] (D.2.FIC.16, 16a y 16b): confirmación azul con el resumen del tipo elegido en `FichaDatos` (un
 * `Dialog` y no un `AlertDialog`: la ficha de datos necesita el ancho del modal).
 */
export function DialogNotificar({
  evaluacionId,
  evaluado,
  valores,
  notificacion,
  desfijacion,
  onClose,
  onHecho,
}: {
  evaluacionId: number
  evaluado: string
  valores: NotificarValores
  notificacion: NotificacionEvaluacion
  desfijacion: string | null
  onClose: () => void
  onHecho: (aviso: string) => void
}) {
  const notificar = useNotificar()
  const cerrar = () => !notificar.isPending && onClose()
  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <InfoIcon aria-hidden className="size-5 shrink-0 text-blue" />
            Notificar a {evaluado}
          </DialogTitle>
        </DialogHeader>
        {notificar.error ? <ErrorNoticeBanner error={notificar.error} /> : null}
        <FichaDatos datos={datosConfirmacion(valores, notificacion, desfijacion)} />
        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" disabled={notificar.isPending} onClick={cerrar}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={notificar.isPending}
            onClick={() => notificar.mutate({ evaluacionId, valores }, { onSuccess: () => onHecho(avisoNotificado(valores, desfijacion, notificacion)) })}
          >
            {notificar.isPending ? <Spinner data-icon="inline-start" /> : <PaperPlaneTiltIcon data-icon="inline-start" />}
            Notificar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Protocolo firmado (D.2.FIC.7): un PDF de 10 MB que se carga apenas se elige (multipart por el file-service). El
 * diseño es el del campo de archivo común (`CampoArchivo`), sin la «×»: lo cargado no se quita, se reemplaza.
 */
export function CampoProtocoloFirmado({ evaluacionId, actual, puedeCargar }: { evaluacionId: number; actual: string | null; puedeCargar: boolean }) {
  const { notify } = useNotify()
  const cargar = useCargarProtocoloFirmado()
  const input = useRef<HTMLInputElement>(null)
  const elegir = (archivo: File | undefined) => {
    if (!archivo) return
    if (!/\.pdf$/i.test(archivo.name)) return notify(`${archivo.name} no es un PDF.`, { variant: "error" })
    if (archivo.size > MAX_MB_PROTOCOLO_FIRMADO * 1024 * 1024) return notify(`${archivo.name} supera los ${MAX_MB_PROTOCOLO_FIRMADO} MB.`, { variant: "error" })
    cargar.mutate(
      { evaluacionId, archivo },
      {
        onSuccess: () => notify("Protocolo firmado cargado.", { variant: "success" }),
        onError: (e) => notify(getErrorMessage(e), { variant: "error" }),
      },
    )
  }
  return (
    <MarcoOpciones
      id="protocolo-firmado-marco"
      label="Protocolo firmado"
      descripcion={`Un archivo PDF de ${MAX_MB_PROTOCOLO_FIRMADO} MB.`}
      contentClassName="flex-nowrap gap-x-3"
    >
      <input
        ref={input}
        id="protocolo-firmado"
        type="file"
        accept=".pdf,application/pdf"
        className="sr-only"
        tabIndex={-1}
        aria-labelledby="protocolo-firmado-marco-label"
        disabled={!puedeCargar || cargar.isPending}
        onChange={(e) => {
          elegir(e.target.files?.[0])
          e.target.value = ""
        }}
      />
      {actual ? (
        <span className="flex min-w-0 flex-1 items-center gap-2">
          <PaperclipIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate" title={actual}>
            {actual}
          </span>
        </span>
      ) : (
        <span className="min-w-0 flex-1 text-muted-foreground">Sin archivos</span>
      )}
      {puedeCargar ? (
        <Button type="button" variant="outline" color="neutral" size="xs" className="shrink-0" disabled={cargar.isPending} onClick={() => input.current?.click()}>
          {cargar.isPending ? <Spinner data-icon="inline-start" /> : <UploadSimpleIcon data-icon="inline-start" />}
          {actual ? "Cambiar" : "Cargar protocolo"}
        </Button>
      ) : null}
    </MarcoOpciones>
  )
}
