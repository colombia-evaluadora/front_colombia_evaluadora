import { Link, useLocation, useNavigate } from "@tanstack/react-router"
import { useEffect, useRef, useState, type FormEvent } from "react"

import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { Button } from "@/components/ui/button"
import { NotaObligatorios } from "@/components/nota-obligatorios"
import { FloppyDiskIcon, InfoIcon, XIcon } from "@/components/ui/icons"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { MarcaPendientes } from "@/components/marca-pendientes"

import { paths } from "@/config/paths"
import { establishmentCreatedMessage, SUCCESS_MESSAGES } from "@/lib/success-messages"
import { getErrorMessage } from "@/lib/api-client"
import { EstablishmentDetailsForm } from "@/features/establishment/institution/components/forms/form-establishment"
import {
  useDirectivosPersistence,
  type PendingInvitation,
} from "@/features/establishment/institution/hooks/use-directivos-persistence"
import { useCreate } from "@/features/establishment/institution/api/mutations/use-create"
import { useUpdate } from "@/features/establishment/institution/api/mutations/use-update"
import { useEstablishmentQuery } from "@/features/establishment/institution/api/query/use-establishment"
import { usePuedeGestionarEstablecimientosQuery } from "@/features/establishment/institution/api/query/use-puede-gestionar-establecimientos"
import {
  createEmptyOrganization,
  type EstablishmentDetails,
} from "@/features/establishment/institution/api/types/establishment"
import {
  DialogBloqueo,
  type Bloqueo,
} from "@/features/administration/listas-valor/components/dialog-bloqueo"
import { toBloqueoZona } from "@/features/establishment/institution/utils/bloqueo-zona"
import type { Employee } from "@/features/establishment/employees/api/types/employee"
import type { Person } from "@/features/establishment/employees/api/types/person"
import { UserDetailsForm } from "@/features/establishment/employees/components/forms/form-user-details"
import {
  DirectivosReadOnly,
  DirectivosSoloLecturaNota,
} from "@/features/establishment/institution/components/directivos-read-only"
import { contarPendientesEstablecimiento, isPersonEmpty, validateEstablishmentForm } from "@/features/establishment/institution/utils/validate-form"
import { useOwnershipTypesQuery } from "@/features/establishment/institution/api/query/use-ownership-types"
import { esSectorNoOficial } from "@/features/establishment/institution/utils/sector"
import { NoticeOutlet, useNotify } from "@/components/notice/notice-context"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { findPredeterminado, useCatalogQuery } from "@/features/establishment/employees/api/query/use-catalogs"
import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog"
import { CATALOGS } from "@/lib/catalogs"
import { createEmptyPerson } from "@/features/establishment/employees/api/types/person"
import {
  fetchDirectivoPorDocumento,
  toPersonaProtegida,
} from "@/features/establishment/institution/api/query/use-directivo-por-documento"

/** Caret a la izquierda del título solo en esta página, sin tocar el Accordion compartido. */
const accordionTriggerClassName =
  "flex-row-reverse justify-end items-center gap-2 py-3 text-base **:data-[slot=accordion-trigger-icon]:ml-0 **:data-[slot=accordion-trigger-icon]:size-4"

/** Los dos bloques de la página: cabecera gris y adentro sus tarjetas blancas. */
const accordionItemClassName = "overflow-hidden rounded-lg border border-border bg-card not-last:border-b"


// Sin `id`: lo asigna el backend al crear.
function createInitialEstablishmentValues(): EstablishmentDetails {
  return {
    basicInfo: {
      name: "",
      dane: "",
      nit: "",
      ownershipType: null,
      serviceModality: null,
      contractedQuotaProvider: false,
    },
    address: {
      municipality: null,
      zone: null,
      district: null,
      commune: null,
      locality: null,
      address: "",
    },
    contact: {
      email: "",
      website: "",
      phone: "",
      fax: "",
    },
    additionalInfo: {
      approvalResolution: "",
      teachingLanguage: null,
      calendar: null,
      costRegime: null,
      populationGender: null,
      tuitionRange: null,
      disabilityType: null,
      operatingLicense: false,
      licenseStatus: "",
      licenseDate: null,
      ethnicAttention: false,
      giftedAttention: false,
      subsidy: false,
    },
    organization: createEmptyOrganization(),
    principal: createEmptyPerson(),
    secretary: createEmptyPerson(),
  }
}

// Rector y secretaria ya registrados solo cambian por documento (Regla 11): se comparan por él, así
// el autocompletado y la vista protegida no cuentan como cambio.
const firmaPersona = (p: Person | null) =>
  p && (p.id || p.protegida) ? { documentType: p.documentType?.id ?? null, identification: p.identification } : p
const firma = (v: EstablishmentDetails) =>
  JSON.stringify({ ...v, principal: firmaPersona(v.principal), secretary: firmaPersona(v.secretary) })

export function AddEstablishmentPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { notify: notifyLayout, dismiss } = useNotify()
  // Al salir se borra un error pendiente (vive en el layout); el éxito se mantiene.
  const lastNoticeIsErrorRef = useRef(false)
  function notify(message: string, options?: Parameters<typeof notifyLayout>[1]) {
    lastNoticeIsErrorRef.current = options?.variant === "error"
    notifyLayout(message, options)
  }
  useEffect(
    () => () => {
      if (lastNoticeIsErrorRef.current) dismiss()
    },
    [dismiss],
  )
  const establishmentIdParam = location.pathname.includes("/editar/")
    ? location.pathname.split("/editar/").at(1) ?? null
    : null
  const establishmentId = establishmentIdParam !== null ? Number(establishmentIdParam) : null
  const isEditMode = establishmentId !== null && !Number.isNaN(establishmentId)
  // Sin Guardar, entrar por URL lleva al detalle (editar) o a la lista (agregar).
  const { puedeEditar, isLoading: permisoCargando } = useMenuPermission("ESTABLECIMIENTO")
  // Crear y cambiar rector o secretaria: Guardar y nivel territorial (V574, Regla 1).
  const { data: puedeGestionarDirectivos, isLoading: directivosCargando } = usePuedeGestionarEstablecimientosQuery(isEditMode ? "editar" : "crear")
  const directivosSoloLectura = puedeGestionarDirectivos !== true
  useEffect(() => {
    if (permisoCargando || directivosCargando) return
    if (isEditMode ? puedeEditar : puedeGestionarDirectivos) return
    navigate({
      to: isEditMode
        ? paths.app.establishments.detail.getHref(establishmentId)
        : paths.app.establishments.general.getHref(),
      search: (prev) => prev,
      replace: true,
    })
  }, [permisoCargando, directivosCargando, isEditMode, puedeEditar, puedeGestionarDirectivos, establishmentId, navigate])
  const [formValues, setFormValues] = useState<EstablishmentDetails>(createInitialEstablishmentValues)
  // Base para «Guardar sin cambios»: vacío (con predeterminados) al crear, lo guardado al editar.
  const [inicial, setInicial] = useState<EstablishmentDetails>(createInitialEstablishmentValues)
  // `null` en edición = conservar el escudo guardado.
  const [shield, setShield] = useState<File | null>(null)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  // La foto va en el multipart del funcionario, no del establecimiento.
  const [photos, setPhotos] = useState<Record<string, File | null>>({
    principal: null,
    secretary: null,
  })
  // Se reenvía al guardar para no pisar con `null` los campos de empleo.
  const [principalEmployee, setPrincipalEmployee] = useState<Employee | null>(null)
  const [secretaryEmployee, setSecretaryEmployee] = useState<Employee | null>(null)
  // Snapshot del autocompletado (solo si el match no trae `id`) para detectar ediciones antes de guardar.
  const principalMatchRef = useRef<Partial<Person> | null>(null)
  const secretaryMatchRef = useRef<Partial<Person> | null>(null)

  const establishmentQuery = useEstablishmentQuery(establishmentId, isEditMode)

  useEffect(() => {
    if (!isEditMode) {
      setFormValues(createInitialEstablishmentValues())
      setInicial(createInitialEstablishmentValues())
      predeterminadosAplicados.current.clear()
      setHasSubmitted(false)
      setPrincipalEmployee(null)
      setSecretaryEmployee(null)
      principalMatchRef.current = null
      secretaryMatchRef.current = null
      return
    }

    if (establishmentQuery.data?.status === "ok") {
      const existing = establishmentQuery.data.establishment
      setFormValues(existing)
      setInicial(existing)
      setHasSubmitted(false)
      setPrincipalEmployee(establishmentQuery.data.principalEmployee)
      setSecretaryEmployee(establishmentQuery.data.secretaryEmployee)
      principalMatchRef.current = null
      secretaryMatchRef.current = null
    }
  }, [establishmentQuery.data, isEditMode])

  // Al editar, el rector y la secretaria guardados son funcionarios existentes: se muestran protegidos
  // (Regla 11), con su contacto enmascarado. Solo para quien puede cambiarlos; los demás los ven en tabla.
  const datosEditados = isEditMode && establishmentQuery.data?.status === "ok" ? establishmentQuery.data.establishment : null
  useEffect(() => {
    if (!datosEditados || !establishmentId || puedeGestionarDirectivos !== true) return
    let cancelado = false
    for (const rol of ["principal", "secretary"] as const) {
      const actual = datosEditados[rol]
      if (!actual?.id || !actual.documentType?.id || !actual.identification) continue
      fetchDirectivoPorDocumento(actual.documentType.id, actual.identification, establishmentId)
        .then((persona) => {
          if (cancelado || !persona) return
          setFormValues((current) => {
            // Si ya se eligió a otra persona, no se pisa.
            if (current[rol]?.id !== actual.id) return current
            return { ...current, [rol]: { ...toPersonaProtegida(persona, actual.documentType), id: actual.id } }
          })
        })
        .catch(() => {
          // Sin la vista protegida se queda lo cargado; guardar no toca su ficha igual.
        })
    }
    return () => {
      cancelado = true
    }
  }, [datosEditados, establishmentId, puedeGestionarDirectivos])

  // Predeterminados de Listas valor: solo al agregar y sobre campos vacíos
  const { data: zonesCat } = useCatalogQuery<CatalogItem>(CATALOGS.ZONES)
  const { data: idiomasCat } = useCatalogQuery<CatalogItem>(CATALOGS.IDIOMAS)
  const { data: calendariosCat } = useCatalogQuery<CatalogItem>(CATALOGS.CALENDARIOS)
  const { data: costRegimenCat } = useCatalogQuery<CatalogItem>(CATALOGS.COST_REGIMEN)
  const { data: populationGendersCat } = useCatalogQuery<CatalogItem>(CATALOGS.POPULATION_GENDERS)
  const { data: rangosTarifasCat } = useCatalogQuery<CatalogItem>(CATALOGS.RANGO_TARIFAS)
  const { data: disabilitiesCat } = useCatalogQuery<CatalogItem>(CATALOGS.DISABILITIES_ATTENDED)
  const { data: documentTypesCat } = useCatalogQuery<CatalogItem>(CATALOGS.DOCUMENT_TYPES)
  const { data: gendersCat } = useCatalogQuery<CatalogItem>(CATALOGS.GENDERS)
  const predeterminadosAplicados = useRef(new Set<string>())

  useEffect(() => {
    if (isEditMode) return
    const zone = findPredeterminado(zonesCat) ?? null
    const extra = {
      teachingLanguage: findPredeterminado(idiomasCat),
      calendar: findPredeterminado(calendariosCat),
      costRegime: findPredeterminado(costRegimenCat),
      populationGender: findPredeterminado(populationGendersCat),
      tuitionRange: findPredeterminado(rangosTarifasCat),
      disabilityType: findPredeterminado(disabilitiesCat),
    }
    const documentType = findPredeterminado(documentTypesCat) ?? null
    const gender = findPredeterminado(gendersCat) ?? null
    // Una sola vez por campo: si el usuario elige "Seleccione" no se vuelve a llenar
    const aplicar = (key: string, vacio: boolean, item: CatalogItem | null | undefined) => {
      if (!item || !vacio || predeterminadosAplicados.current.has(key)) return false
      predeterminadosAplicados.current.add(key)
      return true
    }
    const prev = formValues
    const additionalInfo: Partial<EstablishmentDetails["additionalInfo"]> = {}
    for (const [key, item] of Object.entries(extra)) {
      const field = key as keyof typeof extra
      if (aplicar(field, !prev.additionalInfo[field], item)) Object.assign(additionalInfo, { [field]: item })
    }
    const conZona = aplicar("zone", !prev.address.zone, zone)
    const personas = (["principal", "secretary"] as const).map((rol) => {
      const person = prev[rol]
      return {
        rol,
        doc: !!person && aplicar(`${rol}.documentType`, !person.documentType, documentType),
        gen: !!person && aplicar(`${rol}.gender`, !person.gender, gender),
      }
    })
    if (Object.keys(additionalInfo).length === 0 && !conZona && personas.every((p) => !p.doc && !p.gen)) return
    // También en la base: los predeterminados no cuentan como cambio.
    const conPredeterminados = (current: EstablishmentDetails): EstablishmentDetails => {
      const next = {
        ...current,
        address: conZona ? { ...current.address, zone } : current.address,
        additionalInfo: { ...current.additionalInfo, ...additionalInfo },
      }
      for (const { rol, doc, gen } of personas) {
        const person = current[rol]
        if (person && (doc || gen)) next[rol] = { ...person, ...(doc && { documentType }), ...(gen && { gender }) }
      }
      return next
    }
    setFormValues(conPredeterminados)
    setInicial(conPredeterminados)
  }, [
    isEditMode,
    formValues,
    zonesCat,
    idiomasCat,
    calendariosCat,
    costRegimenCat,
    populationGendersCat,
    rangosTarifasCat,
    disabilitiesCat,
    documentTypesCat,
    gendersCat,
  ])

  const { data: legalTypes = [] } = useOwnershipTypesQuery()
  const naturaleza = legalTypes.find((item) => item.id === formValues.basicInfo.ownershipType?.id)
  const opcionesValidacion = {
    validarDirectivos: !directivosSoloLectura,
    sectorNoOficial: naturaleza ? esSectorNoOficial(naturaleza.sector) : null,
  }

  // Tras el primer intento de guardar se revalida en cada cambio.
  const validacionVisible = hasSubmitted ? validateEstablishmentForm(formValues, { logo: shield, photos }, opcionesValidacion) : null
  const fieldErrors = validacionVisible?.fieldErrors ?? {}
  const invalidFields = validacionVisible?.invalidFields ?? []

  // Sin `onSuccess`: `handleSubmit` invita a rector/secretaria antes de navegar.
  const createMutation = useCreate({
    mutationConfig: {
      onError: (error) => {
        notify(getErrorMessage(error) || "No se pudo crear el establecimiento.", {
          variant: "error",
        })
      },
    },
  })

  // Rector y secretaria: registro previo, rollback si el EE falla e invitaciones al final.
  const directivos = useDirectivosPersistence(notify)

  // Sin `onSuccess`: igual que en `createMutation`.
  // Cambiar la zona con sedes anexas que no la permiten (Regla 21): bloqueo con Entendido, no un aviso.
  const [bloqueoZona, setBloqueoZona] = useState<Bloqueo | null>(null)

  const updateMutation = useUpdate({
    mutationConfig: {
      onError: (error) => {
        const bloqueo = toBloqueoZona(getErrorMessage(error))
        if (bloqueo) {
          setBloqueoZona(bloqueo)
          return
        }
        notify(getErrorMessage(error) || "No se pudo actualizar el establecimiento.", {
          variant: "error",
        })
      },
    },
  })

  // Cubre todo el guardado, no solo la mutación del EE: evita doble registro por doble clic.
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return
    setIsSubmitting(true)
    try {
      await submit()
    } finally {
      setIsSubmitting(false)
    }
  }

  async function submit() {
    // Sin saber todavía si el panel es editable no se guarda: se perdería el rector.
    if (directivosCargando) return
    directivos.reset()
    setHasSubmitted(true)

    const validation = validateEstablishmentForm(formValues, { logo: shield, photos }, opcionesValidacion)

    if (validation.errors.length > 0) {
      notify("Completa los campos obligatorios antes de guardar.", { variant: "error" })
      return
    }

    let nextPrincipal = formValues.principal
    let nextSecretary = formValues.secretary
    const pendingInvitations: PendingInvitation[] = []

    // En solo lectura no se toca a rector/secretaria: su PATCH no pasaría el rango de Funcionarios.
    if (!directivosSoloLectura) {
      try {
        const persistedPrincipal = await directivos.persistPersonIfAny(
          nextPrincipal,
          principalEmployee,
          "Rector",
          photos["principal"] ?? null,
          principalMatchRef.current,
        )
        if (persistedPrincipal) {
          nextPrincipal = persistedPrincipal.person
          if (persistedPrincipal.pendingInvitation) pendingInvitations.push(persistedPrincipal.pendingInvitation)
        }

        const persistedSecretary = await directivos.persistPersonIfAny(
          nextSecretary,
          secretaryEmployee,
          "Secretaria",
          photos["secretary"] ?? null,
          secretaryMatchRef.current,
        )
        if (persistedSecretary) {
          nextSecretary = persistedSecretary.person
          if (persistedSecretary.pendingInvitation) pendingInvitations.push(persistedSecretary.pendingInvitation)
        }
      } catch {
        // Si el rector se guardó y la secretaria no, se deshace el rector.
        await directivos.cancelarPendientesRegistrados()
        return
      }
    }

    const nextValues: EstablishmentDetails = {
      ...formValues,
      principal: nextPrincipal,
      secretary: nextSecretary,
    }

    if (isEditMode && establishmentId) {
      try {
        const result = await updateMutation.mutateAsync({
          establishmentId,
          values: { ...nextValues, id: establishmentId },
          logo: shield,
        })
        if (result.status === "error") {
          notify(result.message, { variant: "error" })
          await directivos.cancelarPendientesRegistrados()
          return
        }
      } catch {
        // El `onError` de `updateMutation` ya avisó el motivo.
        await directivos.cancelarPendientesRegistrados()
        return
      }

      await directivos.enviarInvitacionesPendientes(pendingInvitations)
      const { avisos, variant } = directivos.takeActivationNotices()
      notify(
        [SUCCESS_MESSAGES.establishment.updated, ...avisos].join(" "),
        variant ? { variant } : undefined,
      )
      // Es el aviso del guardado (aunque sea "error" por la activación): sigue en la tabla.
      lastNoticeIsErrorRef.current = false
      navigate({ to: paths.app.establishments.general.getHref(), search: (prev) => prev })
      return
    }

    let result: Awaited<ReturnType<typeof createMutation.mutateAsync>>
    try {
      result = await createMutation.mutateAsync({ values: nextValues, logo: shield })
    } catch {
      // El EE nunca se creó: seguro cancelar.
      await directivos.cancelarPendientesRegistrados()
      return
    }

    if (result.status === "error") {
      notify(result.message, { variant: "error" })
      await directivos.cancelarPendientesRegistrados()
      return
    }

    await directivos.enviarInvitacionesPendientes(pendingInvitations)
    const { avisos, variant } = directivos.takeActivationNotices()
    notify(
      // Tipo de documento y género vienen precargados: no cuentan como secretaria diligenciada.
      [establishmentCreatedMessage(!isPersonEmpty(nextSecretary)), ...avisos].join(" "),
      variant ? { variant } : undefined,
    )
    lastNoticeIsErrorRef.current = false
    navigate({ to: paths.app.establishments.general.getHref(), search: (prev) => prev })
  }

  const isPending = isSubmitting || createMutation.isPending || updateMutation.isPending || directivosCargando

  const listHref = paths.app.establishments.general.getHref()
  // Solo al editar: al crear, quien llega a esta pantalla siempre puede registrarlos.
  const directivosEnTabla = isEditMode && directivosSoloLectura && !directivosCargando
  // Marca de obligatorios vacíos en cada sección, al crear y al modificar; el número solo al crear (CLAUDE.md §13).
  const pendientes = contarPendientesEstablecimiento(formValues)
  // Directivos en tabla (solo lectura): no se editan, así que no quedan pendientes.
  const pendientesDirectivos = directivosEnTabla || directivosSoloLectura ? 0 : pendientes.directivos

  // Escudo y fotos adjuntos también cuentan como cambio.
  const sucio = firma(formValues) !== firma(inicial) || shield !== null || Object.values(photos).some(Boolean)
  // Cancelar vuelve a como se abrió: vacío al crear, lo guardado al editar.
  function descartarCambios() {
    setFormValues(inicial)
    setShield(null)
    setPhotos({ principal: null, secretary: null })
    setHasSubmitted(false)
    principalMatchRef.current = null
    secretaryMatchRef.current = null
  }
  const nombreGuardado = establishmentQuery.data?.status === "ok" ? establishmentQuery.data.establishment.basicInfo.name : ""

  return (
    <TableScreen>
      {/* El encabezado es sticky: Cancelar y Guardar quedan a mano en todo el formulario. */}
      <TableScreenHeader>
        <TableScreenTitle
          ruta={
            <Link to={listHref} search={(prev) => prev} className="hover:text-foreground">
              Establecimientos
            </Link>
          }
          action={
            <div className="flex shrink-0 items-center gap-2">
              {sucio ? (
                <Button variant="outline" color="neutral" size="sm" disabled={isPending} onClick={descartarCambios}>
                  <XIcon data-icon="inline-start" />
                  Cancelar
                </Button>
              ) : (
                <Button
                  render={<Link to={listHref} search={(prev) => prev} />}
                  variant="outline"
                  color="neutral"
                  size="sm"
                  nativeButton={false}
                >
                  <XIcon data-icon="inline-start" />
                  Cerrar
                </Button>
              )}
              <Button
                type="submit"
                form="create-establishment-form"
                variant="fill"
                color="primary"
                size="sm"
                disabled={isPending || !sucio}
              >
                <FloppyDiskIcon data-icon="inline-start" />
                {isPending ? "Guardando..." : "Guardar"}
              </Button>
            </div>
          }
        >
          {isEditMode ? nombreGuardado || "Editar establecimiento" : "Nuevo establecimiento"}
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>

      <TableScreenBody>
        <NotaObligatorios className="mb-4" />
        <form id="create-establishment-form" onSubmit={handleSubmit}>
          <Accordion multiple defaultValue={["datos-establecimiento", "datos-rector-secretaria"]} keepMounted className="gap-4">
            <AccordionItem value="datos-establecimiento" className={accordionItemClassName}>
              <AccordionTrigger className={accordionTriggerClassName}>
                <span className="flex flex-wrap items-center gap-2">
                  {isEditMode ? null : "1. "}Datos de establecimiento
                  <MarcaPendientes pendientes={pendientes.establecimiento} />
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <div className="-mx-4 px-4 pt-4">
                  <EstablishmentDetailsForm
                    value={formValues}
                    onChange={setFormValues}
                    invalidFields={invalidFields}
                    errors={fieldErrors}
                    showValidation={hasSubmitted}
                    shield={shield}
                    onShieldChange={setShield}
                    oferenteEditable={puedeGestionarDirectivos === true}
                    pendientes={pendientes}
                    numerar={!isEditMode}
                  />
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Rector y secretaria en una sola tarjeta, sin acordeones adentro. */}
            <AccordionItem value="datos-rector-secretaria" className={accordionItemClassName}>
              <AccordionTrigger className={accordionTriggerClassName}>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {isEditMode ? null : "2. "}Datos de rector y secretaria
                  <MarcaPendientes pendientes={pendientesDirectivos} />
                  {directivosEnTabla ? <DirectivosSoloLecturaNota /> : null}
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <div className="-mx-4 px-4 pt-4">
                  {/* Quien no puede cambiar a los directivos los ve en tabla, como en el detalle. */}
                  {directivosEnTabla ? (
                    <div className="rounded-lg border border-border bg-card p-4">
                      <DirectivosReadOnly principal={formValues.principal} secretary={formValues.secretary} />
                    </div>
                  ) : (
                  <div className="space-y-5 rounded-lg border border-border bg-card p-4">
                    {isEditMode ? null : (
                      <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm">
                        <InfoIcon className="mt-0.5 size-4 shrink-0 text-blue" aria-hidden />
                        Al guardar se crea la Sede principal con estos datos (jornada Única, consecutivo 1); el Rector
                        recibe el rol Administrador del establecimiento y la Secretaria el de Gestor administrativo del
                        establecimiento. Cada uno recibe un correo para asignar su contraseña.
                      </p>
                    )}
                    <UserDetailsForm
                      role="RECTOR"
                      layout="two-columns"
                      title="Rector"
                      fieldPrefix="principal"
                      establishmentId={isEditMode ? establishmentId : null}
                      disabled={directivosSoloLectura}
                      value={formValues.principal}
                      onChange={(principal) => setFormValues((current) => ({ ...current, principal }))}
                      invalidFields={invalidFields}
                      errors={fieldErrors}
                      showValidation={hasSubmitted}
                      photo={photos["principal"] ?? null}
                      onPhotoChange={(file) =>
                        setPhotos((current) => ({ ...current, principal: file }))
                      }
                      onMatched={(found) => {
                        // Solo sin `id`: con `id` se edita directo por PK.
                        principalMatchRef.current = found && !found.id ? found : null
                      }}
                    />
                    <hr className="border-border" />
                    <UserDetailsForm
                      role="SECRETARY"
                      layout="two-columns"
                      title="Secretaria (opcional)"
                      fieldPrefix="secretary"
                      value={formValues.secretary}
                      onChange={(secretary) => setFormValues((current) => ({ ...current, secretary }))}
                      invalidFields={invalidFields}
                      errors={fieldErrors}
                      showValidation={hasSubmitted}
                      // Con cualquier dato de la secretaria, sus obligatorios llevan asterisco (Regla 77).
                      required={!isPersonEmpty(formValues.secretary)}
                      establishmentId={isEditMode ? establishmentId : null}
                      disabled={directivosSoloLectura}
                      photo={photos["secretary"] ?? null}
                      onPhotoChange={(file) =>
                        setPhotos((current) => ({ ...current, secretary: file }))
                      }
                      onMatched={(found) => {
                        secretaryMatchRef.current = found && !found.id ? found : null
                      }}
                    />
                  </div>
                  )}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </form>
      </TableScreenBody>
      <DialogBloqueo bloqueo={bloqueoZona} onClose={() => setBloqueoZona(null)} />
    </TableScreen>
  )
}
