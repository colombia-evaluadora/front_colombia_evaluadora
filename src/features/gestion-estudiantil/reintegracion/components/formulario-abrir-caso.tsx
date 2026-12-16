import { Field, FieldLabel } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { LockIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"

import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { SeccionPlegable } from "@/features/gestion-estudiantil/commons/components/seccion-plegable"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { CamposRazones } from "@/features/gestion-estudiantil/reintegracion/components/campos-razones"
import type { useAbrirCasoForm } from "@/features/gestion-estudiantil/reintegracion/hooks/use-abrir-caso-form"
import { MOTIVO_APERTURA_MAX } from "@/features/gestion-estudiantil/reintegracion/utils/razones"
import { MarcoOpciones } from "@/components/marco-opciones"

/** Campos de «Abrir caso» (G.9.ABR.1). Origen y Fecha de apertura son de solo lectura: los fija el sistema. */
export function FormularioAbrirCaso({ f }: { f: ReturnType<typeof useAbrirCasoForm> }) {
  return (
    // En pantallas anchas, Estudiante (mitad) + Origen + Fecha de apertura en una sola línea.
    <div className="grid grid-cols-1 gap-4 pb-6 sm:grid-cols-2 lg:grid-cols-4">
      <div className="sm:col-span-2 lg:col-span-4">
        <ErrorNoticeBanner error={f.errorBackend} />
      </div>
      <div className="sm:col-span-2">
        <ComboOpciones
          id="reintegracion-abrir-estudiante"
          label="Estudiante"
          required
          size="default"
          todos={false}
          disabled={f.sinEstablecimiento}
          placeholder={f.sinEstablecimiento ? "No hay sedes en su alcance" : "Buscar estudiante"}
          value={f.matricula}
          options={f.matriculaOpciones}
          error={f.error("matricula")}
          onInputChange={f.onBuscarMatricula}
          onChange={f.elegirMatricula}
        />
      </div>
      <Field orientation="vertical" variant="outlined" className="gap-2">
        <FieldLabel htmlFor="reintegracion-abrir-origen">Origen</FieldLabel>
        <div className="relative">
          <Input placeholder="Agregar" id="reintegracion-abrir-origen" value={f.origenNombre} readOnly disabled className="pr-9" />
          <LockIcon aria-hidden className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
        </div>
      </Field>
      <Field orientation="vertical" variant="outlined" className="gap-2">
        <FieldLabel htmlFor="reintegracion-abrir-fecha">Fecha de apertura</FieldLabel>
        <div className="relative">
          <Input placeholder="Agregar" id="reintegracion-abrir-fecha" value={f.fechaApertura} readOnly disabled className="pr-9" />
          <LockIcon aria-hidden className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
        </div>
      </Field>
      <div className="sm:col-span-2 lg:col-span-4">
        <TextoLargo
          id="reintegracion-abrir-motivo"
          label="Motivo de apertura"
          required
          rows={4}
          max={MOTIVO_APERTURA_MAX}
          value={f.motivo}
          error={f.error("motivo")}
          onChange={f.setMotivo}
        />
      </div>
      <div className="flex flex-col gap-1 lg:col-span-2">
        <ComboOpciones
          id="reintegracion-abrir-profesional"
          label="Profesional de trabajo social"
          required
          size="default"
          todos={false}
          disabled={!f.matricula}
          placeholder={f.matricula ? "Seleccione" : "Elija un estudiante primero"}
          value={f.profesional}
          options={f.profesionalOpciones}
          error={f.error("profesional")}
          description="Con rol Profesional de trabajo social activo en la Sede y Jornada de la matrícula."
          onChange={f.setProfesional}
        />
      </div>
      <MarcoOpciones
        id="reintegracion-abrir-alta"
        className="self-start lg:col-span-2"
        descripcion="Marcado, el caso pide la validación del Administrador del establecimiento al terminar el Diagnóstico."
      >
        <label className="flex items-center gap-3">
          <Switch round checked={f.alta} onCheckedChange={f.setAlta} />
          Alta complejidad
        </label>
      </MarcoOpciones>
      <div className="sm:col-span-2 lg:col-span-4">
        <SeccionPlegable titulo="Razones del abandono" subtitulo="Opcionales al abrir el caso; se piden al pasar a Diagnóstico" encuadrada comoSeccion contentClassName="p-4">
          <CamposRazones
            id="reintegracion-abrir"
            opciones={f.razonesOpciones}
            value={f.razones}
            onChange={f.setRazones}
            errorOtraRazon={f.error("otraRazon")}
          />
        </SeccionPlegable>
      </div>
      <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-4">Los campos marcados con * son obligatorios</p>
    </div>
  )
}
