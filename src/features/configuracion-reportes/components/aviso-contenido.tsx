import { useState } from "react"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NotaObligatorios } from "@/components/nota-obligatorios"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeOutlet, useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { ArrowCounterClockwiseIcon } from "@/components/ui/icons"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"

import { useRestablecerAviso } from "@/features/configuracion-reportes/api/mutations/avisos"
import type { AvisoCorreo } from "@/features/configuracion-reportes/api/types-plantillas"
import { AccionesFormulario } from "@/features/configuracion-reportes/components/acciones-formulario"
import { CampoTextoContador } from "@/features/configuracion-reportes/components/campos-documento"
import { TituloGrupo } from "@/features/configuracion-reportes/components/campos-plantilla"
import { DialogVistaPreviaAviso } from "@/features/configuracion-reportes/components/dialog-vista-previa-aviso"
import { useAvisoForm } from "@/features/configuracion-reportes/hooks/use-aviso-form"
import { ASUNTO_MAX, TEXTO_AVISO_MAX } from "@/features/configuracion-reportes/lib/avisos"
import { textoDeCampo } from "@/features/configuracion-reportes/lib/texto-campos"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"

/** Un aviso por correo abierto (R.2.AVI.2 y 3): asunto y texto con los campos que admite, nunca datos de la evaluación (Regla 15). */
export function AvisoContenido({ aviso, soloLectura, onVolver }: { aviso: AvisoCorreo; soloLectura: boolean; onVolver: () => void }) {
  const { notify } = useNotify()
  const form = useAvisoForm(aviso)
  const restablecer = useRestablecerAviso()
  const [dialogo, setDialogo] = useState<"vista-previa" | "restablecer" | "salir" | null>(null)
  const salir = () => (form.hayCambios ? setDialogo("salir") : onVolver())

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Plantillas base › Aviso por correo"
          onVolver={salir}
          action={
            <AccionesFormulario
              hayCambios={form.hayCambios}
              guardando={form.guardando}
              soloLectura={soloLectura}
              onVistaPrevia={() => setDialogo("vista-previa")}
              onSalir={salir}
              onCancelar={form.cancelar}
              onGuardar={form.guardar}
            >
              {!soloLectura && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  color="neutral"
                  disabled={!aviso.modificado || form.guardando}
                  onClick={() => setDialogo("restablecer")}
                >
                  <ArrowCounterClockwiseIcon data-icon="inline-start" />
                  Restablecer texto
                </Button>
              )}
            </AccionesFormulario>
          }
        >
          {aviso.nombre}
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody>
        <NoticeOutlet className="mb-4" />
        <ErrorNoticeBanner error={form.errorGuardar} />
        <section className="grid gap-x-4 gap-y-5 pt-6 pb-6 md:grid-cols-2" aria-label="Aviso por correo">
          <CampoSoloLectura id="aviso-nombre" label="Aviso" valor={`${aviso.nombre} · ${aviso.destinatario}`} />
          <CampoSoloLectura id="aviso-canal" label="Canal" valor={aviso.canal} descripcion="La campana la fija el módulo Evaluación del Desempeño." />
          <CampoTextoContador
            id="aviso-asunto"
            className="md:col-span-2"
            label="Asunto"
            required
            max={ASUNTO_MAX}
            value={form.valores.asunto}
            onChange={(v) => form.cambiar("asunto", v)}
            error={form.errores.asunto}
            disabled={soloLectura}
          />
          <Field variant="outlined" className="md:col-span-2" data-invalid={Boolean(form.errores.texto) || undefined}>
            <FieldLabel htmlFor="aviso-texto">Texto*</FieldLabel>
            <Textarea
              id="aviso-texto"
              className={TEXTAREA_OUTLINED}
              rows={7}
              maxLength={TEXTO_AVISO_MAX}
              value={form.valores.texto}
              disabled={soloLectura}
              aria-invalid={Boolean(form.errores.texto)}
              onChange={(e) => form.cambiar("texto", e.target.value)}
            />
            <div className="flex items-start justify-between gap-3">
              {form.errores.texto ? <FieldError>{form.errores.texto}</FieldError> : <span />}
              <CharacterCounter value={form.valores.texto} max={TEXTO_AVISO_MAX} />
            </div>
          </Field>
          <div className="flex flex-col gap-3 md:col-span-2">
            <TituloGrupo>Campos que admite este aviso</TituloGrupo>
            <div className="flex flex-wrap gap-1.5">
              {aviso.campos.map((c) => (
                <Badge key={c} variant="outline" color="neutral" className="text-xs font-medium tracking-normal">
                  {/* En un span: Badge pasa a mayúscula inicial el texto suelto y dejaría «[año]». */}
                  <span>{textoDeCampo(c)}</span>
                </Badge>
              ))}
            </div>
          </div>
          {!soloLectura && <NotaObligatorios className="md:col-span-2" />}
        </section>
      </TableScreenBody>

      {dialogo === "vista-previa" && (
        <DialogVistaPreviaAviso aviso={aviso} contenido={form.hayCambios ? form.valores : null} onClose={() => setDialogo(null)} />
      )}
      {dialogo === "restablecer" && (
        <DialogoConfirmar
          titulo="Restablecer texto"
          accion="Restablecer"
          icono={<ArrowCounterClockwiseIcon data-icon="inline-start" />}
          pendiente={restablecer.isPending}
          error={restablecer.error}
          onClose={() => setDialogo(null)}
          onConfirmar={() =>
            restablecer.mutate(aviso.id, {
              onSuccess: () => {
                notify(`El aviso «${aviso.nombre}» volvió a su texto original.`, { variant: "success" })
                setDialogo(null)
              },
            })
          }
        >
          <p>
            El asunto y el texto de <strong>{aviso.nombre}</strong> volverán al original del diseño y se perderá lo que se haya cambiado.
          </p>
        </DialogoConfirmar>
      )}
      <ConfirmDiscardDialog open={dialogo === "salir"} onOpenChange={(abierto) => !abierto && setDialogo(null)} onConfirm={onVolver} />
    </>
  )
}
