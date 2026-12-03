import { useRef, useState } from "react"

import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  ArchiveIcon,
  FileUploadOutlinedIcon,
  InfoIcon,
  LockIcon,
  SpinnerIcon,
  WarningIcon,
  XIcon,
} from "@/components/ui/icons"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input, inputTriggerVariants, inputVariants } from "@/components/ui/input"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api-client"
import { fileTooLarge, invalidFileType, required } from "@/lib/forms/messages"
import { SUCCESS_MESSAGES } from "@/lib/success-messages"
import { cn } from "@/lib/utils"

import { useDisponer } from "@/features/administration/conservacion-datos/api/mutations/conservacion-mutations"
import { ACTA_MAX_BYTES } from "@/features/administration/conservacion-datos/api/schema"
import {
  ARCHIVAR_NO_DISPONIBLE,
  DISPOSICION_LABELS,
  type Vencido,
} from "@/features/administration/conservacion-datos/api/types"

const MOTIVO_MAX = 500

/**
 * Modal Disponer (Sección 6.4): aplica al lote la disposición de la política,
 * de solo lectura, con acta en PDF y motivo. Un lote de una política Archivar
 * no se puede disponer mientras no haya almacenamiento del archivo histórico.
 */
export function DialogDisponer({
  vencido,
  almacenamientoArchivo,
  onClose,
  onDispuesto,
}: {
  vencido: Vencido
  almacenamientoArchivo: boolean
  onClose: () => void
  /** Reemplaza el aviso y el cierre por defecto (p. ej. el detalle vuelve al listado). */
  onDispuesto?: () => void
}) {
  const { notify } = useNotify()
  const inputRef = useRef<HTMLInputElement>(null)
  const archivarBloqueado = vencido.disposicion === "ARCHIVAR" && !almacenamientoArchivo
  const [acta, setActa] = useState<File | null>(null)
  const [motivo, setMotivo] = useState("")
  const [intentado, setIntentado] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [errorActa, setErrorActa] = useState<string | null>(null)

  const disponer = useDisponer({
    mutationConfig: {
      onSuccess: () => {
        if (onDispuesto) return onDispuesto()
        notify(SUCCESS_MESSAGES.loteVencido.created)
        onClose()
      },
      onError: (err) => setNotice({ id: Date.now(), message: getErrorMessage(err) }),
    },
  })

  const motivoLimpio = motivo.trim()
  const errores = {
    acta: errorActa ?? (acta ? null : required("El acta")),
    motivo:
      motivoLimpio.length === 0
        ? required("El motivo")
        : motivoLimpio.length < 10
          ? "El motivo debe tener al menos 10 caracteres."
          : null,
  }

  function elegirActa(file: File | undefined) {
    if (!file) return
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setErrorActa(invalidFileType(".pdf"))
      setActa(null)
    } else if (file.size > ACTA_MAX_BYTES) {
      setErrorActa(fileTooLarge(10))
      setActa(null)
    } else {
      setErrorActa(null)
      setActa(file)
    }
  }

  function enviar() {
    setIntentado(true)
    if (archivarBloqueado || errores.acta || errores.motivo || !acta) return
    disponer.mutate({
      pkPolitica: vencido.pkPolitica,
      pkEstablecimiento: vencido.pkEstablecimiento,
      acta,
      motivo: motivoLimpio,
    })
  }

  const accion = DISPOSICION_LABELS[vencido.disposicion]

  return (
    <Dialog open onOpenChange={(open) => !open && !disponer.isPending && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            Disponer: {vencido.tipoRegistro} · {vencido.establecimiento} ·{" "}
            {vencido.cantidad.toLocaleString("es-CO")} registros
          </DialogTitle>
        </DialogHeader>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />

        <div className="grid gap-5 sm:grid-cols-2">
          {/* Reglas de UI: campo de solo lectura con label flotante y candado. */}
          <Field variant="outlined" data-disabled>
            <FieldLabel htmlFor="disponer-disposicion">Disposición</FieldLabel>
            <Tooltip>
              <TooltipTrigger render={<div className="relative" />}>
                <Input
                  id="disponer-disposicion"
                  value={DISPOSICION_LABELS[vencido.disposicion]}
                  disabled
                  readOnly
                  className="pr-9"
                />
                <LockIcon aria-hidden className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
              </TooltipTrigger>
              {archivarBloqueado ? (
                // Texto emergente de S.12.VEN.2.
                <TooltipContent className="max-w-72">El almacenamiento del archivo aún no está habilitado.</TooltipContent>
              ) : null}
            </Tooltip>
            <FieldDescription>
              {archivarBloqueado
                ? "El almacenamiento del archivo histórico no está configurado."
                : "La de la política."}
            </FieldDescription>
          </Field>

          {/* Acta como un campo más: label flotante sobre el borde, 40 px, ícono de carga a la derecha. */}
          <Field variant="outlined" data-invalid={(intentado || errorActa) && errores.acta ? true : undefined}>
            <FieldLabel htmlFor="disponer-acta">
              Acta<span className="text-red"> *</span>
            </FieldLabel>
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              // `hidden` y no `sr-only`: absoluto, se salía por la derecha y le ponía scroll horizontal al modal.
              className="hidden"
              tabIndex={-1}
              onChange={(e) => {
                elegirActa(e.target.files?.[0])
                e.target.value = ""
              }}
            />
            <button
              type="button"
              id="disponer-acta"
              aria-invalid={(intentado || errorActa) && errores.acta ? true : undefined}
              className={cn(
                inputVariants({ variant: "outlined" }),
                inputTriggerVariants({ variant: "outlined" }),
                "flex items-center gap-2 text-left",
                !acta && "text-muted-foreground",
              )}
              onClick={() => inputRef.current?.click()}
            >
              <span className="min-w-0 flex-1 truncate">{acta ? acta.name : "Cargar PDF"}</span>
              <FileUploadOutlinedIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            </button>
            {(intentado || errorActa) && errores.acta ? (
              <FieldError>{errores.acta}</FieldError>
            ) : (
              <FieldDescription>Solo PDF, hasta 10 MB.</FieldDescription>
            )}
          </Field>

          <Field
            variant="outlined"
            className="sm:col-span-2"
            data-invalid={intentado && errores.motivo ? true : undefined}
          >
            <FieldLabel htmlFor="disponer-motivo">
              Motivo<span className="text-red"> *</span>
            </FieldLabel>
            <Textarea kind="texto-largo"
              id="disponer-motivo"
              rows={3}
              maxLength={MOTIVO_MAX}
              value={motivo}
              className={TEXTAREA_OUTLINED}
              aria-invalid={intentado && errores.motivo ? true : undefined}
              placeholder="Ej. Mensajes de 2024 que cumplieron su plazo de 2 años."
              onChange={(e) => setMotivo(e.target.value)}
            />
            <span className="flex justify-between gap-2">
              {intentado && errores.motivo ? <FieldError>{errores.motivo}</FieldError> : <span />}
              <CharacterCounter value={motivo} max={MOTIVO_MAX} />
            </span>
          </Field>
        </div>

        {archivarBloqueado ? (
          <Alert variant="warning">
            <WarningIcon />
            <AlertDescription>{ARCHIVAR_NO_DISPONIBLE}</AlertDescription>
          </Alert>
        ) : (
          <Alert variant="info">
            <InfoIcon />
            <AlertDescription>
              {vencido.disposicion === "ARCHIVAR"
                ? "Los registros se guardarán en un archivo de solo lectura y se eliminarán de la plataforma solo si el archivo se verifica. Lo archivado no se restaura."
                : "Los datos personales de estos registros se reemplazarán de forma irreversible. Los datos no personales se conservan para estadística."}
            </AlertDescription>
          </Alert>
        )}

        <DialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" size="sm" disabled={disponer.isPending} onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            size="sm"
            color="primary"
            disabled={disponer.isPending || archivarBloqueado}
            onClick={enviar}
          >
            {disponer.isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <ArchiveIcon data-icon="inline-start" />
            )}
            {accion}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
