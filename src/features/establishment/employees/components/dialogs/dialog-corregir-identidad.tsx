import { useEffect, useState } from "react"
import { useStore } from "@tanstack/react-form"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CheckIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { useAppForm } from "@/lib/forms"
import { getErrorMessage } from "@/lib/api-client"
import { CATALOGS } from "@/lib/catalogs"
import { parseDateValue } from "@/lib/date-value"

import {
  correccionIdentidadSchema,
  SOPORTE_EXTENSIONES,
  SOPORTE_MAX_MB,
  SOPORTE_TIPOS,
} from "@/features/establishment/employees/api/schema"
import { useCorregirIdentidad } from "@/features/establishment/employees/api/mutations/funcionario-ficha"
import { useCatalogQuery } from "@/features/establishment/employees/api/query/use-catalogs"
import { usePersonaPorDocumentoQuery } from "@/features/establishment/employees/api/query/use-persona-por-documento"
import { problemaArchivo } from "@/features/establishment/employees/utils/archivo"
import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog"
import type { FuncionarioFicha } from "@/features/establishment/employees/api/types/funcionario"
import { ArchivoField } from "@/features/establishment/employees/components/forms/archivo-field"
import {
  DOCUMENTO_MAX,
  NOMBRE_MAX,
  esDocumentoNumerico,
  fechaLimiteMayorDeEdad,
  fechaMinimaNacimiento,
  toDocumentoInput,
  toNombreInput,
} from "@/features/establishment/shared/person-field-rules"

const FORM_ID = "corregir-identidad-form"

interface DialogCorregirIdentidadProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  ficha: FuncionarioFicha
  establishmentId: number
  onCorrected: () => void
}

/**
 * Corregir datos de identidad (Regla 93): lo hacen el Administrador del establecimiento o el Gestor administrativo del establecimiento, con motivo
 * y soporte, y actualiza la ficha única en todos los establecimientos.
 */
export function DialogCorregirIdentidad({
  open,
  onOpenChange,
  ficha,
  establishmentId,
  onCorrected,
}: DialogCorregirIdentidadProps) {
  const [error, setError] = useState<{ id: number; message: string } | null>(null)
  const corregir = useCorregirIdentidad()
  const { data: documentTypes = [] } = useCatalogQuery<CatalogItem>(CATALOGS.DOCUMENT_TYPES)
  const nombre = [ficha.firstName, ficha.middleName, ficha.lastName, ficha.secondLastName]
    .filter(Boolean)
    .join(" ")

  const iniciales = {
    documentTypeId: ficha.documentTypeId,
    documentTypeCode: ficha.documentTypeCode,
    identification: ficha.identification,
    firstName: ficha.firstName,
    middleName: ficha.middleName,
    lastName: ficha.lastName,
    secondLastName: ficha.secondLastName,
    birthDate: ficha.birthDate,
    reason: "",
    support: null as File | null,
  }
  const form = useAppForm({
    defaultValues: iniciales,
    validators: { onSubmit: correccionIdentidadSchema },
    onSubmit: async ({ value }) => {
      try {
        await corregir.mutateAsync({
          funcionarioId: ficha.id,
          establishmentId,
          documentTypeId: value.documentTypeId as number,
          identification: value.identification,
          firstName: value.firstName,
          middleName: value.middleName,
          lastName: value.lastName,
          secondLastName: value.secondLastName,
          birthDate: value.birthDate,
          reason: value.reason,
          support: value.support as File,
        })
        onCorrected()
      } catch (err) {
        setError({ id: Date.now(), message: getErrorMessage(err) })
      }
    },
  })
  const documentTypeCode = useStore(form.store, (s) => s.values.documentTypeCode)
  const documentTypeId = useStore(form.store, (s) => s.values.documentTypeId)
  const identification = useStore(form.store, (s) => s.values.identification)
  const hayCambios = useStore(
    form.store,
    (s) => s.values.support != null || JSON.stringify({ ...s.values, support: null }) !== JSON.stringify(iniciales),
  )

  // E.3.DOC.1: si el documento corregido ya es de otra persona, el error sale en el campo mientras se escribe y no
  // se puede confirmar; no se unen fichas (Regla 107). El back lo vuelve a validar (fn_fun_validar_documento_disponible).
  const numero = identification.trim()
  const cambiado = documentTypeId !== ficha.documentTypeId || numero !== ficha.identification
  const [buscado, setBuscado] = useState("")
  useEffect(() => {
    const timer = setTimeout(() => setBuscado(cambiado ? numero : ""), 500)
    return () => clearTimeout(timer)
  }, [numero, cambiado])
  const vigente = cambiado && buscado === numero
  const otraPersona = usePersonaPorDocumentoQuery(establishmentId, documentTypeId, buscado, vigente)
  const duplicado =
    vigente && otraPersona.data != null && otraPersona.data.funcionarioId !== ficha.id
      ? `El documento ${[documentTypeCode, numero].filter(Boolean).join(" ")} ya está registrado para otra persona. Verifique el número.`
      : null
  useEffect(() => {
    // Con el diálogo cerrado (o recién abierto) el campo no está montado y su meta no existe: tocarlo tumba la página.
    if (!open || !form.getFieldMeta("identification")) return
    form.setFieldMeta("identification", (meta) => ({
      ...meta,
      isTouched: meta.isTouched || duplicado != null,
      errorMap: { ...meta.errorMap, onServer: duplicado ?? undefined },
    }))
  }, [duplicado, form, open])

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (corregir.isPending) return
        onOpenChange(next)
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Corregir datos de identidad de {nombre}</DialogTitle>
          <DialogDescription>
            El cambio actualiza la ficha del funcionario en todos los establecimientos y queda en la
            bitácora.
          </DialogDescription>
        </DialogHeader>
        <NoticeBanner notice={error} onClose={() => setError(null)} variant="error" />
        <form
          id={FORM_ID}
          noValidate
          className="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
        >
          <form.AppField
            name="documentTypeId"
            listeners={{
              onChange: ({ value }) =>
                form.setFieldValue(
                  "documentTypeCode",
                  documentTypes.find((t) => t.id === value)?.code ?? "",
                ),
            }}
          >
            {(f) => (
              <f.SelectField
                label="Tipo de documento"
                required
                options={documentTypes.map((t) => ({ value: t.id, label: t.name }))}
                emptyValue={null}
              />
            )}
          </form.AppField>
          <form.AppField name="identification">
            {(f) => (
              <f.TextField
                label="Número de documento"
                required
                maxLength={DOCUMENTO_MAX}
                inputMode={esDocumentoNumerico(documentTypeCode) ? "numeric" : "text"}
                transform={(v) => toDocumentoInput(v, documentTypeCode)}
              />
            )}
          </form.AppField>
          <form.AppField name="firstName">
            {(f) => (
              <f.TextField
                kind="nombre"
                label="Primer nombre"
                required
                maxLength={NOMBRE_MAX}
                transform={toNombreInput}
              />
            )}
          </form.AppField>
          <form.AppField name="middleName">
            {(f) => (
              <f.TextField
                kind="nombre"
                label="Segundo nombre"
                maxLength={NOMBRE_MAX}
                transform={toNombreInput}
              />
            )}
          </form.AppField>
          <form.AppField name="lastName">
            {(f) => (
              <f.TextField
                kind="nombre"
                label="Primer apellido"
                required
                maxLength={NOMBRE_MAX}
                transform={toNombreInput}
              />
            )}
          </form.AppField>
          <form.AppField name="secondLastName">
            {(f) => (
              <f.TextField
                kind="nombre"
                label="Segundo apellido"
                maxLength={NOMBRE_MAX}
                transform={toNombreInput}
              />
            )}
          </form.AppField>
          <form.AppField name="birthDate">
            {(f) => (
              <f.DateField
                label="Fecha de nacimiento"
                minDate={parseDateValue(fechaMinimaNacimiento())}
                maxDate={parseDateValue(fechaLimiteMayorDeEdad())}
              />
            )}
          </form.AppField>
          <div className="md:col-span-2">
            <form.AppField name="reason">
              {(f) => (
                <f.TextareaField
                  kind="texto-largo"
                  label="Motivo"
                  required
                  maxLength={500}
                  rows={3}
                  placeholder="Por qué se corrigen los datos"
                />
              )}
            </form.AppField>
          </div>
          <div className="md:col-span-2">
            <form.AppField name="support">
              {() => (
                <ArchivoField
                  label="Soporte"
                  required
                  hint={`${SOPORTE_TIPOS} (p. ej. el documento de identidad); máximo ${SOPORTE_MAX_MB} MB.`}
                  extensions={SOPORTE_EXTENSIONES}
                  maxMb={SOPORTE_MAX_MB}
                />
              )}
            </form.AppField>
          </div>
        </form>
        <DialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <Button
            variant="outline"
            color="neutral"
            type="button"
            size="sm"
            disabled={corregir.isPending}
            onClick={hayCambios ? () => form.reset() : () => onOpenChange(false)}
          >
            <XIcon data-icon="inline-start" />
            {hayCambios ? "Cancelar" : "Cerrar"}
          </Button>
          <form.Subscribe
            selector={(s) =>
              problemaArchivo(s.values.support, {
                extensions: SOPORTE_EXTENSIONES,
                maxMb: SOPORTE_MAX_MB,
                tipos: SOPORTE_TIPOS,
              }) != null
            }
          >
            {(archivoInvalido) => (
              <Button
                type="submit"
                form={FORM_ID}
                variant="fill"
                color="primary"
                size="sm"
                disabled={corregir.isPending || !hayCambios || duplicado != null || archivoInvalido}
              >
                {corregir.isPending ? (
                  <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                ) : (
                  <CheckIcon data-icon="inline-start" />
                )}
                Confirmar cambio
              </Button>
            )}
          </form.Subscribe>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
