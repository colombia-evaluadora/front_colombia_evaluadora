import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { LockIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { SelectOpciones } from "@/components/select-opciones"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import type { FilaPlanillaExterna } from "@/features/academic-management/reports/api/types/externa"
import { CampoSoporteExterna } from "@/features/academic-management/reports/components/externa/campo-soporte-externa"
import {
  claveFilaExterna,
  MAX_TEXTO_EXTERNA,
  textoNotaExterna,
  type BorradorExterna,
  type ErroresExterna,
} from "@/features/academic-management/reports/utils/formato-externa"

interface FilaRegistroExternaProps {
  fila: FilaPlanillaExterna
  borrador: BorradorExterna
  errores: ErroresExterna | undefined
  /** Archivo ya elegido en otra área del mismo estudiante, para reutilizarlo. */
  archivoDeOtraArea: { archivo: File; asignatura: string } | null
  disabled: boolean
  onChange: (parcial: Partial<BorradorExterna>) => void
}

function MensajeError({ texto }: { texto: string | undefined }) {
  return texto ? <span className="text-xs text-red">{texto}</span> : null
}

export function FilaRegistroExterna({ fila, borrador, errores, archivoDeOtraArea, disabled, onChange }: FilaRegistroExternaProps) {
  const id = `externa-${claveFilaExterna(fila).replace("|", "-")}`
  const registrada = fila.notaExternaId != null

  if (registrada) {
    return (
      <tr className="text-muted-foreground">
        <td className="px-3 py-2 align-top">{fila.estudiante}</td>
        <td className="px-3 py-2 align-top">{fila.asignatura}</td>
        <td className="px-3 py-2 align-top tabular-nums">{textoNotaExterna(fila)}</td>
        <td className="px-3 py-2 align-top">{fila.soporte ?? "—"}</td>
        <td className="px-3 py-2 align-top">
          <span className="inline-flex items-center gap-1">
            <LockIcon className="size-3.5" />
            Registrada: se corrige desde la tabla
          </span>
        </td>
      </tr>
    )
  }

  return (
    <tr>
      <td className="px-3 py-2 align-top font-medium">{fila.estudiante}</td>
      <td className="px-3 py-2 align-top">{fila.asignatura}</td>
      <td className="px-3 py-2 align-top">
        {fila.esNumerico ? (
          <div className="flex flex-col gap-1">
            <Input
              id={`${id}-nota`}
              variant="outlined"
              inputMode="decimal"
              className="w-24"
              aria-label={`Nota de ${fila.estudiante} en ${fila.asignatura}`}
              aria-required
              aria-invalid={errores?.nota ? true : undefined}
              placeholder={fila.notaMaxima != null ? `${fila.notaMinima ?? 0} a ${fila.notaMaxima}` : "Nota"}
              value={borrador.nota}
              disabled={disabled}
              onChange={(e) => onChange({ nota: e.target.value })}
            />
            <MensajeError texto={errores?.nota} />
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <SelectOpciones
              id={`${id}-valoracion`}
              aria-label={`Valoración de ${fila.estudiante} en ${fila.asignatura}`}
              aria-invalid={errores?.valoracion ? true : undefined}
              variant="outlined"
              opciones={fila.valoraciones.map((v) => ({ value: String(v.id), label: v.nombre }))}
              value={borrador.valoracionId}
              disabled={disabled}
              placeholder="Seleccione"
              onValueChange={(valoracionId) => onChange({ valoracionId })}
            />
            <MensajeError texto={errores?.valoracion} />
          </div>
        )}
      </td>
      <td className="min-w-64 px-3 py-2 align-top">
        <CampoSoporteExterna
          id={`${id}-soporte`}
          etiquetaOculta={`Soporte de ${fila.estudiante} en ${fila.asignatura}`}
          archivo={borrador.archivo}
          onChange={(archivo) => onChange({ archivo })}
          error={errores?.soporte}
          disabled={disabled}
        />
        {archivoDeOtraArea && !borrador.archivo && (
          <Button
            type="button"
            variant="link"
            color="primary"
            size="xs"
            disabled={disabled}
            onClick={() => onChange({ archivo: archivoDeOtraArea.archivo })}
          >
            Usar el archivo de {archivoDeOtraArea.asignatura}
          </Button>
        )}
      </td>
      <td className="min-w-56 px-3 py-2 align-top">
        <Textarea placeholder="Agregar"
          id={`${id}-observacion`}
          aria-label={`Observación de ${fila.estudiante} en ${fila.asignatura}`}
          aria-invalid={errores?.observacion ? true : undefined}
          value={borrador.observacion}
          maxLength={MAX_TEXTO_EXTERNA}
          disabled={disabled}
          onChange={(e) => onChange({ observacion: e.target.value })}
          className={cn(TEXTAREA_OUTLINED, "min-h-10 resize-y")}
        />
        <CharacterCounter value={borrador.observacion} max={MAX_TEXTO_EXTERNA} />
        <MensajeError texto={errores?.observacion} />
      </td>
    </tr>
  )
}
