import { useState } from "react"
import { z } from "zod"

import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CheckCircleIcon, FloppyDiskIcon, PaperPlaneTiltIcon, XIcon } from "@/components/ui/icons"
import { useAppForm } from "@/lib/forms"

import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { useCambiarCustodia, useConfirmarRecepcion, useRegistrarEntrega } from "@/features/gestion-estudiantil/inclusion/historia/api/mutations"
import type { HistoriaObjetivo } from "@/features/gestion-estudiantil/inclusion/historia/api/types"
import { useCustodiosQuery, useHistoriaQuery } from "@/features/gestion-estudiantil/inclusion/historia/api/use-historia-query"
import { mensajePiar } from "@/features/gestion-estudiantil/inclusion/piar/utils/errores-piar"

export type DialogoHistoria =
  | { tipo: "custodia"; objetivo: HistoriaObjetivo; actual?: number | null }
  | { tipo: "recepcion"; objetivo: HistoriaObjetivo }
  | { tipo: "entrega"; objetivo: HistoriaObjetivo }

type Aviso = { id: number; message: string } | null
const aviso = (e: unknown): Aviso => ({ id: Date.now(), message: mensajePiar(e, "historia escolar") })

function Pie({ pendiente, etiqueta, icono, onConfirmar, obligatorios = true }: { pendiente: boolean; etiqueta: string; icono: React.ReactNode; onConfirmar: () => void; obligatorios?: boolean }) {
  return (
    <DialogFooter className="sm:items-center">
      {obligatorios && <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>}
      <DialogClose render={<Button variant="outline" color="neutral" size="sm" type="button" />}>
        <XIcon data-icon="inline-start" />
        Cancelar
      </DialogClose>
      <Button size="sm" type="button" disabled={pendiente} onClick={onConfirmar}>
        <IconoCarga cargando={pendiente}>{icono}</IconoCarga>
        {etiqueta}
      </Button>
    </DialogFooter>
  )
}

/** G.4.HIS.3: el selector lista a los profesionales de orientación de la sede y jornada del estudiante. */
function Custodia({ objetivo, actual, onClose }: { objetivo: HistoriaObjetivo; actual?: number | null; onClose: () => void }) {
  const mutacion = useCambiarCustodia()
  const { data: opciones = [], isError, error: errorOpciones } = useCustodiosQuery(objetivo.id)
  const [funcionario, setFuncionario] = useState(actual != null ? String(actual) : "")
  const [tocado, setTocado] = useState(false)
  const [error, setError] = useState<Aviso>(null)

  async function guardar() {
    setTocado(true)
    if (!funcionario) return
    try {
      await mutacion.mutateAsync({ id: objetivo.id, funcionario: Number(funcionario) })
      onClose()
    } catch (e) {
      setError(aviso(e))
    }
  }
  return (
    <>
      <DialogHeader>
        <DialogTitle>Cambiar responsable de custodia — {objetivo.estudiante}</DialogTitle>
      </DialogHeader>
      <NoticeBanner notice={error ?? (isError ? aviso(errorOpciones) : null)} onClose={() => setError(null)} variant="error" />
      <ComboOpciones
        id="historia-custodia"
        label="Responsable de custodia"
        required
        todos={false}
        value={funcionario}
        options={opciones}
        onChange={setFuncionario}
        placeholder="Seleccione"
        error={tocado && !funcionario ? "Responsable de custodia es obligatorio." : undefined}
        size="default"
      />
      <Pie pendiente={mutacion.isPending} etiqueta="Guardar" icono={<FloppyDiskIcon data-icon="inline-start" />} onConfirmar={guardar} />
    </>
  )
}

/** G.4.HIS.4: observación opcional de 0 a 500 caracteres. */
function Recepcion({ objetivo, onClose }: { objetivo: HistoriaObjetivo; onClose: () => void }) {
  const mutacion = useConfirmarRecepcion()
  const [error, setError] = useState<Aviso>(null)
  const form = useAppForm({
    defaultValues: { observacion: "" },
    validators: { onSubmit: z.object({ observacion: z.string().max(500, "La observación admite hasta 500 caracteres.") }) },
    onSubmit: async ({ value }) => {
      try {
        await mutacion.mutateAsync({ id: objetivo.id, observacion: value.observacion })
        onClose()
      } catch (e) {
        setError(aviso(e))
      }
    },
  })
  // La fila del listado no trae el origen del traslado: sale del detalle.
  const o = useHistoriaQuery(objetivo.id).data?.recepcion
  return (
    <>
      <DialogHeader>
        <DialogTitle>Confirmar recepción de la historia escolar — {objetivo.estudiante}</DialogTitle>
        {o && <DialogDescription>Historia enviada por {o.establecimiento_origen} el {formatFecha(o.enviada_en)}.</DialogDescription>}
      </DialogHeader>
      <NoticeBanner notice={error} onClose={() => setError(null)} variant="error" />
      <form.AppField name="observacion">{(f) => <f.TextareaField kind="texto-largo" label="Observación" maxLength={500} />}</form.AppField>
      <Pie
        pendiente={mutacion.isPending}
        etiqueta="Confirmar recepción"
        icono={<CheckCircleIcon data-icon="inline-start" />}
        obligatorios={false}
        onConfirmar={() => form.handleSubmit()}
      />
    </>
  )
}

/** G.4.HIS.5: fecha no posterior a hoy y medio de la lista; con «Otro» pide el texto. */
function Entrega({ objetivo, onClose }: { objetivo: HistoriaObjetivo; onClose: () => void }) {
  const mutacion = useRegistrarEntrega()
  const medios = useCatalogo("MEDIO_ENTREGA_HISTORIA")
  const [error, setError] = useState<Aviso>(null)
  // La regla se decide por el código del catálogo (TLISTA_VALOR.VALOR), no por la etiqueta.
  const esOtro = (medio: string) => medios.find((m) => m.value === medio)?.codigo === "OTRO"
  const form = useAppForm({
    defaultValues: { fecha: "", medio: "", otro: "" },
    validators: {
      onSubmit: ({ value }) => {
        const fields: Record<string, string> = {}
        if (!value.fecha) fields.fecha = "La fecha de entrega es obligatoria."
        if (!value.medio) fields.medio = "El medio de entrega es obligatorio."
        const otro = value.otro.trim()
        if (esOtro(value.medio) && (otro.length < 3 || otro.length > 100)) fields.otro = "Indique el medio, de 3 a 100 caracteres."
        return Object.keys(fields).length ? { fields } : undefined
      },
    },
    onSubmit: async ({ value }) => {
      try {
        await mutacion.mutateAsync({ id: objetivo.id, fecha: value.fecha, medio: Number(value.medio), otro: esOtro(value.medio) ? value.otro.trim() : null })
        onClose()
      } catch (e) {
        setError(aviso(e))
      }
    },
  })
  return (
    <>
      <DialogHeader>
        <DialogTitle>Registrar entrega de la historia escolar — {objetivo.estudiante}</DialogTitle>
      </DialogHeader>
      <NoticeBanner notice={error} onClose={() => setError(null)} variant="error" />
      <form.AppField name="fecha">{(f) => <f.DateField label="Fecha de entrega" required maxDate={new Date()} />}</form.AppField>
      <form.AppField name="medio">{(f) => <f.SelectField label="Medio de entrega" required options={medios} placeholder="Seleccione" />}</form.AppField>
      <form.Subscribe selector={(s) => esOtro(s.values.medio)}>
        {(otro) => otro && <form.AppField name="otro">{(f) => <f.TextField label="Otro medio de entrega" required maxLength={100} />}</form.AppField>}
      </form.Subscribe>
      <Pie pendiente={mutacion.isPending} etiqueta="Registrar entrega" icono={<PaperPlaneTiltIcon data-icon="inline-start" />} onConfirmar={() => form.handleSubmit()} />
    </>
  )
}

/** HIS.3, HIS.4 y HIS.5. Los errores del backend (22023, 42501) se muestran tal cual en el aviso del modal. */
export function DialogosHistoria({ dialogo, onClose }: { dialogo: DialogoHistoria | null; onClose: () => void }) {
  return (
    <Dialog open={dialogo != null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        {dialogo?.tipo === "custodia" && <Custodia objetivo={dialogo.objetivo} actual={dialogo.actual} onClose={onClose} />}
        {dialogo?.tipo === "recepcion" && <Recepcion objetivo={dialogo.objetivo} onClose={onClose} />}
        {dialogo?.tipo === "entrega" && <Entrega objetivo={dialogo.objetivo} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}
