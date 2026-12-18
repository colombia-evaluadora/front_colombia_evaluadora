import { CampoAdjunto } from "@/components/campo-adjunto"
import { ArrowsLeftRightIcon, TrashIcon } from "@/components/ui/icons"
import { Badge } from "@/components/ui/badge"

import { DialogoOperacionShell } from "@/features/gestion-estudiantil/commons/components/dialogo-operacion-shell"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import type { PanelSoporte } from "@/features/gestion-estudiantil/convivencia/hooks/use-soportes-accion"
import { formatPeso } from "@/features/gestion-estudiantil/convivencia/utils/soportes"

interface Props {
  panel: PanelSoporte
  motivo: string
  onMotivo: (v: string) => void
  archivo: File | null
  onArchivo: (f: File | null) => void
  errorMotivo?: string
  errorArchivo?: string
  pending: boolean
  onConfirmar: () => void
  onCancelar: () => void
}

/** Modal para retirar o sustituir un soporte (G.2.CAS.ACC.13): soporte actual, archivo nuevo y motivo de 10 a 500 caracteres. */
export function PanelMotivoSoporte({
  panel,
  motivo,
  onMotivo,
  archivo,
  onArchivo,
  errorMotivo,
  errorArchivo,
  pending,
  onConfirmar,
  onCancelar,
}: Props) {
  const sustituir = panel.tipo === "sustituir"
  const s = panel.soporte
  return (
    <DialogoOperacionShell
      titulo={`${sustituir ? "Sustituir soporte" : s.vinculado ? "Quitar la referencia al soporte" : "Retirar soporte"} — ${s.nombre}`}
      onClose={onCancelar}
      error={null}
      pending={pending}
      confirmar={{
        label: sustituir ? "Sustituir soporte" : "Retirar soporte",
        icon: sustituir ? <ArrowsLeftRightIcon data-icon="inline-start" /> : <TrashIcon data-icon="inline-start" />,
        color: sustituir ? undefined : "destructive",
        onClick: onConfirmar,
      }}
    >
      {/* G.2.CAS.ACC.13: «Soporte actual:» en línea; un nombre largo se trunca (completo en el title) sin ensanchar el modal. */}
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="shrink-0 text-muted-foreground">Soporte actual:</span>
        <span className="flex min-w-0 max-w-full flex-1 items-center gap-2">
          <span className="min-w-0 truncate font-medium" title={s.nombre}>
            {s.nombre}
          </span>
          <span className="shrink-0 text-muted-foreground tabular-nums">{formatPeso(s.peso)}</span>
          <Badge variant="soft" color={s.vinculado ? "info" : "success"} className="shrink-0">
            {s.vinculado ? "Vinculado del caso" : "Cargado"}
          </Badge>
        </span>
      </div>
      {sustituir && (
        <CampoAdjunto
          id="soporte-sustituto"
          label="Archivo sustituto"
          required
          archivos={archivo ? [archivo] : []}
          onChange={(a) => onArchivo((a[0] as File | undefined) ?? null)}
          error={errorArchivo}
          disabled={pending}
        />
      )}
      <TextoLargo
        id="soporte-motivo"
        label={sustituir ? "Motivo de la sustitución" : "Motivo del retiro"}
        required
        max={500}
        rows={3}
        value={motivo}
        onChange={onMotivo}
        error={errorMotivo}
        descripcion="De 10 a 500 caracteres."
      />
      <p className="text-xs text-muted-foreground">
        {sustituir
          ? "La versión anterior queda en «Versiones anteriores» para consulta autorizada de auditoría; no se borra el archivo."
          : s.vinculado
            ? "Al quitar la referencia no se borra el archivo del caso."
            : "El soporte retirado queda en «Versiones anteriores» para consulta autorizada de auditoría; no se borra el archivo."}
      </p>
    </DialogoOperacionShell>
  )
}
