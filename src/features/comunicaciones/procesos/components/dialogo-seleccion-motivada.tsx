import { useState } from "react"

import { CampoArchivo } from "@/components/campo-archivo"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { CheckIcon, XIcon } from "@/components/ui/icons"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import {
  ESTADO_POSTULACION_LABEL,
  useCandidaturasQuery,
  usePostulacionesQuery,
  useSeleccionMotivada,
} from "@/features/comunicaciones/procesos/api/procesos"
import type { EleccionProceso, EstadoPostulacion } from "@/features/comunicaciones/procesos/api/procesos"
import { ESTADO_POSTULACION_COLOR } from "@/features/comunicaciones/procesos/components/postulaciones/postulaciones-labels"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"

const MAX_MOTIVACION = 500

interface Fila {
  id: number
  nombre: string
  detalle: string | null
  estado: EstadoPostulacion
}

/**
 * M.4.COM.3 Selección motivada por el responsable (Informe 9.7): casillas sobre las candidaturas, solo las
 * habilitadas se pueden marcar (las demás se ven deshabilitadas con su estado). «n de N cupos» arriba; con
 * más marcadas que cupos el exceso va en rojo y no se registra (M.4.COM.3a). Motivación (1-500) y soporte
 * obligatorios; el soporte va por file-service (`useSeleccionMotivada`).
 *
 * El servidor pide la condición de cada persona: las primeras marcadas ocupan los cupos de titular y las
 * siguientes los de suplente, en el orden en que se marcaron. La lista completa de postulaciones solo la
 * puede leer el administrador; si no se puede leer, se muestran las candidaturas habilitadas.
 */
export function DialogoSeleccionMotivada({ e, onCerrar, onHecho }: { e: EleccionProceso; onCerrar: () => void; onHecho: (m: string) => void }) {
  const postulaciones = usePostulacionesQuery(e.id, true)
  const candidaturas = useCandidaturasQuery(e.id)
  const seleccion = useSeleccionMotivada()
  const [marcadas, setMarcadas] = useState<number[]>([])
  const [motivacion, setMotivacion] = useState("")
  const [soporte, setSoporte] = useState<File | null>(null)
  const [intento, setIntento] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const filas: Fila[] = postulaciones.data?.length
    ? postulaciones.data
        .filter((p) => p.estado !== "BORRADOR")
        .map((p) => ({ id: p.id, nombre: p.nombre, detalle: p.propuestoPor ? `Propuesto por ${p.propuestoPor}` : null, estado: p.estado }))
    : (candidaturas.data ?? []).map((c) => ({ id: c.id, nombre: c.nombre, detalle: null, estado: "HABILITADA" as const }))
  const cargando = postulaciones.isPending && candidaturas.isPending
  const habilitadas = filas.filter((f) => f.estado === "HABILITADA")
  const cupos = e.titulares + e.suplentes
  const excede = marcadas.length > cupos
  const faltaMotivo = !motivacion.trim()
  const textoCupos = `${marcadas.length} de ${cupos} ${cupos === 1 ? "cupo" : "cupos"}`

  const alternar = (id: number, si: boolean) =>
    setMarcadas((prev) => (si ? [...prev, id] : prev.filter((x) => x !== id)))
  const todas = habilitadas.length > 0 && habilitadas.every((f) => marcadas.includes(f.id))
  const algunas = marcadas.length > 0 && !todas

  const registrar = () => {
    setIntento(true)
    setError(null)
    if (!marcadas.length || excede || faltaMotivo || !soporte) return
    const personas = marcadas.map((id, i) => ({ POSTULACION: id, CONDICION: i < e.titulares ? "TITULAR" : "SUPLENTE" }))
    seleccion.mutate(
      { eleccion: e.id, personas, motivacion: motivacion.trim(), soporte },
      { onSuccess: () => onHecho("Selección registrada; nueva versión del acta."), onError: (x) => setError(getErrorMessage(x)) },
    )
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !seleccion.isPending && onCerrar()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Selección motivada: {e.nombre}</DialogTitle>
        </DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Candidaturas habilitadas</h3>
              <Badge variant="soft" color={excede ? "destructive" : "info"} className="tabular-nums">{textoCupos}</Badge>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th scope="col" className="w-10 px-2 py-2">
                    <Checkbox
                      aria-label="Seleccionar todas las habilitadas"
                      checked={todas}
                      indeterminate={algunas}
                      disabled={!habilitadas.length || seleccion.isPending}
                      onCheckedChange={(si) => setMarcadas(si ? habilitadas.map((f) => f.id) : [])}
                    />
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">Candidato</th>
                  <th scope="col" className="px-2 py-2 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody>
                {cargando ? (
                  <tr><td colSpan={3} className="px-2 py-3 text-muted-foreground">Cargando candidaturas…</td></tr>
                ) : !filas.length ? (
                  <tr><td colSpan={3} className="px-2 py-3 text-muted-foreground">No hay candidaturas habilitadas.</td></tr>
                ) : filas.map((f) => {
                  const habilitada = f.estado === "HABILITADA"
                  const marcada = marcadas.includes(f.id)
                  // M.4.COM.3a: las marcadas después del último cupo son el exceso.
                  const sobra = marcada && marcadas.indexOf(f.id) >= cupos
                  return (
                    <tr key={f.id} className={cn("border-b", marcada && "bg-blue-22", sobra && "bg-red-22")}>
                      <td className="px-2 py-2">
                        <Checkbox
                          aria-label={`Seleccionar a ${f.nombre}`}
                          checked={marcada}
                          disabled={!habilitada || seleccion.isPending}
                          aria-invalid={sobra || undefined}
                          onCheckedChange={(si) => alternar(f.id, !!si)}
                        />
                      </td>
                      <td className={cn("px-2 py-2", !habilitada && "opacity-50")}>
                        <p className={cn(sobra && "text-red")}>{f.nombre}</p>
                        {f.detalle && <p className="text-xs text-muted-foreground">{f.detalle}</p>}
                      </td>
                      <td className="px-2 py-2">
                        <Badge variant="soft" color={habilitada ? ESTADO_POSTULACION_COLOR[f.estado] : "neutral"}>
                          {ESTADO_POSTULACION_LABEL[f.estado]}
                        </Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {excede && <p role="alert" className="text-sm text-red">Seleccionó más personas que cupos. Deje {cupos}.</p>}
            {intento && !marcadas.length && <p className="text-xs text-red">Seleccione al menos una candidatura.</p>}
          </div>
          <Field variant="outlined" data-invalid={(intento && faltaMotivo) || undefined}>
            <FieldLabel htmlFor="seleccion-motivacion">Motivación <span className="text-red">*</span></FieldLabel>
            <Textarea
              id="seleccion-motivacion"
              className={TEXTAREA_OUTLINED}
              value={motivacion}
              maxLength={MAX_MOTIVACION}
              disabled={seleccion.isPending}
              aria-invalid={(intento && faltaMotivo) || undefined}
              onChange={(x) => setMotivacion(x.target.value)}
            />
            <CharacterCounter value={motivacion} max={MAX_MOTIVACION} />
          </Field>
          <CampoArchivo
            id="seleccion-soporte"
            label="Soporte"
            required
            archivo={soporte}
            onChange={setSoporte}
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            error={intento && !soporte ? "Adjunte el soporte de la selección." : undefined}
            disabled={seleccion.isPending}
          />
        </div>
        <DialogFooter className="items-center">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con <span className="text-red">*</span> son obligatorios.</p>
          <Button variant="outline" color="neutral" disabled={seleccion.isPending} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button disabled={seleccion.isPending || excede} onClick={registrar}>
            <CheckIcon data-icon="inline-start" />
            Registrar selección
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
