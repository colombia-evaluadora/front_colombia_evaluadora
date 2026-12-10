import { Link, useNavigate, useParams } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import {
  TableScreen,
  TableScreenBody,
  TableScreenFooter,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { NotFoundPage } from "@/components/layout/not-found-page"
import { CheckIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { DialogoAviso } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/dialogo-aviso"
import { EsqueletoFormulario } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/esqueleto-formulario"
import { paths } from "@/config/paths"
import { getErrorMessage, isNotFoundError } from "@/lib/api-client"

import { useActividadDetalleQuery } from "@/features/planeador/api/query/use-actividad-detalle-query"
import { EditarActividadForm } from "@/features/planeador/components/forms/form-editar-actividad"
import {
  ValidacionCoordinadorAprobar,
  ValidacionCoordinadorEstado,
} from "@/features/planeador/components/validacion-coordinador"
import { useEditarActividad } from "@/features/planeador/hooks/use-editar-actividad"

const FORM_ID = "editar-actividad-form"

/** Edición de actividad en ruta aparte (no in-place en el panel). */
export function PlaneadorEditarActividadPage() {
  const navigate = useNavigate()
  const { actividadId } = useParams({ strict: false }) as { actividadId?: string }

  // Regla 37: el bloqueo se decide con el detalle fresco del servidor; sin red se usa el de caché.
  const {
    data: actividad,
    isPending,
    isError,
    error,
    isFetchedAfterMount,
    fetchStatus,
  } = useActividadDetalleQuery(actividadId ? Number(actividadId) : undefined, { siempreAlMontar: true })
  const verificandoBloqueo = !!actividad && !isFetchedAfterMount && fetchStatus === "fetching"

  if (!actividadId) {
    return (
      <TableScreen>
        <TableScreenHeader>
          <TableScreenTitle>Planeador</TableScreenTitle>
        </TableScreenHeader>
        <TableScreenBody>
          <p className="text-muted-foreground px-6 py-12 text-center text-sm">
            Falta el identificador del registro.
          </p>
        </TableScreenBody>
      </TableScreen>
    )
  }

  if (isNotFoundError(error)) {
    return <NotFoundPage />
  }

  return (
    <NoticeProvider>
      <EditarActividadPageContent
        isPending={isPending || verificandoBloqueo}
        isError={isError}
        error={error}
        actividad={actividad}
        onClose={() => navigate({ to: paths.app.planeadorActividades.getHref() })}
      />
    </NoticeProvider>
  )
}

function EditarActividadPageContent({
  isPending,
  isError,
  error,
  actividad,
  onClose,
}: {
  isPending: boolean
  isError: boolean
  error: unknown
  actividad: ReturnType<typeof useActividadDetalleQuery>["data"]
  onClose: () => void
}) {
  const {
    setIsDirty,
    isLoadingPermiso,
    puedeAbrir,
    soloLectura,
    isPendingCompleto,
    actividadParaForm,
    bloqueoEdicion,
    formSoloLectura,
    mostrarValidacion,
    mostrarGuardar,
    guardando,
    escritura,
    resultadoReplicas,
    cerrarResultadoReplicas,
    errorQuitarEstudiante,
    cerrarErrorQuitarEstudiante,
    mensajeSinPermiso,
    handleSubmit,
  } = useEditarActividad({ actividad, isPending, formId: FORM_ID, onClose })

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
          {actividadParaForm?.nombre ? `Planeador › ${actividadParaForm.nombre}` : "Planeador"}
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody className="rounded-b-none border-b-0">
        {(isPendingCompleto || isLoadingPermiso || !puedeAbrir) && (
          <EsqueletoFormulario />
        )}

        {isError && (
          <p className="text-red px-6 py-12 text-center text-sm">
            {getErrorMessage(error)}
          </p>
        )}

        {!isPendingCompleto && !isLoadingPermiso && puedeAbrir && actividadParaForm && (
          <div className="flex flex-col gap-6">
            {soloLectura ? (
              <p className="text-muted-foreground text-sm">{mensajeSinPermiso}</p>
            ) : (
              bloqueoEdicion && (
                <p role="status" className="rounded-sm border border-yellow-stroke bg-yellow-22 px-3 py-2 text-sm">
                  {bloqueoEdicion} Puedes consultarla, pero no modificarla.
                </p>
              )
            )}
            <EditarActividadForm
              key={actividadParaForm.id}
              actividad={actividadParaForm}
              formId={FORM_ID}
              readOnly={formSoloLectura}
              motivoSoloLectura={soloLectura ? mensajeSinPermiso : bloqueoEdicion}
              onDirtyChange={setIsDirty}
              onSubmit={handleSubmit}
            />
          </div>
        )}
      </TableScreenBody>

      <DialogoAviso
        abierto={resultadoReplicas != null}
        titulo="Cambios aplicados a las réplicas"
        onCerrar={cerrarResultadoReplicas}
      >
        <ul className="flex flex-col gap-1.5 text-left">
          {resultadoReplicas?.map((r) => (
            <li key={r.pkTactividad}>
              <span className="font-medium">{r.grupo}</span>{" "}
              {r.aplicada ? "Se aplicaron los cambios." : `Se omitió: ${r.motivo ?? "no se pudo aplicar."}`}
            </li>
          ))}
        </ul>
      </DialogoAviso>
      <DialogoAviso
        abierto={errorQuitarEstudiante != null}
        titulo="No se puede quitar al estudiante"
        onCerrar={cerrarErrorQuitarEstudiante}
        acciones={
          // Sin ruta propia del seguimiento de adaptaciones todavía: visible y deshabilitado (pendiente).
          <Button
            type="button"
            variant="outline"
            color="neutral"
            disabled
            title="Disponible cuando exista la vista de Seguimiento de adaptaciones"
          >
            Ver Seguimiento de adaptaciones
          </Button>
        }
      >
        {errorQuitarEstudiante}
      </DialogoAviso>

      {/* Footer siempre montado (layout); aviso/Guardar solo si isDirty, Aprobar si puedeValidar. */}
      <TableScreenFooter>
        <div className="flex min-w-0 flex-col gap-2">
          {mostrarValidacion && actividadParaForm && (
            <ValidacionCoordinadorEstado actividadId={actividadParaForm.id} requiereValidacion />
          )}
          {mostrarGuardar && (
            <p className="text-sm">Se detectaron cambios. Guardar para conservar la información.</p>
          )}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {mostrarValidacion && actividadParaForm && (
            <ValidacionCoordinadorAprobar actividadId={actividadParaForm.id} requiereValidacion />
          )}
          {mostrarGuardar && (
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
          )}
        </div>
      </TableScreenFooter>
    </TableScreen>
  )
}
