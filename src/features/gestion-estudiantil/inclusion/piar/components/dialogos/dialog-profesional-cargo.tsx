import { useEffect, useState } from "react"

import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { XIcon } from "@/components/ui/icons"

import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"
import { useProfesionalCargoMutation } from "@/features/gestion-estudiantil/inclusion/piar/api/mutations/profesional-cargo"
import { useFuncionariosCargoQuery } from "@/features/gestion-estudiantil/inclusion/piar/api/query/use-piar-query"
import type { PiarRow } from "@/features/gestion-estudiantil/inclusion/piar/api/types"
import { mensajePiar } from "@/features/gestion-estudiantil/inclusion/piar/utils/errores-piar"

/** `tomar` = ASG.4; `asignar` = ASG.1 (uno, o ASG.3 con varios estudiantes). */
export type DialogoProfesional = { tipo: "asignar"; filas: PiarRow[] } | { tipo: "tomar"; fila: PiarRow }

interface Props {
  dialogo: DialogoProfesional | null
  onClose: () => void
  onHecho?: () => void
}

const detalle = (f: PiarRow) => `${f.estudiante_nombre} · ${f.grado_grupo}${f.condicion ? ` · ${f.condicion}` : ""}`

function Asignar({ filas, onClose, onHecho }: { filas: PiarRow[]; onClose: () => void; onHecho?: () => void }) {
  const mutacion = useProfesionalCargoMutation()
  const [funcionario, setFuncionario] = useState("")
  const [busqueda, setBusqueda] = useState("")
  const [error, setError] = useState<{ id: number; message: string } | null>(null)
  const [tocado, setTocado] = useState(false)

  const uno = filas.length === 1
  const reasigna = uno && filas[0].fk_tfuncionario_cargo != null
  // El endpoint de opciones es por estudiante: con varios se usa el primero (misma sede y jornada, ASG.3).
  const { data: opciones = [], isError, error: errorOpciones } = useFuncionariosCargoQuery(filas[0]?.fk_tmatricula ?? null, busqueda)

  // Un solo profesional en la sede y jornada: viene preseleccionado (ASG.1).
  useEffect(() => {
    if (!funcionario && !busqueda && opciones.length === 1) setFuncionario(opciones[0].value)
  }, [opciones, funcionario, busqueda])

  const faltante = tocado && !funcionario ? "Profesional de orientación a cargo es obligatorio." : undefined

  async function confirmar() {
    setTocado(true)
    if (!funcionario) return
    try {
      await mutacion.mutateAsync(
        uno
          ? { tipo: "asignar", matricula: filas[0].fk_tmatricula, funcionario: Number(funcionario) }
          : { tipo: "varios", matriculas: filas.map((f) => f.fk_tmatricula), funcionario: Number(funcionario) },
      )
      onHecho?.()
      onClose()
    } catch (e) {
      setError({ id: Date.now(), message: mensajePiar(e) })
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {reasigna ? "Reasignar" : "Asignar"} profesional a cargo — {uno ? filas[0].estudiante_nombre : `${filas.length} estudiantes`}
        </DialogTitle>
        <DialogDescription render={<div />}>
          {uno ? (
            detalle(filas[0])
          ) : (
            <ul className="grid gap-0.5">
              {filas.map((f) => (
                <li key={f.fk_tmatricula}>{detalle(f)}</li>
              ))}
            </ul>
          )}
        </DialogDescription>
      </DialogHeader>
      <NoticeBanner notice={error ?? (isError ? { id: 1, message: mensajePiar(errorOpciones) } : null)} onClose={() => setError(null)} variant="error" />
      <ComboOpciones
        id="piar-profesional-cargo"
        label="Profesional de orientación a cargo"
        required
        todos={false}
        value={funcionario}
        options={opciones}
        onChange={setFuncionario}
        onInputChange={setBusqueda}
        placeholder="Seleccione"
        error={faltante}
        size="default"
      />
      <DialogFooter className="sm:items-center">
        <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
        <DialogClose render={<Button variant="outline" color="neutral" size="sm" type="button" />}>
          <XIcon data-icon="inline-start" />
          Cancelar
        </DialogClose>
        <Button size="sm" type="button" disabled={mutacion.isPending} onClick={confirmar}>
          <IconoCarga cargando={mutacion.isPending} />
          {reasigna ? "Reasignar" : "Asignar"}
        </Button>
      </DialogFooter>
    </>
  )
}

function Tomar({ fila, onClose, onHecho }: { fila: PiarRow; onClose: () => void; onHecho?: () => void }) {
  const mutacion = useProfesionalCargoMutation()
  const [error, setError] = useState<{ id: number; message: string } | null>(null)

  async function confirmar() {
    try {
      await mutacion.mutateAsync({ tipo: "tomar", matricula: fila.fk_tmatricula })
      onHecho?.()
      onClose()
    } catch (e) {
      setError({ id: Date.now(), message: mensajePiar(e) })
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Tomar a cargo — {fila.estudiante_nombre}</DialogTitle>
        <DialogDescription>
          {fila.estudiante_nombre} ({fila.grado_grupo}
          {fila.condicion ? ` · ${fila.condicion}` : ""}) quedará a su cargo como Profesional de orientación.
        </DialogDescription>
      </DialogHeader>
      <NoticeBanner notice={error} onClose={() => setError(null)} variant="error" />
      <DialogFooter>
        <DialogClose render={<Button variant="outline" color="neutral" size="sm" type="button" />}>
          <XIcon data-icon="inline-start" />
          Cancelar
        </DialogClose>
        <Button size="sm" type="button" disabled={mutacion.isPending} onClick={confirmar}>
          <IconoCarga cargando={mutacion.isPending} />
          Tomar a cargo
        </Button>
      </DialogFooter>
    </>
  )
}

/** ASG.1, ASG.3 y ASG.4. Los errores del backend (22023, 42501) se muestran tal cual en el aviso del modal. */
export function DialogProfesionalCargo({ dialogo, onClose, onHecho }: Props) {
  return (
    <Dialog open={dialogo != null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        {dialogo?.tipo === "asignar" && <Asignar filas={dialogo.filas} onClose={onClose} onHecho={onHecho} />}
        {dialogo?.tipo === "tomar" && <Tomar fila={dialogo.fila} onClose={onClose} onHecho={onHecho} />}
      </DialogContent>
    </Dialog>
  )
}
