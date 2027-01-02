import { useState } from "react"

import { Button } from "@/components/ui/button"
import { XIcon } from "@/components/ui/icons"
import { Select,SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toSelectItemsMap } from "@/lib/catalog-options"
import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"

import type { EstadoResultado } from "@/features/planeador/api/types/calificacion"

export type EstadoEscribible = "NO_PRESENTO" | "PENDIENTE" | "NO_ASISTIO_JUSTIFICADA" | "NO_ASISTIO_NO_JUSTIFICADA"

const SIN_ESTADO = "PENDIENTE"
const NO_ASISTIDO = "NO_ASISTIO"

const JUSTIFICACION = toSelectItemsMap([
  { value: "NO_ASISTIO_JUSTIFICADA", label: "Justificada" },
  { value: "NO_ASISTIO_NO_JUSTIFICADA", label: "No justificada" },
])

interface CeldaEstadoResultadoProps {
  estado: EstadoResultado | undefined
  disabled: boolean
  /** Con resultado capturado el estado no se puede marcar (mutuamente excluyentes). */
  motivoBloqueo?: string | null
  onCambiar: (estado: EstadoEscribible) => void
}

/** Estado del resultado: No presentó / No asistido (+ Justificada o No justificada); «Sin estado» lo quita. */
export function CeldaEstadoResultado({ estado, disabled, motivoBloqueo, onCambiar }: CeldaEstadoResultadoProps) {
  const catalogo = useCatalogo("ESTADO_RESULTADO")
  const nombre = (codigo: string, defecto: string) => catalogo.find((o) => o.codigo === codigo)?.label ?? defecto
  // No asistido no se guarda hasta elegir Justificada o No justificada.
  const [eligiendoNoAsistido, setEligiendoNoAsistido] = useState(false)
  const actual =
    estado?.startsWith("NO_ASISTIO") || eligiendoNoAsistido
      ? NO_ASISTIDO
      : estado === "NO_PRESENTO"
        ? estado
        : SIN_ESTADO
  const items = toSelectItemsMap([
    { value: SIN_ESTADO, label: "Sin estado" },
    { value: "NO_PRESENTO", label: nombre("NO_PRESENTO", "No presentó") },
    { value: NO_ASISTIDO, label: "No asistido" },
  ])

  return (
    <div className="flex items-center gap-2" title={motivoBloqueo ?? undefined}>
      <Select
        items={items}
        value={actual}
        disabled={disabled}
        onValueChange={(v) => {
          if (v === NO_ASISTIDO) {
            setEligiendoNoAsistido(true)
            return
          }
          setEligiendoNoAsistido(false)
          if (v === "NO_PRESENTO" || v === SIN_ESTADO) onCambiar(v)
        }}
      >
        <SelectTrigger variant="outlined" className="min-w-36" aria-label="Estado del resultado">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(items)
            .filter(([value]) => value !== SIN_ESTADO)
            .map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
      {actual !== SIN_ESTADO && !disabled && (
        <Button
          variant="ghost"
          color="neutral"
          size="icon-xs"
          aria-label="Quitar estado del resultado"
          onClick={() => {
            setEligiendoNoAsistido(false)
            if (estado && estado !== SIN_ESTADO) onCambiar(SIN_ESTADO)
          }}
        >
          <XIcon />
        </Button>
      )}
      {actual === NO_ASISTIDO && (
        <Select
          items={JUSTIFICACION}
          value={estado?.startsWith("NO_ASISTIO") ? estado : null}
          disabled={disabled}
          onValueChange={(v) => {
            if (!v) return
            setEligiendoNoAsistido(false)
            onCambiar(v as EstadoEscribible)
          }}
        >
          <SelectTrigger variant="outlined" className="min-w-32" aria-label="Justificación de la ausencia" aria-required>
            <SelectValue placeholder="Seleccione *" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(JUSTIFICACION).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  )
}
