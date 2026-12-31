import { useRef, useState } from "react"

import { NoticeOutlet, useNotify } from "@/components/notice/notice-context"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldLabel } from "@/components/ui/field"
import { PaperclipIcon, PaperPlaneTiltIcon, RemoveCircleOutlineIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api-client"
import { useAccionProceso, useAdjuntarDocumento, type MiProceso } from "@/features/comunicaciones/procesos/api/procesos"
import { diaMesAnioBogota } from "@/features/comunicaciones/procesos/lib/mis-elecciones"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { usePostulacionProcesoQuery } from "@/features/portal/comunicaciones/mis-procesos/api/use-postulacion-proceso-query"
import {
  faltantesSubsanacion,
  MAX_NOTA,
  plazoVencido,
} from "@/features/portal/comunicaciones/mis-procesos/utils/mis-procesos"
import { avisarExito } from "@/features/portal/utils/avisos"

const EXTENSIONES = ".pdf,.doc,.docx,.jpg,.jpeg,.png"
const MB = 1024 * 1024
const esAutorizacion = (requisito: string) => /autorizaci[oó]n/i.test(requisito)

function peso(bytes: number) {
  return bytes < MB ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / MB).toFixed(1)} MB`
}

/** M.4.POS.5 y M.4.POS.5a: Personero estudiantil 2027 › Subsanar mi postulación. Con el plazo vencido queda de solo lectura. */
export function FormSubsanar({ m, onSalir }: { m: MiProceso; onSalir: () => void }) {
  const { notify } = useNotify()
  const postulacion = usePostulacionProcesoQuery(m.postulacion)
  const accion = useAccionProceso()
  const adjuntar = useAdjuntarDocumento()
  const [archivos, setArchivos] = useState<Record<string, File>>({})
  const [nota, setNota] = useState("")
  const [enviando, setEnviando] = useState(false)
  const p = postulacion.data
  const limite = p?.subsanarHasta ?? m.subsanarHasta
  const vencido = plazoVencido(limite)
  const requisitos = (p?.requisitos ?? []).filter((r) => r.resultado === "SUBSANAR")
  const faltan = faltantesSubsanacion(
    requisitos.map((r) => ({ requisito: r.requisito, adjunto: Boolean(archivos[r.requisito]) })),
    vencido,
  )

  const enviar = async () => {
    if (!p) return
    setEnviando(true)
    try {
      for (const r of requisitos) {
        const archivo = archivos[r.requisito]
        if (archivo) {
          await adjuntar.mutateAsync({
            postulacion: p.id,
            archivo,
            tipo: esAutorizacion(r.requisito) ? "AUTORIZACION" : "SOPORTE",
          })
        }
      }
      await accion.mutateAsync({ ruta: `/postulaciones/${p.id}/presentar`, cuerpo: { ACEPTA: "S", NOTA: nota.trim() } })
      avisarExito(notify, "Subsanación enviada.")
      onSalir()
    } catch (e) {
      notify(getErrorMessage(e), { variant: "error" })
    }
    setEnviando(false)
  }

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" color="neutral" disabled={enviando} onClick={onSalir}>
                <XIcon data-icon="inline-start" />
                Cancelar
              </Button>
              <Button disabled={faltan.length > 0 || enviando || !p} onClick={() => void enviar()}>
                <PaperPlaneTiltIcon data-icon="inline-start" />
                Enviar subsanación
              </Button>
            </div>
          }
        >
          {m.nombre} › Subsanar mi postulación
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody>
        {postulacion.isPending ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <div className="flex flex-col gap-4">
            {limite && (
              <Aviso tono="warning">
                {vencido
                  ? `El plazo para subsanar terminó el ${diaMesAnioBogota(new Date(limite))}.`
                  : `Fecha límite para subsanar: ${diaMesAnioBogota(new Date(limite))}.`}
              </Aviso>
            )}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Requisito</TableHead>
                  <TableHead>Qué debe corregir</TableHead>
                  <TableHead>Documento</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requisitos.map((r) => (
                  <TableRow key={r.requisito}>
                    <TableCell>{r.requisito}</TableCell>
                    <TableCell className="whitespace-normal">{r.observacion}</TableCell>
                    <TableCell>
                      <SelectorDocumento
                        requisito={r.requisito}
                        archivo={archivos[r.requisito]}
                        disabled={vencido || enviando}
                        onChange={(f) =>
                          setArchivos((prev) => {
                            const resto = Object.fromEntries(Object.entries(prev).filter(([requisito]) => requisito !== r.requisito))
                            return f ? { ...resto, [r.requisito]: f } : resto
                          })
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Field variant="outlined">
              <FieldLabel>Nota para el revisor</FieldLabel>
              <Textarea
                className={TEXTAREA_OUTLINED}
                maxLength={MAX_NOTA}
                value={nota}
                disabled={vencido}
                onChange={(e) => setNota(e.target.value)}
              />
              <CharacterCounter value={nota} max={MAX_NOTA} />
            </Field>
          </div>
        )}
      </TableScreenBody>
    </TableScreen>
  )
}

function SelectorDocumento({
  requisito,
  archivo,
  disabled,
  onChange,
}: {
  requisito: string
  archivo: File | undefined
  disabled: boolean
  onChange: (archivo: File | undefined) => void
}) {
  const entrada = useRef<HTMLInputElement>(null)
  return (
    <div className="flex items-center gap-2">
      <input
        ref={entrada}
        type="file"
        accept={EXTENSIONES}
        className="sr-only"
        aria-label={`Documento de ${requisito}`}
        onChange={(e) => {
          onChange(e.target.files?.[0])
          e.target.value = ""
        }}
      />
      {archivo ? (
        <>
          <span className="flex items-center gap-1.5 text-sm">
            <PaperclipIcon aria-hidden className="size-4" />
            {archivo.name} <span className="text-muted-foreground">{peso(archivo.size)}</span>
          </span>
          <Button variant="ghost" color="neutral" size="icon-sm" aria-label="Quitar documento" disabled={disabled} onClick={() => onChange(undefined)}>
            <RemoveCircleOutlineIcon />
          </Button>
        </>
      ) : (
        <Button variant="outline" color="neutral" disabled={disabled} onClick={() => entrada.current?.click()}>
          <PaperclipIcon data-icon="inline-start" />
          Adjuntar
        </Button>
      )}
    </div>
  )
}
