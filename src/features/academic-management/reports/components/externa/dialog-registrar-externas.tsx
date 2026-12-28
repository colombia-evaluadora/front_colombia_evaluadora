import * as React from "react"

import { NoticeBanner } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { useRotuloArea } from "@/features/academic-management/reports/lib/rotulo-area-context"
import { SelectOpciones } from "@/components/select-opciones"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CheckIcon, InfoIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"

import { useRegistrarNotasExternasMutation } from "@/features/academic-management/reports/api/mutations/use-externa"
import { useSubirSoporteExternaMutation } from "@/features/academic-management/reports/api/mutations/use-subir-soporte-externa"
import { usePlanillaExternaQuery } from "@/features/academic-management/reports/api/query/use-externa-query"
import type { NotaExternaRegistro } from "@/features/academic-management/reports/api/types/externa"
import { FilaRegistroExterna } from "@/features/academic-management/reports/components/externa/fila-registro-externa"
import { avisoError } from "@/features/academic-management/reports/utils/aviso-error"
import {
  BORRADOR_VACIO,
  borradorTieneDatos,
  claveFilaExterna,
  erroresBorrador,
  formatoExternaLegible,
  parsearNotaExterna,
  type BorradorExterna,
  type ErroresExterna,
} from "@/features/academic-management/reports/utils/formato-externa"

export interface PeriodoExterna {
  id: number
  nombre: string
}

interface DialogRegistrarExternasProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  grupoId: number
  grupoEtiqueta: string
  /** Períodos reales a la vista: con varios, el modal deja elegir. */
  periodos: PeriodoExterna[]
}

const encabezados = (rotuloArea: string) => ["Estudiante", rotuloArea, "Nota", "Soporte", "Observación"]

function ContenidoRegistrar({ onOpenChange, grupoId, grupoEtiqueta, periodos }: Omit<DialogRegistrarExternasProps, "open">) {
  const { notify } = useNotify()
  const rotuloArea = useRotuloArea()
  const [periodoId, setPeriodoId] = React.useState(periodos[0]?.id ?? 0)
  const [borradores, setBorradores] = React.useState<Record<string, BorradorExterna>>({})
  const [intentado, setIntentado] = React.useState(false)
  const [error, setError] = React.useState<{ id: number; message: string } | null>(null)

  const planilla = usePlanillaExternaQuery({ grupoId, periodoId }, periodoId > 0)
  const subir = useSubirSoporteExternaMutation()
  const registrar = useRegistrarNotasExternasMutation()
  const ocupado = subir.isPending || registrar.isPending

  const filas = planilla.data ?? []
  const periodo = periodos.find((p) => p.id === periodoId)
  const institucion = [...new Set(filas.map((f) => f.institucion).filter(Boolean))].join(", ")
  const formatos = [...new Set(filas.map(formatoExternaLegible))].join(", ")
  const borradorDe = (clave: string) => borradores[clave] ?? BORRADOR_VACIO
  const hayCambios = Object.values(borradores).some(borradorTieneDatos)

  const erroresPorFila = new Map<string, ErroresExterna>()
  for (const fila of filas) {
    const clave = claveFilaExterna(fila)
    const borrador = borradorDe(clave)
    if (fila.notaExternaId != null || !borradorTieneDatos(borrador)) continue
    const errores = erroresBorrador(fila, borrador)
    if (Object.keys(errores).length > 0) erroresPorFila.set(clave, errores)
  }

  function cambiar(clave: string, parcial: Partial<BorradorExterna>) {
    const archivoNuevo = "archivo" in parcial ? { archivoId: null } : {}
    setBorradores((prev) => ({ ...prev, [clave]: { ...(prev[clave] ?? BORRADOR_VACIO), ...archivoNuevo, ...parcial } }))
  }

  function archivoDeOtraArea(matriculaId: number, clave: string) {
    for (const fila of filas) {
      const otra = claveFilaExterna(fila)
      const archivo = borradores[otra]?.archivo
      if (fila.matriculaId === matriculaId && otra !== clave && archivo) return { archivo, asignatura: fila.asignatura }
    }
    return null
  }

  async function guardar() {
    setIntentado(true)
    const aGuardar = filas.filter((f) => f.notaExternaId == null && borradorTieneDatos(borradorDe(claveFilaExterna(f))))
    if (aGuardar.length === 0 || erroresPorFila.size > 0) return
    try {
      const ids = new Map<File, number>()
      for (const fila of aGuardar) {
        const { archivo, archivoId } = borradorDe(claveFilaExterna(fila))
        if (archivo && archivoId != null) ids.set(archivo, archivoId)
      }
      const porSubir = [...new Set(aGuardar.map((f) => borradorDe(claveFilaExterna(f)).archivo!))].filter((a) => !ids.has(a))
      const subidas = await Promise.allSettled(porSubir.map((archivo) => subir.mutateAsync(archivo)))
      subidas.forEach((resultado, i) => {
        if (resultado.status === "fulfilled") ids.set(porSubir[i], resultado.value)
      })
      setBorradores((prev) =>
        Object.fromEntries(
          Object.entries(prev).map(([clave, b]) => [clave, b.archivo && ids.has(b.archivo) ? { ...b, archivoId: ids.get(b.archivo)! } : b]),
        ),
      )
      const fallida = subidas.find((r) => r.status === "rejected")
      if (fallida) {
        setError(avisoError(fallida.reason))
        return
      }
      const registros: NotaExternaRegistro[] = aGuardar.map((fila) => {
        const borrador = borradorDe(claveFilaExterna(fila))
        return {
          matriculaId: fila.matriculaId,
          asignaturaId: fila.asignaturaId,
          nota: fila.esNumerico ? parsearNotaExterna(borrador.nota) : null,
          escalaValoracionId: fila.esNumerico ? null : Number(borrador.valoracionId),
          archivoId: ids.get(borrador.archivo!)!,
          observacion: borrador.observacion,
        }
      })
      await registrar.mutateAsync({ grupoId, periodoId, filas: registros })
      notify(registros.length === 1 ? "Nota externa registrada." : `${registros.length} notas externas registradas.`)
      onOpenChange(false)
    } catch (e) {
      setError(avisoError(e))
    }
  }

  return (
    <DialogContent className="sm:max-w-6xl">
      <DialogHeader>
        <DialogTitle>
          Registrar notas externas — {grupoEtiqueta} · {periodo?.nombre ?? ""}
        </DialogTitle>
        <DialogDescription>
          {institucion ? `Institución externa: ${institucion}` : "Institución externa"}
          {formatos && ` · Formato de calificación: ${formatos}`}
        </DialogDescription>
      </DialogHeader>

      {periodos.length > 1 && (
        <SelectOpciones
          id="externa-periodo"
          aria-label="Período"
          variant="outlined"
          className="w-64"
          opciones={periodos.map((p) => ({ value: String(p.id), label: p.nombre }))}
          value={String(periodoId)}
          disabled={ocupado}
          onValueChange={(valor) => {
            setPeriodoId(Number(valor))
            setBorradores({})
            setIntentado(false)
          }}
        />
      )}

      {error && <NoticeBanner notice={error} onClose={() => setError(null)} variant="error" />}

      <div className="max-h-[55vh] overflow-auto rounded-md border border-input">
        {planilla.isPending ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Cargando áreas externas…</p>
        ) : planilla.isError ? (
          <p className="py-8 text-center text-sm text-red">{getErrorMessage(planilla.error)}</p>
        ) : filas.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">El grupo no tiene áreas en institución externa.</p>
        ) : (
          <table className="w-full min-w-max text-sm">
            <thead className="border-b bg-muted/10">
              <tr>
                {encabezados(rotuloArea).map((titulo) => (
                  <th key={titulo} className="px-3 py-2 text-left font-bold">
                    {titulo}
                    {(titulo === "Nota" || titulo === "Soporte") && <span className="text-red">*</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filas.map((fila) => {
                const clave = claveFilaExterna(fila)
                return (
                  <FilaRegistroExterna
                    key={clave}
                    fila={fila}
                    borrador={borradorDe(clave)}
                    errores={intentado || borradorTieneDatos(borradorDe(clave)) ? erroresPorFila.get(clave) : undefined}
                    archivoDeOtraArea={archivoDeOtraArea(fila.matriculaId, clave)}
                    disabled={ocupado}
                    onChange={(parcial) => cambiar(clave, parcial)}
                  />
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <Alert variant="info">
        <InfoIcon />
        <AlertDescription>Un mismo archivo puede servir para varias filas del estudiante.</AlertDescription>
      </Alert>

      <DialogFooter className="sm:items-center">
        <span className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</span>
        <Button type="button" variant="outline" color="neutral" disabled={ocupado} onClick={() => onOpenChange(false)}>
          <XIcon data-icon="inline-start" />
          {hayCambios ? "Cancelar" : "Cerrar"}
        </Button>
        <Button type="button" color="primary" disabled={!hayCambios || ocupado} onClick={() => void guardar()}>
          {ocupado ? <SpinnerIcon className="animate-spin" data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
          Guardar notas externas
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}

export function DialogRegistrarExternas({ open, onOpenChange, ...resto }: DialogRegistrarExternasProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <ContenidoRegistrar onOpenChange={onOpenChange} {...resto} />}
    </Dialog>
  )
}
