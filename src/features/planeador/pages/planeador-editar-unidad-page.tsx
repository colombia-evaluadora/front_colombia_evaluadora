import { useEffect, useState } from "react"
import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { NoticeOutlet, NoticeProvider, queueNotice, useNotify } from "@/components/notice/notice-context"
import { enfocarPrimerError } from "@/features/academic-management/commons/utils/errores-backend"
import {
  TableScreen,
  TableScreenBody,
  TableScreenFooter,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { NotFoundPage } from "@/components/layout/not-found-page"
import { CheckIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { LoadingLabel } from "@/components/offline/loading-label"
import { paths } from "@/config/paths"
import { getErrorMessage, isNotFoundError } from "@/lib/api-client"

import { useUnidadDetalleQuery } from "@/features/planeador/api/query/use-unidades-query"
import { useUnidadReferenteQuery } from "@/features/planeador/api/query/use-unidad-referente-query"
import { useEditarUnidadSaga } from "@/features/planeador/offline/use-unidad-saga"
import { SAGA_QUEUED_MESSAGE } from "@/features/planeador/offline/saga-messages"
import { useOfflineWritable } from "@/lib/offline/outbox/hooks"
import { DialogCambioCalculoUnidad } from "@/features/planeador/components/dialogs/dialog-cambio-calculo-unidad"
import {
  UnidadInfoGeneralFields,
  draftFromUnidad,
  draftToPayload,
  type UnidadDraft,
} from "@/features/planeador/components/forms/form-unidad-info-general"
import { UnidadFormTabs } from "@/features/planeador/components/forms/unidad-form-tabs"
import {
  articuloDefinido,
  mensajeUnidadGuardada,
  useRotuloUnidad,
} from "@/features/planeador/lib/unidad-instrumento-label"
import { ROTULO_ACTIVIDAD_FALLBACK, rotuloEnMinuscula } from "@/features/planeador/api/query/use-rotulo-actividad-query"
import { pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { planeadorUnidadEditarRoute } from "@/router"
import { usePlaneadorSoloLectura } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { esAjena } from "@/features/planeador/lib/docente-dueno"
import {
  UNIDAD_ERRORES_MENSAJE,
  campoDeErrorBackend,
  validarUnidadDraft,
} from "@/features/planeador/lib/unidad-validaciones"
import { useEnunciadosDbaQuery } from "@/features/planeador/api/query/use-enunciados-dba"

const FORM_ID = "editar-unidad-form"

/** Edición en ruta aparte (no modal); criterios y actividades se editan en el panel de detalle. */
export function PlaneadorEditarUnidadPage() {
  const navigate = useNavigate()
  const { unidadId } = useParams({ strict: false }) as { unidadId?: string }

  const {
    data: unidad,
    isPending,
    isError,
    error,
  } = useUnidadDetalleQuery(unidadId ? Number(unidadId) : undefined)

  if (isNotFoundError(error)) {
    return <NotFoundPage />
  }

  return (
    <NoticeProvider>
      <EditarUnidadPageContent
        isPending={isPending}
        isError={isError}
        error={error}
        unidad={unidad}
        // `?instrumento=`: vuelve a la pestaña de esta unidad (y su miga).
        onClose={(instrumento) => navigate({ to: paths.app.planeadorUnidades.getHref(), search: { instrumento } })}
      />
    </NoticeProvider>
  )
}

function EditarUnidadPageContent({
  isPending,
  isError,
  error,
  unidad,
  onClose,
}: {
  isPending: boolean
  isError: boolean
  error: unknown
  unidad: ReturnType<typeof useUnidadDetalleQuery>["data"]
  onClose: (instrumento: string) => void
}) {
  const [draft, setDraft] = useState<UnidadDraft | null>(null)
  // Validación en front (los mensajes del back quedan de respaldo).
  const [intentosEnvio, setIntentosEnvio] = useState(0)
  // Foto inicial del borrador para "dirty": draftFromUnidad deja enunciadosDba vacío y daría falso dirty.
  const [initialDraft, setInitialDraft] = useState<UnidadDraft | null>(null)
  // Error del backend atribuido a un campo (R26 duplicado → Nombre); se limpia al editar.
  const [errorServidor, setErrorServidor] = useState<{ id: string; mensaje: string } | null>(null)
  // Forma de cálculo destino mientras el modal INF.4 espera la confirmación.
  const [calculoPendiente, setCalculoPendiente] = useState<number | undefined>(undefined)
  const { notify } = useNotify()
  // ?instrumento= = pestaña de origen; sin él se resuelve por el referente de la unidad.
  const search = useSearch({ from: planeadorUnidadEditarRoute.id })
  const instrumento = useRotuloUnidad(unidad, search.instrumento)
  const instrumentoLower = rotuloEnMinuscula(instrumento)

  // Sin "editar" en Planeador redirige al listado.
  const navigate = useNavigate()
  const { puedeEditar, isLoading: isLoadingPermiso } = usePlaneadorSoloLectura()
  useEffect(() => {
    // Sin bandera `puede_modificar` del backend (o una unidad ajena) no se edita (Regla 25).
    if ((!isLoadingPermiso && !puedeEditar) || esAjena(unidad) || unidad?.puedeModificar === false) {
      navigate({ to: paths.app.planeadorUnidades.getHref(), replace: true })
    }
  }, [isLoadingPermiso, puedeEditar, unidad, navigate])

  // unidad.enunciadosDba llega vacío (endpoint aparte); se precargan desde acá.
  const { data: referente, isPending: referentePending } = useUnidadReferenteQuery(unidad?.id)

  // Saga de un paso (Fase 3 offline): al sincronizar verifica que la unidad no cambió (D-F3-4).
  const escritura = useOfflineWritable("Necesitas conexión para editar unidades en este equipo.")
  const updateMutation = useEditarUnidadSaga(unidad, {
    onQueued: () => {
      queueNotice(SAGA_QUEUED_MESSAGE)
      onClose(instrumento)
    },
    onSuccess: (result) => {
      setCalculoPendiente(undefined)
      if (result.status === "error") {
        notify(result.message ?? `No se pudo actualizar ${articuloDefinido(instrumento)} ${instrumentoLower}.`, {
          variant: "error",
        })
        return
      }
      // notify() se perdería al desmontar; Regla 28: se anexan las actividades convertidas al mismo aviso.
      const avisoConversion =
        result.actividadesAfectadas.length > 0
          ? ` Se convirtió el peso/puntaje de: ${result.actividadesAfectadas.map((a) => a.titulo).join(", ")}.`
          : ""
      // R18: textos del recálculo (ajuste y normalización) que devuelve el PUT.
      const avisoCalculo = [result.mensajeAjuste, result.alertaNormalizacion]
        .filter((texto): texto is string => Boolean(texto))
        .map((texto) => ` ${texto}`)
        .join("")
      queueNotice(`${mensajeUnidadGuardada("actualizado", instrumento)}${avisoConversion}${avisoCalculo}`)
      onClose(instrumento)
    },
    // Usar el error real de la mutación, no un texto quemado.
    onError: (mensaje: string) => {
      setCalculoPendiente(undefined)
      const id = campoDeErrorBackend(mensaje)
      if (id) {
        setErrorServidor({ id, mensaje })
        enfocarPrimerError({ [id]: mensaje })
      }
      notify(mensaje, { variant: "error" })
    },
  })

  const { enunciados, nivel1Etiqueta } = useEnunciadosDbaQuery(draft?.gradoId, draft?.asignaturaId)

  // draft/initialDraft se llenan juntos con unidad y referente para no arrancar dirty.
  const current = draft

  useEffect(() => {
    if (initialDraft || !unidad || referentePending) return
    const base =
      referente && referente.enunciados.length > 0
        ? { ...draftFromUnidad(unidad), enunciadosDba: referente.enunciados.map((e) => ({ id: e.id, text: e.text })) }
        : draftFromUnidad(unidad)
    setInitialDraft(base)
    setDraft(base)
  }, [initialDraft, unidad, referente, referentePending])

  const isDirty = current != null && initialDraft != null && JSON.stringify(current) !== JSON.stringify(initialDraft)
  const erroresLocales = current ? validarUnidadDraft(current, enunciados.length > 0 ? nivel1Etiqueta : null) : {}
  const erroresVista = errorServidor ? { ...erroresLocales, [errorServidor.id]: errorServidor.mensaje } : erroresLocales

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          description={unidad ? `Editando "${unidad.nombre}"` : undefined}
          action={
            <Button
              color="neutral"
              size="sm"
              variant="outline"
              nativeButton={false}
              render={<Link to={paths.app.planeadorUnidades.getHref()} search={{ instrumento }} />}
            >
              <XIcon data-icon="inline-start" />
              Cancelar
            </Button>
          }
        >
          {`Editar ${instrumento.toLowerCase()}`}
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody className="rounded-b-none border-b-0">
        {(isPending || isLoadingPermiso || !puedeEditar || (!isError && unidad && !current)) && (
          <div className="text-muted-foreground flex items-center justify-center gap-2 px-6 py-12 text-sm">
            <LoadingLabel>Cargando…</LoadingLabel>
          </div>
        )}

        {isError && (
          <p className="text-red px-6 py-12 text-center text-sm">
            {getErrorMessage(error)}
          </p>
        )}

        {puedeEditar && unidad && current && (
          <form
            id={FORM_ID}
            onSubmit={(e) => {
              e.preventDefault()
              setIntentosEnvio((n) => n + 1)
              if (Object.keys(erroresLocales).length > 0) {
                notify(UNIDAD_ERRORES_MENSAJE, { variant: "error" })
                enfocarPrimerError(erroresLocales)
                return
              }
              // R18: si cambia la forma de cálculo, el modal bloqueante muestra el efecto antes del PUT.
              if (current.calculoId != null && unidad.calculoId != null && current.calculoId !== unidad.calculoId) {
                setCalculoPendiente(current.calculoId)
                return
              }
              // ENUNCIADOS en el PUT (sso V492) reemplaza la lista completa; no hace falta desvincular aparte.
              updateMutation.mutate({ unidadId: unidad.id, data: draftToPayload(current) })
            }}
          >
            <UnidadFormTabs
              unidad={unidad}
              rotuloUnidad={instrumento}
              esFormativo={current.enfoquePedagogico === "Formativo"}
              infoGeneralContent={
                <UnidadInfoGeneralFields
                  draft={current}
                  onChange={(patch) => {
                    setErrorServidor(null)
                    setDraft({ ...current, ...patch })
                  }}
                  unidadId={unidad.id}
                  rotuloUnidad={instrumento}
                  errores={erroresVista}
                  intentosEnvio={intentosEnvio}
                />
              }
            />
          </form>
        )}
      </TableScreenBody>

      <TableScreenFooter>
        {isDirty ? (
          <>
            <p className="text-sm">Guarda para conservar los cambios.</p>
            <Button
              type="submit"
              form={FORM_ID}
              color="primary"
              variant="fill"
              size="sm"
              disabled={updateMutation.isPending || escritura.disabled}
              title={escritura.tooltip ?? undefined}
            >
              {updateMutation.isPending ? (
                <SpinnerIcon data-icon="inline-start" className="animate-spin" />
              ) : (
                <CheckIcon data-icon="inline-start" />
              )}
              {updateMutation.isPending ? "Guardando..." : "Guardar"}
            </Button>
          </>
        ) : (
          <span />
        )}
      </TableScreenFooter>

      {unidad && (
        <DialogCambioCalculoUnidad
          unidadId={unidad.id}
          calculoId={calculoPendiente}
          rotuloPestana={pluralizarRotulo(unidad.rotuloEjecucion ?? ROTULO_ACTIVIDAD_FALLBACK)}
          pending={updateMutation.isPending}
          onCancel={() => setCalculoPendiente(undefined)}
          onConfirm={() => current && updateMutation.mutate({ unidadId: unidad.id, data: draftToPayload(current) })}
        />
      )}
    </TableScreen>
  )
}
