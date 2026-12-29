import { useEffect, useRef, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useStore } from "@tanstack/react-form"
import { Link, useMatch, useNavigate, useParams, useSearch } from "@tanstack/react-router"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { NotaObligatorios } from "@/components/nota-obligatorios"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  ArrowRightIcon,
  ArrowsLeftRightIcon,
  BankIcon,
  CheckIcon,
  ControlPointIcon,
  FloppyDiskIcon,
  PencilIcon,
  ProhibitIcon,
  SpinnerIcon,
  WarningIcon,
  XIcon,
  ArrowLeftIcon,
} from "@/components/ui/icons"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeOutlet, useNotify } from "@/components/notice/notice-context"
import { MarcaPendientes } from "@/components/marca-pendientes"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { useUser } from "@/lib/auth"
import { FormDisabledProvider, useAppForm } from "@/lib/forms"
import { SUCCESS_MESSAGES, campusMovedMessage } from "@/lib/success-messages"
import { campusDetailRoute } from "@/router"

import { buildCampusFormSchema, hasRepeatedName, normalizeCampusName } from "@/features/establishment/campuses/api/schema"
import { campusKeys } from "@/features/establishment/campuses/api/query-keys"
import { useCampusQuery } from "@/features/establishment/campuses/api/query/use-campus"
import { useCampusConditionsQuery } from "@/features/establishment/campuses/api/query/use-campus-conditions"
import {
  CampusConditionsFields,
  CampusPlantsFields,
} from "@/features/establishment/campuses/components/conditions/campus-conditions-sections"
import { EMPTY_CONDITIONS } from "@/features/establishment/campuses/lib/conditions"
import { parseScheduleBlock, type ScheduleBlock } from "@/features/establishment/campuses/lib/schedule-block"
import { useCampusTicQuery } from "@/features/establishment/campuses/api/query/use-campus-tic"
import { CampusTicFields } from "@/features/establishment/campuses/components/conditions/campus-tic-fields"
import { EMPTY_TIC, normalizeTic, sameTic, type CampusTicDetail } from "@/features/establishment/campuses/lib/tic"
import { useTicCodes } from "@/features/establishment/campuses/hooks/use-tic-codes"
import {
  campusProcessParts,
  useCampusProcessesQuery,
} from "@/features/establishment/campuses/api/query/use-campus-processes"
import { ProcesosEnCurso } from "@/features/establishment/campuses/components/procesos-en-curso"
import {
  fetchEstablishmentCampuses,
  useEstablishmentCampusesQuery,
  useNextConsecutiveQuery,
} from "@/features/establishment/campuses/api/query/use-establishment-campuses"
import { useZonasSedeQuery } from "@/features/establishment/campuses/api/query/use-zonas-sede"
import { useCreate } from "@/features/establishment/campuses/api/mutations/use-create"
import { useUpdate } from "@/features/establishment/campuses/api/mutations/use-update"
import type {
  CampusConditionsDetail,
  CampusDetail,
  CampusFormValues,
} from "@/features/establishment/campuses/api/types/campus"
import { CampusStatusBadge, PrincipalBadge } from "@/features/establishment/campuses/components/campus-badges"
import {
  ReadOnlyValue,
  SyncedWithEstablishment,
} from "@/features/establishment/campuses/components/campus-read-only"
import {
  InfluenceAreaField,
  LocationField,
  WorkSchedulesField,
  ZoneRadioField,
} from "@/features/establishment/campuses/components/fields/campus-fields"
import { geocodeCampusAddress } from "@/features/establishment/campuses/api/query/geocode"
import { formatLocation } from "@/features/establishment/campuses/lib/geo"
import { fetchEstablishment } from "@/features/establishment/institution/api/query/use-establishment"
import { establishmentKeys } from "@/features/establishment/institution/api/query-keys"
import { CampusSpecialtiesSection } from "@/features/establishment/campuses/components/specialties/campus-specialties-section"
import { ConvertCampusDialog } from "@/features/establishment/campuses/components/dialogs/dialog-convert-campus"
import { useConsultaCreacion } from "@/features/establishment/institution/hooks/use-consulta-creacion"
import { MensajeBloqueoCreacion } from "@/features/establishment/institution/components/mensaje-bloqueo-creacion"
import { TITULO_BLOQUEO } from "@/features/establishment/institution/utils/bloqueo-creacion"
import { DialogAvisoBloqueo } from "@/features/academic-management/reports/components/dialogs/dialog-aviso-bloqueo"
import { CampusDetailView } from "@/features/establishment/campuses/components/detail/campus-detail"
import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import { useEstablishmentsOptionsQuery } from "@/features/establishment/institution/api/query/use-establishments-options"
import { useEstablishmentsForCampusQuery } from "@/features/establishment/campuses/api/query/use-establishments-for-campus"
import { toDireccionInput, toTextoInput } from "@/features/establishment/shared/text-field-rules"
import { toTelefonoInput } from "@/features/establishment/shared/person-field-rules"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

const FORM_ID = "campus-form"

/** Caret a la izquierda del título, como en el formulario del establecimiento. */
const accordionTriggerClassName =
  "flex-row-reverse justify-end items-center gap-2 py-3 text-base **:data-[slot=accordion-trigger-icon]:ml-0 **:data-[slot=accordion-trigger-icon]:size-4"
const accordionItemClassName = "overflow-hidden rounded-lg border border-border bg-card not-last:border-b"

type Mode = "create" | "edit" | "detail"

function toFormValues(
  campus: CampusDetail | null,
  conditions: CampusConditionsDetail | null = null,
  tic: CampusTicDetail | null = null,
): CampusFormValues {
  return {
    conditions: conditions?.conditions ?? EMPTY_CONDITIONS,
    tic: tic?.tic ?? EMPTY_TIC,
    establishmentId: campus?.establishmentId ?? null,
    consecutive: campus?.consecutive ?? "",
    name: campus?.name ?? "",
    dane: campus?.dane ?? "",
    zoneId: campus?.zoneId ?? null,
    neighborhood: campus?.neighborhood ?? "",
    commune: campus?.commune ?? "",
    address: campus?.address ?? "",
    phone: campus?.phone ?? "",
    workScheduleIds: campus?.workSchedules.map((j) => j.id) ?? [],
    location: campus?.location ?? "",
    influenceArea: campus?.influenceArea ?? null,
  }
}

const siNo = (value: boolean) => (value ? "Sí" : "No")

// Sin texto en el prototipo: ayuda breve de los dos datos calculados.
const AYUDA_ATIENDE = "Lo calcula el sistema con las matrículas de la sede; no se edita aquí."

/** Obligatorios todavía vacíos de «Datos de la sede», para la marca «N pendientes» al crear. */
function pendingData(v: CampusFormValues, requireLocation: boolean): number {
  return [
    v.establishmentId == null,
    !String(v.consecutive ?? "").trim(),
    !v.name.trim(),
    !String(v.dane ?? "").trim(),
    v.zoneId == null,
    v.workScheduleIds.length === 0,
    // La ubicación solo se exige al crear (`requireLocation` del esquema).
    requireLocation && !v.location.trim(),
  ].filter(Boolean).length
}

/**
 * Advertencia de Mover (Regla 75), con lo que la sede tiene en curso: se pide al
 * abrirla para que la cuenta esté al día.
 */
function MoveCampusConfirm({
  campus,
  establishment,
  open,
  onCancel,
  onConfirm,
}: {
  campus: CampusDetail
  establishment: string
  open: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const { data: processes, isPending } = useCampusProcessesQuery(campus.id, open)
  const inCourse = campusProcessParts(processes)
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-start gap-2">
            <WarningIcon className="mt-0.5 size-6 shrink-0 text-orange" aria-hidden />
            Mover «{campus.name}» a {establishment}
          </AlertDialogTitle>
          <AlertDialogDescription render={<div />} className="flex flex-col gap-3">
            {inCourse.length > 0 ? (
              <p>
                La sede tiene procesos en curso: <ProcesosEnCurso partes={inCourse} />. Al moverla, los funcionarios actuales ya no podrán hacerles
                seguimiento.
              </p>
            ) : null}
            <p>
              Sus períodos académicos, grados, asignaciones y especialidades se moverán con ella, y el Rector y la
              Secretaria de {establishment} recibirán sus roles en la sede.
            </p>
            <p>{inCourse.length > 0 ? "Confirme con el establecimiento antes de continuar. ¿Desea continuar?" : "¿Desea continuar?"}</p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral">
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction color="primary" disabled={isPending} onClick={onConfirm}>
            <ArrowRightIcon data-icon="inline-start" />
            Continuar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function CampusForm({
  mode,
  campus,
  conditionsDetail,
  ticDetail,
  justSaved,
}: {
  mode: Mode
  campus: CampusDetail | null
  conditionsDetail: CampusConditionsDetail | null
  ticDetail: CampusTicDetail | null
  /** Recién creada (E.2.AGR.4): Datos plegado y Especialidades a la vista. */
  justSaved: boolean
}) {
  const { notify } = useNotify()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { puedeEditar } = useMenuPermission("SEDES_EDUCATIVAS", { onlineOnlyWrites: true })
  const principal = campus?.isPrincipal === true
  const readOnly = mode === "detail"
  const listHref = paths.app.establishments.campuses.getHref()

  const [repeatedName, setRepeatedName] = useState<{ values: CampusFormValues; establishment: string } | null>(null)
  const [scheduleBlock, setScheduleBlock] = useState<ScheduleBlock | null>(null)
  const [addingSpecialty, setAddingSpecialty] = useState(false)
  // Cambiar establecimiento (Reglas 75 y 92): solo el Superadministrador y solo en una sede anexa.
  const { data: user } = useUser()
  const canTransfer = mode === "edit" && campus != null && !principal && user?.isSuperAdmin === true
  const [moving, setMoving] = useState(false)
  const [converting, setConverting] = useState(false)
  const consultaConversion = useConsultaCreacion()
  const [moveConfirm, setMoveConfirm] = useState<CampusFormValues | null>(null)

  // Nueva sede: solo los EE donde puede crear sedes (el mismo permiso del alta). Mover (solo
  // Superadministrador) elige entre todos los que ve.
  const { data: creatable = [] } = useEstablishmentsForCampusQuery(mode === "create")
  const { data: visible = [] } = useEstablishmentsOptionsQuery(canTransfer)
  const establishments = mode === "create" ? creatable : visible
  const { data: workSchedules = [] } = useQuery(selectCategoryQueryOptions("JORNADA"))
  const establishmentName = (id: number | null) =>
    establishments.find((e) => e.id === id)?.name ?? (id === campus?.establishmentId ? campus.establishmentName : "")
  const isMove = (values: CampusFormValues) =>
    moving && campus != null && values.establishmentId != null && values.establishmentId !== campus.establishmentId

  const createMutation = useCreate({
    mutationConfig: {
      onSuccess: ({ id, conditionsError }) => {
        // La sede ya existe aunque sus condiciones fallen: se avisa sin repetir el alta.
        notify(
          conditionsError
            ? `Sede guardada, pero no ${conditionsError} Revíselas y vuelva a guardar.`
            : SUCCESS_MESSAGES.campus.created,
          conditionsError ? { variant: "error" } : undefined,
        )
        // E.2.AGR.4: el formulario sigue abierto con la sede guardada y el catálogo de especialidades a la
        // vista (sección 3.2), que solo se gestiona con la sede ya creada.
        navigate({ to: paths.app.establishments.campusEdit.getHref(id), search: { guardada: true } })
      },
      onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
    },
  })
  const updateMutation = useUpdate({
    mutationConfig: {
      onSuccess: (_id, { values, moveTo }) => {
        notify(
          moveTo != null
            ? campusMovedMessage(values.name.trim() || (campus?.name ?? ""), establishmentName(moveTo))
            : SUCCESS_MESSAGES.campus.updated,
        )
        navigate({ to: listHref })
      },
      onError: (error) => {
        // Quitar una jornada con dependencias: modal de bloqueo con la lista (E.2.ESP.3), no un aviso.
        const block = parseScheduleBlock(getErrorMessage(error))
        if (block) setScheduleBlock(block)
        else notify(getErrorMessage(error), { variant: "error" })
      },
    },
  })
  const isSaving = createMutation.isPending || updateMutation.isPending

  function save(values: CampusFormValues) {
    if (mode === "create") createMutation.mutate({ values, nonOfficial })
    else if (campus)
      updateMutation.mutate({
        campusId: campus.id,
        values,
        isPrincipal: principal,
        moveTo: isMove(values) ? values.establishmentId : null,
        originalInfluenceArea: campus.influenceArea,
        originalConditions: conditionsDetail?.conditions ?? EMPTY_CONDITIONS,
        originalTic: ticDetail?.tic ?? EMPTY_TIC,
        nonOfficial,
      })
  }

  /** Tras el nombre repetido: mover se confirma aparte, con lo que la sede tiene en curso. */
  function proceed(values: CampusFormValues) {
    if (isMove(values)) setMoveConfirm(values)
    else save(values)
  }

  const initialValues = toFormValues(campus, conditionsDetail, ticDetail)
  const form = useAppForm({
    defaultValues: initialValues,
    // Al editar, lo que no cambió no se revalida: las sedes viejas conservan sus datos.
    validators: {
      onSubmit: buildCampusFormSchema({
        principal,
        original: campus ? toFormValues(campus) : undefined,
        requireLocation: mode === "create",
      }),
    },
    onSubmit: async ({ value }) => {
      // Un nombre repetido en el establecimiento (o en el de destino, al mover) se advierte antes de guardar (Regla 52).
      if (!principal && value.establishmentId != null) {
        const sedes = await queryClient
          .fetchQuery({
            queryKey: campusKeys.porEstablecimiento(value.establishmentId),
            queryFn: () => fetchEstablishmentCampuses(value.establishmentId as number),
          })
          .catch(() => [])
        if (hasRepeatedName(value.name, sedes, campus?.id ?? null)) {
          setRepeatedName({ values: value, establishment: establishmentName(value.establishmentId) })
          return
        }
      }
      proceed(value)
    },
  })

  const establishmentId = useStore(form.store, (s) => s.values.establishmentId)
  // Otras plantas físicas solo en el sector No oficial: al crear lo dice el establecimiento elegido; al
  // modificar, el GET de condiciones.
  const nonOfficial =
    mode === "create"
      ? creatable.find((e) => e.id === establishmentId)?.nonOfficial === true
      : conditionsDetail?.nonOfficial === true
  // «Página web» en las TIC solo si el establecimiento la registró (pregunta 62).
  const websiteRegistered =
    mode === "create"
      ? creatable.find((e) => e.id === establishmentId)?.websiteRegistered === true
      : ticDetail?.websiteRegistered === true

  // Guardar sin cambios = deshabilitado (CLAUDE.md §13). Al crear no cuentan el establecimiento ni el
  // consecutivo, que el sistema puede dejar puestos solos.
  // Las TIC guardadas pasan por la misma limpieza de los pases del C600 que el formulario aplica al abrir:
  // si no, una respuesta que ya no aplica deja Guardar habilitado sin que el usuario cambie nada.
  const values = useStore(form.store, (s) => s.values)
  const { codes: ticCodes, loaded: ticCodesLoaded } = useTicCodes()
  let baselineTic = initialValues.tic
  if (ticCodesLoaded) {
    const ctx = {
      codeOf: (id: number) => ticCodes.get(id),
      websiteRegistered,
      nonOfficial,
      offeredLevelIds: ticDetail?.offeredLevelIds ?? [],
    }
    for (let i = 0; i < 5; i++) {
      const next = normalizeTic(baselineTic, ctx)
      if (sameTic(next, baselineTic)) break
      baselineTic = next
    }
  }
  const comparable = (v: CampusFormValues) =>
    JSON.stringify(mode === "create" ? { ...v, establishmentId: null, consecutive: "", tic: null } : { ...v, tic: null })
  const dirty = !readOnly && (comparable(values) !== comparable(initialValues) || !sameTic(values.tic, baselineTic))

  function discardChanges() {
    form.reset(initialValues)
    setMoving(false)
    suggestedFor.current = null
  }

  const { data: zones = [] } = useZonasSedeQuery(establishmentId)
  const { data: nextConsecutive } = useNextConsecutiveQuery(mode === "create" ? establishmentId : null)

  // Al mover, la sede llega como anexa: su consecutivo no puede repetir uno del destino.
  const moveTarget = moving && campus != null && establishmentId !== campus.establishmentId ? establishmentId : null
  const { data: targetCampuses } = useEstablishmentCampusesQuery(moveTarget)
  const { data: targetNextConsecutive } = useNextConsecutiveQuery(moveTarget)
  const takenInTarget = new Set((targetCampuses ?? []).map((c) => Number(c.consecutive)).filter((n) => n > 0))
  const originalTaken = campus != null && moveTarget != null && takenInTarget.has(Number(campus.consecutive))
  const suggestedFor = useRef<number | null>(null)
  useEffect(() => {
    if (moveTarget == null || targetCampuses == null || targetNextConsecutive == null) return
    if (suggestedFor.current === moveTarget) return
    suggestedFor.current = moveTarget
    // Si el suyo ya existe en el destino, se propone el siguiente libre (se puede cambiar).
    const actual = Number(form.getFieldValue("consecutive"))
    if (targetCampuses.some((c) => Number(c.consecutive) === actual)) {
      form.setFieldValue("consecutive", String(targetNextConsecutive))
    }
  }, [moveTarget, targetCampuses, targetNextConsecutive, form])

  // La zona del destino puede no admitir la de la sede: se vuelve a elegir.
  useEffect(() => {
    if (!moving || zones.length === 0) return
    const zoneId = form.getFieldValue("zoneId")
    if (zoneId != null && !zones.some((z) => z.id === zoneId)) form.setFieldValue("zoneId", null)
  }, [moving, zones, form])

  function stopMoving() {
    setMoving(false)
    suggestedFor.current = null
    if (campus) {
      form.setFieldValue("establishmentId", campus.establishmentId)
      form.setFieldValue("consecutive", campus.consecutive)
      form.setFieldValue("zoneId", campus.zoneId)
    }
  }

  function validateConsecutiveInTarget({ value }: { value: string }) {
    if (moveTarget == null || !value.trim()) return undefined
    return takenInTarget.has(Number(value))
      ? `El consecutivo ${Number(value)} ya existe en el establecimiento. Elija otro.`
      : undefined
  }

  // Con un solo establecimiento posible, ya viene elegido.
  useEffect(() => {
    if (mode === "create" && establishments.length === 1 && form.getFieldValue("establishmentId") == null) {
      form.setFieldValue("establishmentId", establishments[0].id)
    }
  }, [mode, establishments, form])

  // El sistema sugiere el siguiente consecutivo libre; se puede cambiar sin repetir uno existente.
  useEffect(() => {
    if (mode !== "create" || nextConsecutive == null) return
    if (form.getFieldMeta("consecutive")?.isDirty) return
    form.setFieldValue("consecutive", String(nextConsecutive), { dontUpdateMeta: true })
  }, [mode, nextConsecutive, form])

  // Ubicar con la dirección (Regla 89): dirección y barrio de la sede (en la principal, los del EE,
  // que son los mismos) más el municipio del establecimiento, que la sede no guarda.
  const [locating, setLocating] = useState(false)
  const [locateMessage, setLocateMessage] = useState<string | null>(null)
  const [recenterVersion, setRecenterVersion] = useState(0)
  const location = useStore(form.store, (s) => s.values.location)
  // Lo último que se ubicó solo (dirección y barrio, y el punto que quedó): la ubicación
  // automática no repite la consulta ni mueve un punto que la persona marcó o arrastró.
  const lastLocatedQuery = useRef<string | null>(null)
  const autoPlacedLocation = useRef<string | null>(null)
  const locatingRef = useRef(false)

  function addressQuery() {
    const values = form.state.values
    const address = principal ? (campus?.address ?? "") : values.address
    const neighborhood = principal ? (campus?.neighborhood ?? "") : values.neighborhood
    return { address, neighborhood, key: normalizeCampusName(`${address}|${neighborhood}`) }
  }

  async function locateWithAddress() {
    const values = form.state.values
    const { address, neighborhood, key } = addressQuery()
    if (!address.trim() && !neighborhood.trim()) {
      setLocateMessage("Escriba la dirección de la sede, o marque el punto directamente en el mapa.")
      return
    }
    lastLocatedQuery.current = key
    locatingRef.current = true
    setLocating(true)
    setLocateMessage(null)
    try {
      const establishment =
        values.establishmentId != null
          ? await queryClient
              .fetchQuery({
                queryKey: establishmentKeys.detalle(values.establishmentId),
                queryFn: () => fetchEstablishment(values.establishmentId as number),
              })
              .catch(() => null)
          : null
      const municipality = establishment?.establishment.address.municipality
      const result = await geocodeCampusAddress({
        address,
        neighborhood,
        municipality: municipality?.name,
        department: municipality?.department.name,
      })
      if (!result) {
        setLocateMessage("No se encontró la dirección en el mapa. Marque el punto directamente en el mapa.")
        return
      }
      autoPlacedLocation.current = formatLocation(result.location)
      form.setFieldValue("location", autoPlacedLocation.current)
      setRecenterVersion((v) => v + 1)
      const sinMunicipio = municipality?.name
        ? ""
        : " No se pudo determinar el municipio del establecimiento, así que la búsqueda no se limitó a él."
      setLocateMessage(
        (result.precision === "address"
          ? "Ubicada con la dirección. Si no es exacta, arrastre el punto."
          : result.precision === "street"
            ? "No se encontró el número de la dirección: el punto quedó en la calle. Arrástrelo hasta la sede."
            : result.precision === "neighborhood"
              ? "No se encontró la dirección: el punto quedó en el barrio. Arrástrelo hasta la sede."
              : "No se encontró la dirección: el punto quedó en el municipio. Arrástrelo hasta la sede.") + sinMunicipio,
      )
    } catch (error) {
      setLocateMessage(error instanceof Error ? error.message : "No fue posible consultar el mapa.")
    } finally {
      locatingRef.current = false
      setLocating(false)
    }
  }

  /**
   * Al salir de la dirección o del barrio, la sede se ubica sola (Regla 89). Una consulta
   * por cambio y no por tecla: Nominatim no admite autocompletado. Si el punto lo marcó o
   * arrastró la persona (o ya venía guardado), no se mueve: se avisa y decide con el botón.
   */
  function autoLocate() {
    if (readOnly || locatingRef.current) return
    const { address, neighborhood, key } = addressQuery()
    if (!address.trim() && !neighborhood.trim()) return
    if (key === lastLocatedQuery.current) return
    const current = form.state.values.location
    if (current.trim() && current !== autoPlacedLocation.current) {
      lastLocatedQuery.current = key
      setLocateMessage("La dirección cambió: si el punto ya no corresponde, use «Ubicar con la dirección» o arrástrelo.")
      return
    }
    void locateWithAddress()
  }

  const zoneOptions = zones.map((z) => ({ id: z.id, name: z.name }))
  const scheduleOptions = workSchedules.map((j) => ({ id: j.pk_lista_valor, name: j.nombre }))
  const sinEstablecimiento = mode === "create" && establishmentId == null

  const title = mode === "create" ? "Nueva sede" : (campus?.name ?? "")

  // Bloques de «Datos de la sede» que cambian de orden: en la principal van Jornadas, los dos «Atiende…» y
  // después los mapas (E.2.PRI.3); en las demás, los mapas primero.
  const mapsBlock = (
    // Ubicación y área (Regla 89): se editan como en cualquier sede, también en la principal.
    <div className="grid grid-cols-1 gap-x-4 gap-y-5 md:col-span-12 md:grid-cols-2">
      <form.AppField name="location">
        {() => (
          <LocationField
            label="Ubicación de la sede"
            required
            onLocate={readOnly ? undefined : locateWithAddress}
            locating={locating}
            recenterVersion={recenterVersion}
            message={locateMessage}
          />
        )}
      </form.AppField>
      <form.AppField name="influenceArea">
        {() => <InfluenceAreaField label="Área de influencia" location={location} />}
      </form.AppField>
    </div>
  )
  const schedulesBlock = (
    <div className="md:col-span-12">
      <form.AppField name="workScheduleIds">
        {() => <WorkSchedulesField label="Jornadas" options={scheduleOptions} />}
      </form.AppField>
    </div>
  )
  const attendsBlock = campus ? (
    <div className="grid grid-cols-1 gap-x-4 gap-y-5 md:col-span-12 md:grid-cols-2">
      <ReadOnlyValue
        id="campus-attends-disability"
        label={
          <TituloConAyuda titulo="Atiende población con discapacidad, trastorno o condición" ayuda={AYUDA_ATIENDE} />
        }
        value={siNo(campus.attendsDisability)}
      />
      <ReadOnlyValue
        id="campus-attends-victims"
        label={
          <TituloConAyuda
            titulo="Atiende población desplazada o desmovilizada del conflicto armado"
            ayuda={AYUDA_ATIENDE}
          />
        }
        value={siNo(campus.attendsConflictVictims)}
      />
    </div>
  ) : null

  // Marca de obligatorios vacíos al crear y al modificar; el número de sección solo al crear (CLAUDE.md §13).
  const creating = mode === "create"
  const sectionTitle = (n: number, text: string, pending = 0) =>
    readOnly ? (
      text
    ) : (
      <span className="flex flex-wrap items-center gap-2">
        {creating ? `${n}. ` : null}
        {text}
        <MarcaPendientes pendientes={pending} />
      </span>
    )
  const pendingTic = values.tic.goods.reduce(
    (total, g) => total + (g.typeId == null ? 1 : 0) + (g.inUse.trim() ? 0 : 1) + (g.notInUse.trim() ? 0 : 1),
    0,
  )
  const pendingPlants = values.conditions.physicalPlants.filter((p) => !p.trim()).length

  return (
    <TableScreen>
      {/* El encabezado es sticky: las acciones quedan a mano en todo el formulario. */}
      <TableScreenHeader>
        <TableScreenTitle
          ruta={
            <Link to={listHref} className="hover:text-foreground">
              Sedes
            </Link>
          }
          action={
            <div className="flex shrink-0 items-center gap-2">
              {readOnly ? (
                <>
                  <Button render={<Link to={listHref} />} nativeButton={false} variant="outline" color="neutral" size="sm">
                    <ArrowLeftIcon data-icon="inline-start" />
                    Volver
                  </Button>
                  {puedeEditar && campus ? (
                    // En modo ver no hay acción principal: Modificar es secundario (CLAUDE.md §13).
                    <Button
                      render={<Link to={paths.app.establishments.campusEdit.getHref(campus.id)} />}
                      nativeButton={false}
                      variant="outline"
                      color="neutral"
                      size="sm"
                    >
                      <PencilIcon data-icon="inline-start" />
                      Modificar
                    </Button>
                  ) : null}
                </>
              ) : (
                <>
                  {/* Sin cambios: Cerrar y Guardar deshabilitado; con cambios, Cancelar vuelve a como se abrió
                      (CLAUDE.md §13). */}
                  {dirty ? (
                    <Button type="button" variant="outline" color="neutral" size="sm" disabled={isSaving} onClick={discardChanges}>
                      <XIcon data-icon="inline-start" />
                      Cancelar
                    </Button>
                  ) : (
                    <Button render={<Link to={listHref} />} nativeButton={false} variant="outline" color="neutral" size="sm">
                      <XIcon data-icon="inline-start" />
                      Cerrar
                    </Button>
                  )}
                  <Button
                    type="submit"
                    form={FORM_ID}
                    variant="fill"
                    color="primary"
                    size="sm"
                    disabled={isSaving || !dirty}
                    aria-busy={isSaving}
                  >
                    {isSaving ? (
                      <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                    ) : (
                      <FloppyDiskIcon data-icon="inline-start" />
                    )}
                    Guardar
                  </Button>
                </>
              )}
            </div>
          }
        >
          <span className="inline-flex flex-wrap items-center gap-2">
            {title}
            {principal ? <PrincipalBadge /> : null}
            {campus?.status === "I" ? <CampusStatusBadge status="I" /> : null}
          </span>
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>

      <TableScreenBody>
        {/* Ubicación pendiente (Regla 85, E.2.PRI.1): aviso en caja arriba del formulario; no bloquea nada. */}
        {mode === "edit" && !location.trim() ? (
          <Alert variant="warning" className="mb-4">
            <WarningIcon aria-hidden />
            <AlertDescription className="text-foreground">
              Ubicación pendiente. Geolocalice la sede desde su dirección o márquela en el mapa.
            </AlertDescription>
          </Alert>
        ) : null}
        {readOnly ? null : <NotaObligatorios className="mb-4" />}
        <Accordion
          multiple
          // Recién creada (E.2.AGR.4): Datos plegado, para ver el catálogo de especialidades sin desplazarse.
          // En Ver detalle, las condiciones también desplegadas (E.2.DET.1).
          defaultValue={
            justSaved
              ? ["especialidades"]
              : readOnly
                ? ["datos", "especialidades", "condiciones"]
                : ["datos", "especialidades"]
          }
          keepMounted
          className="gap-4"
        >
          <AccordionItem value="datos" className={accordionItemClassName}>
            <AccordionTrigger className={accordionTriggerClassName}>
              {sectionTitle(1, "Datos de la sede", pendingData(values, creating))}
            </AccordionTrigger>
            <AccordionContent>
              <div className="-mx-4 bg-card px-4 pt-4">
                <form
                  id={FORM_ID}
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault()
                    form.handleSubmit()
                  }}
                >
                  <FormDisabledProvider disabled={readOnly}>
                    <div className="grid grid-cols-1 gap-x-4 gap-y-5 pb-4 md:grid-cols-12">
                      {/* Establecimiento (Regla 19): se elige primero; después de guardar no cambia. */}
                      {mode === "create" ? (
                        <div className="md:col-span-12">
                          <form.AppField
                            name="establishmentId"
                            listeners={{
                              onChange: () => {
                                form.setFieldValue("zoneId", null)
                                form.resetField("consecutive")
                              },
                            }}
                          >
                            {(f) => (
                              <f.SelectField
                                label="Establecimiento"
                                required
                                placeholder="Elija el establecimiento"
                                options={establishments.map((e) => ({ value: e.id, label: e.name }))}
                                emptyValue={null}
                              />
                            )}
                          </form.AppField>
                        </div>
                      ) : moving ? (
                        <div className="md:col-span-9">
                          <form.AppField name="establishmentId">
                            {(f) => (
                              <f.SelectField
                                label="Establecimiento"
                                required
                                options={establishments.map((e) => ({ value: e.id, label: e.name }))}
                                emptyValue={null}
                                description="Mover a otro establecimiento: la sede llega como anexa."
                              />
                            )}
                          </form.AppField>
                        </div>
                      ) : (
                        // En la principal comparte la fila con el consecutivo, a partes iguales.
                        <div className={principal ? "md:col-span-6" : "md:col-span-9"}>
                          <ReadOnlyValue id="campus-establishment" label="Establecimiento" value={campus?.establishmentName ?? ""} locked required />
                        </div>
                      )}

                      {canTransfer ? (
                        <div className="flex items-start md:col-span-3 md:pt-2">
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <Button type="button" variant="outline" color="neutral" className="h-10 w-full md:w-auto" />
                              }
                            >
                              <ArrowsLeftRightIcon data-icon="inline-start" />
                              Cambiar establecimiento
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-auto min-w-60">
                              {moving ? (
                                <DropdownMenuItem className="normal-case tracking-normal" onClick={stopMoving}>
                                  <XIcon />
                                  Dejar en {campus?.establishmentName}
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem className="normal-case tracking-normal" onClick={() => setMoving(true)}>
                                  <ArrowsLeftRightIcon />
                                  Mover a otro establecimiento
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                className="normal-case tracking-normal"
                                disabled={consultaConversion.consultando}
                                onClick={() => void consultaConversion.consultar(() => setConverting(true))}
                              >
                                <BankIcon />
                                Convertir en establecimiento
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      ) : null}

                      <FormDisabledProvider disabled={sinEstablecimiento}>
                        {principal ? (
                          <div className="md:col-span-6">
                            <ReadOnlyValue id="campus-consecutive" label="Consecutivo de la sede" value="1" description="Asignado por el sistema." />
                          </div>
                        ) : (
                          <div className="md:col-span-3">
                            <form.AppField
                              name="consecutive"
                              validators={{ onChange: validateConsecutiveInTarget, onSubmit: validateConsecutiveInTarget }}
                            >
                              {(f) => (
                                <f.NumberField
                                  label="Consecutivo de la sede"
                                  required
                                  maxDigits={2}
                                  description={
                                    mode === "create" && nextConsecutive != null
                                      ? "Siguiente disponible."
                                      : originalTaken && campus
                                        ? `El ${Number(campus.consecutive)} ya existe en ${establishmentName(moveTarget)}.`
                                        : undefined
                                  }
                                />
                              )}
                            </form.AppField>
                          </div>
                        )}

                        {principal && campus ? (
                          // Regla 85: lo que viene del establecimiento se muestra en solo lectura.
                          <div className="md:col-span-12">
                            <SyncedWithEstablishment
                              pairs={[
                                ["Nombre de la sede", campus.name],
                                ["Código DANE antiguo", campus.dane],
                                ...(campus.zoneSynced ? ([["Zona", campus.zoneName]] as [string, string][]) : []),
                                ["Barrio", campus.neighborhood],
                                ["Comuna", campus.commune],
                                ["Dirección", campus.address],
                                ["Teléfono", campus.phone],
                              ]}
                            />
                          </div>
                        ) : (
                          <>
                            <div className="md:col-span-3">
                              <form.AppField name="name">
                                {(f) => (
                                  <f.TextField
                                    label="Nombre de la sede"
                                    required
                                    maxLength={150}
                                    showCounter
                                    transform={(v) => toTextoInput(v, 150)}
                                  />
                                )}
                              </form.AppField>
                            </div>
                            <div className="md:col-span-3">
                              <form.AppField name="dane">
                                {(f) => <f.NumberField label="Código DANE antiguo" required maxDigits={12} />}
                              </form.AppField>
                            </div>
                          </>
                        )}

                        {principal && campus?.zoneSynced ? null : (
                          <div className={principal ? "md:col-span-12" : "md:col-span-3"}>
                            <form.AppField name="zoneId">
                              {() => <ZoneRadioField label="Zona" options={zoneOptions} />}
                            </form.AppField>
                          </div>
                        )}

                        {principal ? null : (
                          <>
                            <div className="md:col-span-3">
                              <form.AppField name="neighborhood" listeners={{ onBlur: autoLocate }}>
                                {(f) => <f.TextField label="Barrio" maxLength={100} transform={(v) => toTextoInput(v, 100)} />}
                              </form.AppField>
                            </div>
                            <div className="md:col-span-3">
                              <form.AppField name="commune">
                                {(f) => <f.TextField label="Comuna" maxLength={50} transform={(v) => toTextoInput(v, 50)} />}
                              </form.AppField>
                            </div>
                            <div className="md:col-span-3">
                              <form.AppField name="address" listeners={{ onBlur: autoLocate }}>
                                {(f) => (
                                  <f.TextField kind="direccion" label="Dirección de la sede" maxLength={150} transform={(v) => toDireccionInput(v, 150)} />
                                )}
                              </form.AppField>
                            </div>
                            <div className="md:col-span-3">
                              <form.AppField name="phone">
                                {(f) => (
                                  <f.TextField label="Teléfono de la sede" inputMode="tel" maxLength={16} transform={toTelefonoInput} />
                                )}
                              </form.AppField>
                            </div>
                          </>
                        )}

                        {principal ? (
                          <>
                            {schedulesBlock}
                            {attendsBlock}
                            {mapsBlock}
                          </>
                        ) : (
                          <>
                            {mapsBlock}
                            {schedulesBlock}
                            {attendsBlock}
                          </>
                        )}
                      </FormDisabledProvider>
                    </div>
                  </FormDisabledProvider>
                </form>
              </div>
            </AccordionContent>
          </AccordionItem>

          {campus ? (
            <AccordionItem value="especialidades" className={accordionItemClassName}>
              <AccordionTrigger
                className={accordionTriggerClassName}
                accion={
                  readOnly || !puedeEditar ? null : (
                    <Button type="button" variant="fill" color="primary" size="sm" onClick={() => setAddingSpecialty(true)}>
                      <ControlPointIcon data-icon="inline-start" />
                      Agregar especialidad
                    </Button>
                  )
                }
              >
                Especialidades de la sede
              </AccordionTrigger>
              <AccordionContent>
                <div className="-mx-4 bg-card px-4 py-4">
                  <CampusSpecialtiesSection
                    campusId={campus.id}
                    readOnly={readOnly || !puedeEditar}
                    adding={addingSpecialty}
                    onAddingChange={setAddingSpecialty}
                  />
                </div>
              </AccordionContent>
            </AccordionItem>
          ) : null}

          {/* Condiciones y otras plantas físicas (informe 3.1): del mismo formulario, se guardan con Guardar. */}
          <FormDisabledProvider disabled={readOnly || sinEstablecimiento}>
            <AccordionItem value="condiciones" className={accordionItemClassName}>
              <AccordionTrigger className={accordionTriggerClassName}>{sectionTitle(2, "Condiciones de la sede")}</AccordionTrigger>
              <AccordionContent>
                <div className="-mx-4 bg-card px-4">
                  <CampusConditionsFields form={form} />
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="tic" className={accordionItemClassName}>
              <AccordionTrigger className={accordionTriggerClassName}>
                {sectionTitle(3, "Tecnologías de la información y las comunicaciones (TIC)", pendingTic)}
              </AccordionTrigger>
              <AccordionContent>
                <div className="-mx-4 bg-card px-4">
                  <CampusTicFields
                    form={form}
                    websiteRegistered={websiteRegistered}
                    nonOfficial={nonOfficial}
                    offeredLevelIds={ticDetail?.offeredLevelIds ?? []}
                  />
                </div>
              </AccordionContent>
            </AccordionItem>

            {nonOfficial ? (
              <AccordionItem value="plantas" className={accordionItemClassName}>
                <AccordionTrigger
                  className={accordionTriggerClassName}
                  accion={
                    readOnly ? null : (
                      <Button
                        type="button"
                        variant="fill"
                        color="primary"
                        size="sm"
                        disabled={sinEstablecimiento}
                        onClick={() => form.insertFieldValue("conditions.physicalPlants", 0, "")}
                      >
                        <ControlPointIcon data-icon="inline-start" />
                        Agregar planta física
                      </Button>
                    )
                  }
                >
                  {sectionTitle(4, "Otras plantas físicas", pendingPlants)}
                </AccordionTrigger>
                <AccordionContent>
                  <div className="-mx-4 bg-card px-4">
                    <CampusPlantsFields form={form} />
                  </div>
                </AccordionContent>
              </AccordionItem>
            ) : null}
          </FormDisabledProvider>
        </Accordion>
      </TableScreenBody>

      {/* Quitar una jornada con dependencias (Regla 84): bloqueo con la lista y un solo botón (E.2.ESP.3). */}
      <AlertDialog open={scheduleBlock != null} onOpenChange={(open) => !open && setScheduleBlock(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-start gap-2">
              <ProhibitIcon className="mt-0.5 size-6 shrink-0 text-red" aria-hidden />
              No se puede quitar la jornada {scheduleBlock?.schedule}
            </AlertDialogTitle>
            <AlertDialogDescription render={<div />} className="flex flex-col gap-2">
              <p>
                No se puede quitar la jornada <strong className="font-semibold text-foreground">{scheduleBlock?.schedule}</strong>{" "}
                de <strong className="font-semibold text-foreground">{scheduleBlock?.campus}</strong> porque tiene:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                {scheduleBlock?.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="text-muted-foreground">{scheduleBlock?.closing}</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="fill" color="primary">
              <CheckIcon data-icon="inline-start" />
              Entendido
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Nombre repetido (Regla 52): advertencia, no bloqueo. */}
      <AlertDialog open={repeatedName != null} onOpenChange={(open) => !open && setRepeatedName(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-start gap-2">
              <WarningIcon className="mt-0.5 size-6 shrink-0 text-orange" aria-hidden />
              Nombre de sede repetido
            </AlertDialogTitle>
            <AlertDialogDescription>
              Ya existe una sede llamada{" "}
              <strong className="font-semibold text-foreground">{repeatedName?.values.name.trim()}</strong> en{" "}
              <strong className="font-semibold text-foreground">{repeatedName?.establishment}</strong>. Las dos sedes tendrán
              el mismo nombre. ¿Desea continuar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline" color="neutral">
              <XIcon data-icon="inline-start" />
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              color="primary"
              onClick={() => {
                if (repeatedName) proceed(repeatedName.values)
                setRepeatedName(null)
              }}
            >
              <ArrowRightIcon data-icon="inline-start" />
              Continuar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {campus ? (
        <MoveCampusConfirm
          campus={campus}
          establishment={moveConfirm ? establishmentName(moveConfirm.establishmentId) : ""}
          open={moveConfirm != null}
          onCancel={() => setMoveConfirm(null)}
          onConfirm={() => {
            if (moveConfirm) save(moveConfirm)
            setMoveConfirm(null)
          }}
        />
      ) : null}

      {canTransfer && campus ? (
        <ConvertCampusDialog
          campus={campus}
          open={converting}
          onOpenChange={setConverting}
          onConverted={() => {
            setConverting(false)
            navigate({ to: listHref })
          }}
        />
      ) : null}
      <DialogAvisoBloqueo
        open={consultaConversion.bloqueo != null}
        onOpenChange={(open) => !open && consultaConversion.cerrar()}
        titulo={TITULO_BLOQUEO.convertir}
      >
        <MensajeBloqueoCreacion bloqueo={consultaConversion.bloqueo} />
      </DialogAvisoBloqueo>
    </TableScreen>
  )
}

/** Nueva sede y Modificar: el mismo formulario. Ver detalle: `CampusDetailView`. */
export function CampusFormPage() {
  const params = useParams({ strict: false }) as { campusId?: string }
  const isDetail = useMatch({ from: campusDetailRoute.id, shouldThrow: false }) != null
  const campusId = params.campusId ? Number(params.campusId) : null
  const mode: Mode = campusId == null ? "create" : isDetail ? "detail" : "edit"
  const campusQuery = useCampusQuery(campusId)
  // Los valores iniciales se leen una sola vez: el formulario espera también las condiciones.
  const conditionsQuery = useCampusConditionsQuery(campusId)
  const ticQuery = useCampusTicQuery(campusId)
  const search = useSearch({ strict: false }) as { guardada?: boolean }

  if (campusId != null && (campusQuery.isPending || conditionsQuery.isPending || ticQuery.isPending)) {
    return (
      <TableScreen>
        <TableScreenBody>
          <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <SpinnerIcon className="animate-spin" aria-hidden />
            Cargando la sede…
          </div>
        </TableScreenBody>
      </TableScreen>
    )
  }

  if (campusId != null && (campusQuery.isError || !campusQuery.data || conditionsQuery.isError || ticQuery.isError)) {
    // Sin filas el SSO dice que la sede no existe o está borrada.
    const error = campusQuery.error ?? conditionsQuery.error ?? ticQuery.error
    const message = error instanceof Error && error.message.startsWith("La respuesta de")
      ? "No se encontró la sede."
      : getErrorMessage(error)
    return (
      <TableScreen>
        <TableScreenBody>
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-muted-foreground">{message}</p>
            <Button
              render={<Link to={paths.app.establishments.campuses.getHref()} />}
              nativeButton={false}
              variant="outline"
              color="neutral"
              size="sm"
            >
              <ArrowLeftIcon data-icon="inline-start" />
              Volver a sedes
            </Button>
          </div>
        </TableScreenBody>
      </TableScreen>
    )
  }

  // Ver detalle: fichas de solo lectura con buscador, no el formulario deshabilitado (CLAUDE.md §13).
  if (mode === "detail" && campusQuery.data) {
    return (
      <CampusDetailView
        campus={campusQuery.data}
        conditionsDetail={conditionsQuery.data ?? null}
        ticDetail={ticQuery.data ?? null}
      />
    )
  }

  // `key`: los valores iniciales del formulario se leen una sola vez al montar.
  return (
    <CampusForm
      key={`${mode}-${campusId ?? "nueva"}`}
      mode={mode}
      campus={campusQuery.data ?? null}
      conditionsDetail={conditionsQuery.data ?? null}
      ticDetail={ticQuery.data ?? null}
      justSaved={mode === "edit" && search.guardada === true}
    />
  )
}
