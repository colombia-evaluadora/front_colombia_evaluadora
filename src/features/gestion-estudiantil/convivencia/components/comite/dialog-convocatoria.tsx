import { DatePicker } from "@/components/date-picker"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { CalendarPlusIcon, FloppyDiskIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { formatDateValue, parseDateValue } from "@/lib/date-value"

import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import type { PeriodoComite } from "@/features/gestion-estudiantil/convivencia/api/comite-types"
import { useSesionQuery } from "@/features/gestion-estudiantil/convivencia/api/query/use-comite-query"
import { CampoCasosConvocatoria } from "@/features/gestion-estudiantil/convivencia/components/comite/campo-casos-convocatoria"
import { useConvocatoriaForm } from "@/features/gestion-estudiantil/convivencia/hooks/use-convocatoria-form"
import { LIM } from "@/features/gestion-estudiantil/convivencia/utils/comite"

interface Props {
  /** `convocar`: formulario vacío; un número: id de la convocatoria que se modifica; `null`: cerrado. */
  destino: "convocar" | number | null
  comite: number
  periodo: PeriodoComite
  onClose: () => void
}

interface FormProps extends Omit<Props, "destino"> {
  convocatoria?: NonNullable<ReturnType<typeof useSesionQuery>["data"]>
}

function Formulario({ comite, periodo, convocatoria, onClose }: FormProps) {
  const f = useConvocatoriaForm({ comite, periodo, convocatoria, onClose })
  const tipos = useCatalogo("TIPO_SESION_COMITE")
  const { v, set, errores } = f
  return (
    <>
      <DialogHeader>
        <DialogTitle>{f.editar ? "Modificar convocatoria" : "Convocar sesión"}</DialogTitle>
      </DialogHeader>
      <ErrorNoticeBanner error={f.error} />
      <p className="text-sm text-muted-foreground">
        Período académico: <span className="text-foreground">{periodo.etiqueta || periodo.nombre}</span>
      </p>
      {f.editar && <p className="text-sm text-muted-foreground">Se avisará a los integrantes con usuario con lo que cambie.</p>}
      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
        <ComboOpciones
          id="convocatoria-tipo"
          label="Tipo de sesión"
          required
          size="default"
          todos={false}
          value={v.tipo}
          options={tipos}
          error={errores.tipo}
          onChange={f.elegirTipo}
        />
        <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={Boolean(errores.fecha) || undefined}>
          <FieldLabel htmlFor="convocatoria-fecha">Fecha*</FieldLabel>
          <DatePicker
            id="convocatoria-fecha"
            minDate={parseDateValue(f.limites.min)}
            maxDate={f.limites.max ? parseDateValue(f.limites.max) : undefined}
            value={parseDateValue(v.fecha)}
            onChange={(d) => set({ fecha: d ? formatDateValue(d) : "" })}
          />
          {errores.fecha && <FieldError>{errores.fecha}</FieldError>}
        </Field>
        <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={Boolean(errores.hora) || undefined}>
          <FieldLabel htmlFor="convocatoria-hora">Hora*</FieldLabel>
          <DatePicker id="convocatoria-hora" mode="time" value={v.hora} onChange={(hora) => set({ hora })} />
          {errores.hora && <FieldError>{errores.hora}</FieldError>}
        </Field>
        <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={Boolean(errores.lugar) || undefined}>
          <FieldLabel htmlFor="convocatoria-lugar">Lugar*</FieldLabel>
          <Input placeholder="Agregar"
            id="convocatoria-lugar"
            maxLength={LIM.lugar.max}
            value={v.lugar}
            aria-invalid={Boolean(errores.lugar) || undefined}
            onChange={(e) => set({ lugar: e.target.value })}
          />
          {errores.lugar && <FieldError>{errores.lugar}</FieldError>}
        </Field>
      </div>
      <TextoLargo
        id="convocatoria-objetivo"
        label="Objetivo"
        rows={2}
        max={LIM.objetivo}
        value={v.objetivo}
        error={errores.objetivo}
        onChange={(objetivo) => set({ objetivo })}
      />
      <TextoLargo
        id="convocatoria-orden-dia"
        label="Orden del día"
        rows={3}
        max={LIM.ordenDia}
        value={v.ordenDia}
        error={errores.ordenDia}
        onChange={(ordenDia) => set({ ordenDia })}
      />
      {f.conformacion ? (
        <p className="text-sm text-muted-foreground">Una sesión de Conformación no lleva casos: en ella se elige a los integrantes.</p>
      ) : (
        <CampoCasosConvocatoria id="convocatoria-casos" comite={comite} value={v.casos} onChange={(casos) => set({ casos })} />
      )}
      <DialogFooter className="sm:items-center">
        <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
        <DialogClose render={<Button variant="outline" color="neutral" size="sm" type="button" disabled={f.pending} />}>
          <XIcon data-icon="inline-start" />
          {f.cambio ? "Cancelar" : "Cerrar"}
        </DialogClose>
        <Button size="sm" type="button" disabled={f.pending || !f.cambio} onClick={f.guardar}>
          <IconoCarga cargando={f.pending}>{f.editar ? <FloppyDiskIcon data-icon="inline-start" /> : <CalendarPlusIcon data-icon="inline-start" />}</IconoCarga>
          {f.editar ? "Guardar y avisar" : "Convocar"}
        </Button>
      </DialogFooter>
    </>
  )
}

/** Convocar sesión (G.2.COM.SES.6) y Modificar convocatoria (G.2.COM.SES.6a), en un modal. */
export function DialogConvocatoria({ destino, comite, periodo, onClose }: Props) {
  const id = typeof destino === "number" ? destino : null
  const detalle = useSesionQuery(id)
  return (
    <Dialog open={destino != null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        {id == null ? (
          <Formulario comite={comite} periodo={periodo} onClose={onClose} />
        ) : detalle.isPending ? (
          <Skeleton className="h-96" />
        ) : detalle.isError || !detalle.data ? (
          <ErrorNoticeBanner error={detalle.error ?? true} fallback="No se pudo cargar la convocatoria." />
        ) : (
          <Formulario key={id} comite={comite} periodo={periodo} convocatoria={detalle.data} onClose={onClose} />
        )}
      </DialogContent>
    </Dialog>
  )
}
