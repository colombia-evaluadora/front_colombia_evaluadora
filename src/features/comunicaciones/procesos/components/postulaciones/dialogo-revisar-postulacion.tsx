import { useState } from "react"

import { MarcoOpciones } from "@/components/marco-opciones"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { CheckCircleIcon, FileDownloadOutlinedIcon, LockIcon, PencilIcon, ProhibitIcon, SignOutIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api-client"
import { fetchArchivoViewUrl } from "@/lib/files"
import { ESTADO_POSTULACION_LABEL, useAccionProceso } from "@/features/comunicaciones/procesos/api/procesos"
import type { EleccionProceso, Postulacion, Proceso } from "@/features/comunicaciones/procesos/api/procesos"
import { DialogoSubsanacion } from "@/features/comunicaciones/procesos/components/postulaciones/dialogo-subsanacion"
import type { RequisitoRevisado } from "@/features/comunicaciones/procesos/components/postulaciones/dialogo-subsanacion"
import { ESTADO_POSTULACION_COLOR, iniciales } from "@/features/comunicaciones/procesos/components/postulaciones/postulaciones-labels"

type Resultado = RequisitoRevisado["RESULTADO"]
const RESULTADOS: { value: Resultado; label: string }[] = [
  { value: "CUMPLE", label: "Cumple" },
  { value: "NO_CUMPLE", label: "No cumple" },
  { value: "SUBSANAR", label: "Pend. de subsanar" },
]
const MAX = 500
type Decision = "HABILITAR" | "NO_HABILITAR" | "RETIRAR"

/**
 * Revisar: {candidato} (M.4.POS.1a). Por requisito Cumple / No cumple / Pendiente de subsanar con observación;
 * soportes reservados (solo candidato y revisor los abren: file-service, ReglaDocumentoProceso), propuesta y
 * foto. Habilitar solo con todo Cumple; Excluir y Retirar piden motivo; Pedir subsanación abre su diálogo con
 * los requisitos pendientes. Fuera de revisión (otro estado, etapa o la candidatura propia) queda de solo lectura.
 */
export function DialogoRevisarPostulacion({
  proceso,
  e,
  p,
  editable,
  propia,
  onCerrar,
  onHecho,
}: {
  proceso: Proceso
  e: EleccionProceso
  p: Postulacion
  editable: boolean
  propia: boolean
  onCerrar: () => void
  onHecho: (m: string) => void
}) {
  const accion = useAccionProceso()
  const puede = editable && !propia
  const [error, setError] = useState<string | null>(null)
  const [res, setRes] = useState<Record<string, { resultado: Resultado | ""; observacion: string }>>(() =>
    Object.fromEntries(
      e.requisitos.map((r) => {
        const previo = p.requisitos.find((x) => x.requisito === r)
        return [r, { resultado: (previo?.resultado as Resultado) ?? "", observacion: previo?.observacion ?? "" }]
      }),
    ),
  )
  const [observacion, setObservacion] = useState("")
  const [motivo, setMotivo] = useState("")
  const [faltaMotivo, setFaltaMotivo] = useState(false)
  const [subsanar, setSubsanar] = useState(false)

  const valores = Object.values(res)
  const todosCumplen = valores.every((r) => r.resultado === "CUMPLE")
  const pendientes = e.requisitos.filter((r) => res[r].resultado === "SUBSANAR")
  const alguno = valores.some((r) => r.resultado === "NO_CUMPLE")
  const requisitos = (): RequisitoRevisado[] =>
    e.requisitos
      .filter((r) => res[r].resultado)
      .map((r) => ({ REQUISITO: r, RESULTADO: res[r].resultado as Resultado, OBSERVACION: res[r].observacion.trim() }))

  const enviar = (decision: Decision) => {
    // El backend guarda un solo texto por cambio de estado: motivo (si aplica) y luego la observación.
    const texto = [decision === "HABILITAR" ? "" : motivo.trim(), observacion.trim()].filter(Boolean).join("\n\nObservación: ")
    if (decision !== "HABILITAR" && !motivo.trim()) {
      setFaltaMotivo(true)
      return
    }
    setError(null)
    accion.mutate(
      { ruta: `/postulaciones/${p.id}/revisar`, cuerpo: { DECISION: decision, MOTIVO: texto.slice(0, MAX) || null, LIMITE: null, REQUISITOS: requisitos() } },
      {
        onSuccess: () =>
          onHecho(
            decision === "HABILITAR" ? `${p.nombre}: candidatura habilitada.` : decision === "RETIRAR" ? `${p.nombre}: candidatura retirada.` : `${p.nombre}: candidatura no habilitada.`,
          ),
        onError: (x) => setError(getErrorMessage(x)),
      },
    )
  }
  const cerrar = () => !accion.isPending && onCerrar()
  const abrir = (archivo: number) =>
    fetchArchivoViewUrl(archivo).then((t) => window.open(t.url, "_blank", "noopener")).catch((x) => setError(getErrorMessage(x)))

  if (subsanar)
    return (
      <DialogoSubsanacion
        proceso={proceso}
        e={e}
        p={p}
        pendientes={pendientes}
        fijos
        resto={requisitos()}
        observacion={observacion}
        onCerrar={() => setSubsanar(false)}
        onHecho={onHecho}
      />
    )

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {propia && <LockIcon className="size-5 shrink-0 text-red" />}
            Revisar: {p.nombre}
            <Badge variant="soft" color={ESTADO_POSTULACION_COLOR[p.estado]}>{ESTADO_POSTULACION_LABEL[p.estado]}</Badge>
          </DialogTitle>
        </DialogHeader>
        {propia && (
          <p role="alert" className="rounded-md border border-red-stroke bg-red-22 p-3 text-sm">
            <strong>No puedes revisar tu propia candidatura</strong> (Regla 7): debe hacerlo otro revisor.
          </p>
        )}
        {!propia && !editable && (
          <p className="text-sm text-muted-foreground">Solo se revisa una postulación Presentada durante la etapa de postulaciones: se muestra en modo consulta.</p>
        )}
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}

        <div className="flex items-start gap-3">
          <Avatar size="lg">
            {p.foto && <AvatarImage src={p.foto} alt="" />}
            <AvatarFallback>{iniciales(p.nombre)}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col gap-1 text-sm">
            <p>
              <span className="font-semibold">{p.propuestoPor ? `Propuesto por ${p.propuestoPor}` : "Autopostulación"}</span>
              {" · "}
              {p.foto ? "Foto autorizada para publicar" : "Sin foto"}
            </p>
            <p className="font-semibold">Propuesta presentada</p>
            <p className="whitespace-pre-wrap">{p.propuesta || "—"}</p>
          </div>
        </div>

        <section className="flex flex-col gap-1 text-sm">
          <p className="font-semibold">Soportes</p>
          {p.documentos.length === 0 ? (
            <p className="text-muted-foreground">Sin soportes adjuntos.</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {p.documentos.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-2">
                  <span>
                    {d.tipo === "AUTORIZACION" ? "Autorización del acudiente" : "Soporte"}: {d.nombre}{" "}
                    <span className="text-muted-foreground">(reservado)</span>
                  </span>
                  <Button size="sm" variant="link" onClick={() => void abrir(d.archivo)}>
                    <FileDownloadOutlinedIcon data-icon="inline-start" />Descargar
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-4">
          {e.requisitos.length === 0 && <p className="text-sm text-muted-foreground">La convocatoria no fija requisitos.</p>}
          {e.requisitos.length > 0 && (
            <MarcoOpciones id="revisar-requisitos" label="Requisitos" required contentClassName="flex-col items-stretch py-0">
            <div className="flex flex-col divide-y">
              {e.requisitos.map((r, i) => (
                <div key={r} className="flex flex-col gap-2 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                    <span id={`revisar-req-${i}-label`} className="text-sm">{r}</span>
                    <RadioGroup
                      aria-labelledby={`revisar-req-${i}-label`}
                      className="flex flex-wrap gap-4"
                      value={res[r].resultado}
                      disabled={!puede}
                      onValueChange={(x) => setRes((v) => ({ ...v, [r]: { ...v[r], resultado: x as Resultado } }))}
                    >
                      {RESULTADOS.map((o) => (
                        <label key={o.value} className="flex items-center gap-2 text-sm">
                          <RadioGroupItem value={o.value} />
                          {o.label}
                        </label>
                      ))}
                    </RadioGroup>
                  </div>
                  {(res[r].resultado === "NO_CUMPLE" || res[r].resultado === "SUBSANAR" || (!puede && res[r].observacion)) && (
                    <Field variant="outlined">
                      <FieldLabel htmlFor={`revisar-obs-${i}`}>Observación del requisito</FieldLabel>
                      <Input
                        id={`revisar-obs-${i}`}
                        placeholder="Agregar"
                        maxLength={MAX}
                        disabled={!puede}
                        value={res[r].observacion}
                        onChange={(x) => setRes((v) => ({ ...v, [r]: { ...v[r], observacion: x.target.value } }))}
                      />
                    </Field>
                  )}
                </div>
              ))}
            </div>
            </MarcoOpciones>
          )}
          {p.motivo && !puede && (
            <p className="text-sm">
              <span className="font-semibold">Motivo registrado: </span>
              <span className="whitespace-pre-wrap">{p.motivo}</span>
            </p>
          )}
          {puede && (
            <>
              <Field variant="outlined">
                <FieldLabel htmlFor="revisar-observacion">Observación</FieldLabel>
                <Textarea id="revisar-observacion" className={TEXTAREA_OUTLINED} maxLength={MAX} placeholder="Agregar" value={observacion} onChange={(x) => setObservacion(x.target.value)} />
                <CharacterCounter value={observacion} max={MAX} />
              </Field>
              {(alguno || faltaMotivo || motivo) && <Field variant="outlined" data-invalid={faltaMotivo && !motivo.trim() ? true : undefined}>
                <FieldLabel htmlFor="revisar-motivo">
                  Motivo de no habilitación o retiro{alguno && <span className="text-red"> *</span>}
                </FieldLabel>
                <Textarea id="revisar-motivo" className={TEXTAREA_OUTLINED} maxLength={MAX} placeholder="Agregar" value={motivo} onChange={(x) => setMotivo(x.target.value)} />
                {faltaMotivo && !motivo.trim() ? (
                  <FieldError>El motivo es obligatorio para excluir o retirar.</FieldError>
                ) : (
                  <FieldDescription>Incluye la vía de reclamación. Obligatorio para excluir o retirar.</FieldDescription>
                )}
                <CharacterCounter value={motivo} max={MAX} />
              </Field>}
            </>
          )}
        </div>

        <DialogFooter className="flex-wrap gap-2">
          <Button variant="outline" color="neutral" disabled={accion.isPending} onClick={cerrar}>
            <XIcon data-icon="inline-start" />{puede ? "Cancelar" : "Cerrar"}
          </Button>
          {puede && (
            <>
              <Button variant="outline" color="neutral" disabled={accion.isPending} onClick={() => enviar("RETIRAR")}>
                <SignOutIcon data-icon="inline-start" />Retirar
              </Button>
              <Button variant="outline" color="destructive" disabled={accion.isPending} onClick={() => enviar("NO_HABILITAR")}>
                <ProhibitIcon data-icon="inline-start" />Excluir
              </Button>
              <Button variant="outline" color="neutral" disabled={accion.isPending || pendientes.length === 0} onClick={() => setSubsanar(true)}>
                <PencilIcon data-icon="inline-start" />Pedir subsanación
              </Button>
              <Button disabled={accion.isPending || !todosCumplen} onClick={() => enviar("HABILITAR")}>
                <CheckCircleIcon data-icon="inline-start" />Habilitar
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
