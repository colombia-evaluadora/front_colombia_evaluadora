import { useState } from "react"
import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import {
  TableScreen,
  TableScreenBody,
  TableScreenFooter,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { CheckIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { EsqueletoFormulario } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/esqueleto-formulario"
import { paths } from "@/config/paths"
import { ROTULO_ACTIVIDAD_FALLBACK } from "@/features/planeador/api/query/use-rotulo-actividad-query"
import { concordancia, enMinuscula } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"

import type { ActividadTab } from "@/features/planeador/api/query/use-actividades-tabs-query"
import { EditarActividadForm, type ResultadoGuardadoActividad } from "@/features/planeador/components/forms/form-editar-actividad"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import { useCrearActividad } from "@/features/planeador/hooks/use-crear-actividad"
import { crearActividadInicial } from "@/features/planeador/lib/actividad-guardado"

const FORM_ID = "crear-actividad-form"

/** Alta de actividad: reusa `EditarActividadForm` con `onSubmit` propio; "Guardar" solo con cambios (`isDirty`). */
export function PlaneadorCrearActividadPage() {
  return (
    <NoticeProvider>
      <PlaneadorCrearActividadPageContent />
    </NoticeProvider>
  )
}

function PlaneadorCrearActividadPageContent() {
  const [isDirty, setIsDirty] = useState(false)
  const [rotulo, setRotulo] = useState(ROTULO_ACTIVIDAD_FALLBACK)
  const {
    puedeCrear,
    isLoadingPermiso,
    esperandoPreseleccion,
    unidadPreseleccionada,
    fechaInicio,
    fechaCierre,
    tab,
    guardando,
    escritura,
    handleSubmit,
  } = useCrearActividad(FORM_ID)

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          action={
            <Button
              color="neutral"
              size="sm"
              variant="fill"
              nativeButton={false}
              render={<Link to={paths.app.planeadorActividades.getHref()} />}
            >
              <XIcon data-icon="inline-start" />
              Cerrar
            </Button>
          }
        >
          {`Planeador › Nuev${concordancia(rotulo)} ${enMinuscula(rotulo)}`}
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody className="rounded-b-none border-b-0">
        {esperandoPreseleccion || isLoadingPermiso || !puedeCrear ? (
          <EsqueletoFormulario />
        ) : (
          <CrearActividadForm
            unidadPreseleccionada={unidadPreseleccionada}
            fechaInicio={fechaInicio}
            fechaCierre={fechaCierre}
            tab={tab}
            formId={FORM_ID}
            onDirtyChange={setIsDirty}
            onRotuloChange={setRotulo}
            onSubmit={handleSubmit}
          />
        )}
      </TableScreenBody>

      <TableScreenFooter>
        {isDirty ? (
          <>
            <p className="text-sm">
              {escritura.queues
                ? "Sin conexión: al guardar, el registro queda en este equipo y se crea al reconectar."
                : "Completa los datos y guarda para crear el registro."}
            </p>
            <Button
              type="submit"
              form={FORM_ID}
              color="primary"
              variant="fill"
              size="sm"
              disabled={guardando || escritura.disabled}
              title={escritura.tooltip ?? undefined}
            >
              {guardando ? (
                <SpinnerIcon data-icon="inline-start" className="animate-spin" />
              ) : (
                <CheckIcon data-icon="inline-start" />
              )}
              {guardando ? "Guardando..." : "Guardar"}
            </Button>
          </>
        ) : (
          <span />
        )}
      </TableScreenFooter>
    </TableScreen>
  )
}

/** Separado para que el `useState` lazy lea `unidadPreseleccionada` ya resuelta (se monta tras `esperandoPreseleccion`). */
function CrearActividadForm({
  unidadPreseleccionada,
  fechaInicio,
  fechaCierre,
  tab,
  formId,
  onDirtyChange,
  onRotuloChange,
  onSubmit,
}: {
  unidadPreseleccionada: UnidadTematica | undefined
  /** `yyyy-MM-dd`, desde el calendario mensual. */
  fechaInicio?: string
  fechaCierre?: string
  /** Pestaña de `?rotulo=`: acota Grado/Asignatura. */
  tab?: ActividadTab
  formId: string
  onDirtyChange: (dirty: boolean) => void
  onRotuloChange: (rotulo: string) => void
  onSubmit: (values: Actividad) => void | Promise<void | ResultadoGuardadoActividad>
}) {
  const [actividad] = useState(() => crearActividadInicial(unidadPreseleccionada, fechaInicio, fechaCierre))

  return (
    <EditarActividadForm
      actividad={actividad}
      formId={formId}
      esNueva
      tab={tab}
      onDirtyChange={onDirtyChange}
      onRotuloChange={onRotuloChange}
      onSubmit={onSubmit}
    />
  )
}
