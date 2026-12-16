import * as React from "react"

import { NoticeBanner } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { SelectOpciones } from "@/components/select-opciones"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { CheckIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"

import { useCorregirNotaExternaMutation } from "@/features/academic-management/reports/api/mutations/use-externa"
import { useSubirSoporteExternaMutation } from "@/features/academic-management/reports/api/mutations/use-subir-soporte-externa"
import { usePlanillaExternaQuery } from "@/features/academic-management/reports/api/query/use-externa-query"
import { CampoSoporteExterna } from "@/features/academic-management/reports/components/externa/campo-soporte-externa"
import { HistorialExterna } from "@/features/academic-management/reports/components/externa/historial-externa"
import { avisoError } from "@/features/academic-management/reports/utils/aviso-error"
import {
  errorNotaExterna,
  errorTextoExterno,
  MAX_TEXTO_EXTERNA,
  parsearNotaExterna,
  textoNotaExterna,
} from "@/features/academic-management/reports/utils/formato-externa"
import { fechaCorta } from "@/features/academic-management/reports/utils/fecha-corta"

export interface NotaExternaACorregir {
  grupoId: number
  matriculaId: number
  asignaturaId: number
  periodoId: number
  estudiante: string
  area: string
  periodoNombre: string
}

interface DialogCorregirExternaProps {
  objetivo: NotaExternaACorregir | null
  onOpenChange: (open: boolean) => void
}

function ContenidoCorregir({ objetivo, onOpenChange }: { objetivo: NotaExternaACorregir; onOpenChange: (open: boolean) => void }) {
  const { notify } = useNotify()
  const [nota, setNota] = React.useState("")
  const [motivo, setMotivo] = React.useState("")
  const [valoracionId, setValoracionId] = React.useState("")
  const [archivo, setArchivo] = React.useState<File | null>(null)
  const [subido, setSubido] = React.useState<{ archivo: File; id: number } | null>(null)
  const [intentado, setIntentado] = React.useState(false)
  const [error, setError] = React.useState<{ id: number; message: string } | null>(null)

  const planilla = usePlanillaExternaQuery({ grupoId: objetivo.grupoId, periodoId: objetivo.periodoId })
  const subir = useSubirSoporteExternaMutation()
  const corregir = useCorregirNotaExternaMutation()
  const ocupado = subir.isPending || corregir.isPending

  const fila = planilla.data?.find(
    (f) => f.matriculaId === objetivo.matriculaId && f.asignaturaId === objetivo.asignaturaId,
  )
  const numerica = fila?.esNumerico ?? true
  const errorNota = numerica
    ? errorNotaExterna(nota, fila ?? { notaMaxima: null, decimales: null })
    : valoracionId === ""
      ? "Seleccione una valoración."
      : null
  const errorMotivo = errorTextoExterno(motivo, { obligatorio: true })
  const errorSoporte = archivo ? undefined : "El soporte es obligatorio."
  const hayCambios = nota.trim() !== "" || valoracionId !== "" || motivo.trim() !== "" || archivo != null
  const mostrar = intentado || hayCambios

  async function guardar() {
    setIntentado(true)
    if (!fila || fila.notaExternaId == null || errorNota || errorMotivo || !archivo) return
    try {
      const archivoId = subido?.archivo === archivo ? subido.id : await subir.mutateAsync(archivo)
      setSubido({ archivo, id: archivoId })
      await corregir.mutateAsync({
        notaExternaId: fila.notaExternaId,
        nota: numerica ? parsearNotaExterna(nota) : null,
        escalaValoracionId: numerica ? null : Number(valoracionId),
        motivo,
        archivoId,
      })
      notify("Nota externa corregida.")
      onOpenChange(false)
    } catch (e) {
      setError(avisoError(e))
    }
  }

  return (
    <DialogContent className="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>
          Corregir nota externa — {objetivo.estudiante} · {objetivo.area} · {objetivo.periodoNombre}
        </DialogTitle>
        <DialogDescription className="font-semibold text-foreground">
          {fila
            ? `Nota actual: ${textoNotaExterna(fila)} · Externa — ${fila.institucion ?? "—"} · registrada el ${(fechaCorta(fila.registradaEn) ?? "—")}`
            : planilla.isError
              ? getErrorMessage(planilla.error)
              : "Cargando nota actual…"}
        </DialogDescription>
      </DialogHeader>

      {error && <NoticeBanner notice={error} onClose={() => setError(null)} variant="error" />}

      <Field variant="outlined" data-invalid={mostrar && errorNota ? true : undefined}>
        <FieldLabel htmlFor="corregir-externa-nota">
          {numerica ? "Nota nueva" : "Valoración nueva"}
          <span className="text-red">*</span>
        </FieldLabel>
        {numerica ? (
          <Input placeholder="Agregar"
            id="corregir-externa-nota"
            variant="outlined"
            inputMode="decimal"
            value={nota}
            disabled={ocupado || !fila}
            aria-required
            aria-invalid={mostrar && errorNota ? true : undefined}
            onChange={(e) => setNota(e.target.value)}
          />
        ) : (
          <SelectOpciones
            id="corregir-externa-nota"
            variant="outlined"
            opciones={(fila?.valoraciones ?? []).map((v) => ({ value: String(v.id), label: v.nombre }))}
            value={valoracionId}
            disabled={ocupado}
            placeholder="Seleccione"
            onValueChange={setValoracionId}
          />
        )}
        {mostrar && errorNota && <span className="text-xs text-red">{errorNota}</span>}
      </Field>

      <Field variant="outlined" data-invalid={mostrar && errorMotivo ? true : undefined}>
        <FieldLabel htmlFor="corregir-externa-motivo">
          Motivo<span className="text-red">*</span>
        </FieldLabel>
        <Textarea placeholder="Agregar"
          id="corregir-externa-motivo"
          value={motivo}
          maxLength={MAX_TEXTO_EXTERNA}
          disabled={ocupado}
          aria-required
          aria-invalid={mostrar && errorMotivo ? true : undefined}
          onChange={(e) => setMotivo(e.target.value)}
          className={cn(TEXTAREA_OUTLINED, "min-h-24 resize-y")}
        />
        <CharacterCounter value={motivo} max={MAX_TEXTO_EXTERNA} />
        {mostrar && errorMotivo && <span className="text-xs text-red">{errorMotivo}</span>}
      </Field>

      <CampoSoporteExterna
        id="corregir-externa-soporte"
        archivo={archivo}
        onChange={setArchivo}
        error={mostrar ? errorSoporte : undefined}
        disabled={ocupado}
        descripcion="PDF o imagen, máx. 10 MB"
      />

      <HistorialExterna
        params={{
          matriculaId: objetivo.matriculaId,
          asignaturaId: objetivo.asignaturaId,
          periodoId: objetivo.periodoId,
        }}
      />

      <DialogFooter className="sm:items-center">
        <span className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</span>
        <Button type="button" variant="outline" color="neutral" disabled={ocupado} onClick={() => onOpenChange(false)}>
          <XIcon data-icon="inline-start" />
          {hayCambios ? "Cancelar" : "Cerrar"}
        </Button>
        <Button type="button" color="primary" disabled={!hayCambios || ocupado || !fila} onClick={() => void guardar()}>
          {ocupado ? <SpinnerIcon className="animate-spin" data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
          Corregir nota
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}

/** EXT.3: corrige la nota externa de un estudiante × área × período con soporte y motivo; el historial va plegado debajo. */
export function DialogCorregirExterna({ objetivo, onOpenChange }: DialogCorregirExternaProps) {
  return (
    <Dialog open={objetivo != null} onOpenChange={onOpenChange}>
      {objetivo && <ContenidoCorregir objetivo={objetivo} onOpenChange={onOpenChange} />}
    </Dialog>
  )
}
