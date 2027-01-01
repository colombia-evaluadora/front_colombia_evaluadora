import { MatriculaSoportesSection } from "@/features/coverage/matricula/components/forms/form-create-matricula/soportes-section"
import { useAsistenteMatricula } from "@/features/coverage/matricula/hooks/use-asistente-matricula"
import { DetalleConBusqueda } from "@/components/busqueda-detalle"
import { useMatriculaValidacionOpciones } from "@/features/coverage/matricula/hooks/use-matricula-validacion-opciones"
import { useEffect, useMemo, useRef, useState } from "react"

import { OPEN_SECTION_EVENT } from "@/features/coverage/matricula/components/forms/form-create-matricula/fields"
import { enfocarPrimerError } from "@/lib/forms/enfocar-primer-error"
import { useNavigate } from "@tanstack/react-router"
import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"

import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { Button } from "@/components/ui/button"
import { CheckIcon, InfoIcon, PencilIcon, ShieldCheckIcon, SpinnerIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { DialogRegistrarAutorizacion } from "@/features/coverage/matricula/components/dialogs/dialog-registrar-autorizacion"
import { matriculaKeys } from "@/features/coverage/matricula/api/query-keys"
import { useQueryClient } from "@tanstack/react-query"
import { DialogCorregirIdentidadEstudiante } from "@/features/coverage/matricula/components/dialogs/dialog-corregir-identidad-estudiante"
import { NoticeOutlet, NoticeProvider, queueNotice, useNotify } from "@/components/notice/notice-context"

import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { coberturaMatriculaEditarRoute } from "@/router"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { useMatriculaDetailQuery } from "@/features/coverage/matricula/api/query/use-matricula-detail-query"
import { useMatriculaFieldConfigQuery } from "@/features/coverage/matricula/api/query/use-matricula-field-config-query"
import { useEstablecimientoDeSede } from "@/features/coverage/matricula/api/query/use-establecimiento-de-sede"
import { useMatriculaCampusesQuery } from "@/features/coverage/matricula/api/query/use-matricula-campuses-query"
import { useMatriculaDependentCatalogsQuery } from "@/features/coverage/matricula/api/query/use-matricula-dependent-catalogs-query"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"
import { useUpdateMatricula } from "@/features/coverage/matricula/api/mutations/update-matricula"
import { useSaveMatriculaAsignaturas } from "@/features/coverage/matricula/api/mutations/save-matricula-asignaturas"
import { useMatriculaAsignaturasQuery } from "@/features/coverage/matricula/api/query/use-matricula-asignaturas"
import { MatriculaAsignaturasSection } from "@/features/coverage/matricula/components/forms/form-create-matricula/asignaturas-section"
import { findMatriculaUsuarioPorDocumento } from "@/features/coverage/matricula/api/query/use-matricula-usuario-por-documento"
import { useMoveMatricula } from "@/features/coverage/matricula/api/mutations/move-matricula"
import { useMunicipalitiesQuery } from "@/features/establishment/institution/api/query/use-municipalities"
import { MatriculaFormBody } from "@/features/coverage/matricula/components/forms/matricula-form-body"
import { MatriculaToolbar } from "@/features/coverage/matricula/components/matricula-toolbar"
import {
  CambioGradoMatriculaDialog,
  gradeChangeKindLabel,
  moveKindForGradeChange,
  type GradeChangeResult,
} from "@/features/coverage/matricula/components/dialogs/dialog-cambio-grado-matricula"
import {
  CambioMatriculaSummaryDialog,
  type GradeChangeSummary,
} from "@/features/coverage/matricula/components/dialogs/dialog-cambio-matricula-summary"
import {
  CambioSedeMatriculaDialog,
  type CambioSedeConfirmResult,
} from "@/features/coverage/matricula/components/dialogs/dialog-cambio-sede-matricula"
import {
  CambioGrupoMatriculaDialog,
  type GroupChangeResult,
} from "@/features/coverage/matricula/components/dialogs/dialog-cambio-grupo-matricula"
import type { DepartmentOption } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import type {
  BulkGroupChangeClassification,
  CreateMatriculaInput,
} from "@/features/coverage/matricula/api/types/matricula"
import {
  getMatriculaPendingMessage,
  resolveMatriculaMunicipioDepartments,
  validateMatricula,
} from "@/features/coverage/matricula/utils/matricula-form-defaults"
import { applyGradeFieldRules, buildMatriculaFieldSettings } from "@/features/coverage/matricula/utils/matricula-field-settings"
import { SUCCESS_MESSAGES } from "@/lib/success-messages"
import { Badge } from "@/components/ui/badge"
import { BadgeComplementaria } from "@/features/coverage/matricula/components/insignias-matricula"

const EDIT_MATRICULA_FORM_ID = "edit-matricula-form"

// Editar solo con la matrícula Cursando (tabla de acciones de la lista).

const SEDE_CLASSIFICATION_LABELS: Record<BulkGroupChangeClassification, string> = {
  cambioGrado: "Reubicación de sede",
  correccion: "Corrección de matrícula",
}

const BLOQUES_ESTUDIANTE = /^(student|benefits|complementary|conflict|origin|previous|welfare)-/

export function MatriculaEditPage() {
  return (
    <NoticeProvider>
      <MatriculaEditPageContent />
    </NoticeProvider>
  )
}

function MatriculaEditPageContent() {
  const { matriculaId } = coberturaMatriculaEditarRoute.useParams()
  const navigate = useNavigate()
  const { puedeEditar, isLoading: permisoCargando } = useMenuPermission("MATRICULA")
  // Sin Guardar, entrar por URL lleva al detalle.
  // Catálogos que la validación necesita (documento de extranjero, población víctima).
  const validacion = useMatriculaValidacionOpciones()
  useEffect(() => {
    if (!permisoCargando && !puedeEditar) {
      navigate({
        to: paths.app.coberturaMatriculaDetalle.getHref(matriculaId),
        search: (prev) => ({ ...prev, accion: undefined }),
        replace: true,
      })
    }
  }, [permisoCargando, puedeEditar, navigate, matriculaId])
  const { notify, dismiss } = useNotify()
  const { user } = useAuth()
  const { data, isPending, isError, error } = useMatriculaDetailQuery(matriculaId)
  // La configuración de campos es la del colegio de la sede de la matrícula.
  const colegio = useEstablecimientoDeSede({
    sedeId: data?.details?.sedeId,
    sedeNombre: data?.details?.academic.campus,
  })
  const { data: catalogs } = useMatriculaCampusesQuery()
  const { data: municipalities = [] } = useMunicipalitiesQuery()
  const { data: fieldConfig, isError: isFieldConfigError, error: fieldConfigError } =
    useMatriculaFieldConfigQuery({ establecimientoId: colegio.establecimientoId, enabled: colegio.resuelto })
  const configuredFieldSettings = useMemo(
    () => (fieldConfig ? buildMatriculaFieldSettings(fieldConfig) : undefined),
    [fieldConfig],
  )

  useEffect(() => {
    if (isError) notify(getErrorMessage(error), { variant: "error" })
  }, [isError, error, notify])
  useEffect(() => {
    if (isFieldConfigError) notify(getErrorMessage(fieldConfigError), { variant: "error" })
  }, [isFieldConfigError, fieldConfigError, notify])

  const [values, setValues] = useState<CreateMatriculaInput | null>(null)
  const { accion } = coberturaMatriculaEditarRoute.useSearch()
  const [corrigiendo, setCorrigiendo] = useState(accion === "corregir-identidad")
  const [autorizando, setAutorizando] = useState(false)
  const cambiarCorrigiendo = (abierto: boolean) => {
    setCorrigiendo(abierto)
    if (!abierto && accion === "corregir-identidad") {
      navigate({ to: ".", search: (prev) => ({ ...prev, accion: undefined }), replace: true })
    }
  }
  const queryClient = useQueryClient()
  const valoresListos = values != null
  // Ícono de la fila en la lista: cambiar de grupo o de grado se hace en su campo; se abre su sección y se enfoca.
  useEffect(() => {
    if (!valoresListos || (accion !== "cambiar-grupo" && accion !== "cambiar-grado")) return
    const id = accion === "cambiar-grupo" ? "matricula-group" : "matricula-grade"
    window.dispatchEvent(new CustomEvent(OPEN_SECTION_EVENT, { detail: id }))
    requestAnimationFrame(() => {
      const campo = document.getElementById(id)
      campo?.scrollIntoView({ block: "center" })
      campo?.focus()
    })
  }, [valoresListos, accion])
  const grade = values?.academic.grade
  // Estable a propósito: es dep del efecto de validación y el compiler no la memoiza aquí (si cambia en cada render, bucle).
  const fieldSettings = useMemo(() => applyGradeFieldRules(configuredFieldSettings, grade), [configuredFieldSettings, grade])
  const [missingFields, setMissingFields] = useState<string[]>([])
  // Sin autorización (Regla 81) o por adscripción (Regla 8) los bloques 2.2 a 2.9 no se editan: sus faltantes no frenan el guardado.
  const sinBloqueados = (ids: string[]) =>
    data?.details?.restricciones?.sinAutorizacion || data?.details?.restricciones?.origenAdscripcion
      ? ids.filter((id) => !BLOQUES_ESTUDIANTE.test(id)) : ids
  const [hasSubmitted, setHasSubmitted] = useState(false)
  // UI asistida: el agente lee y rellena datos del estudiante y acudiente (nunca guarda).
  useAsistenteMatricula({ values, setValues, matriculaId, invalidFields: missingFields })
  // Valores tal como llegaron: base para detectar cambios de grado, sede, grupo y acudiente.
  const [inicial, setInicial] = useState<CreateMatriculaInput | null>(null)
  // Cambios sin guardar: lo editado contra lo que se cargó (las asignaturas cuentan; los soportes se guardan solos).
  const hayCambios = values != null && inicial != null && JSON.stringify(values) !== JSON.stringify(inicial)
  const initialGrade = inicial?.academic.grade || null
  const initialSede = inicial?.academic.campus || null
  // Por id: dos colegios pueden tener sedes con el mismo nombre.
  const initialSedeId = inicial?.academic.campusId || null
  const initialGroup = inicial?.academic.group || null
  // Si el documento cambia, se sustituye al acudiente (ver `performSave`).
  const initialGuardianDocument = inicial?.guardian ?? null
  const restricciones = data?.details?.restricciones
  // Mientras sea el mismo acudiente, su identidad queda protegida; cambiar el documento lo reemplaza (Sección 2.10).
  const guardianSinCambio =
    Boolean(initialGuardianDocument?.documentNumber) &&
    values?.guardian.documentType === initialGuardianDocument?.documentType &&
    values?.guardian.documentNumber === initialGuardianDocument?.documentNumber
  const [gradeChange, setGradeChange] = useState<{ from: number; to: number } | null>(null)
  const [gradeChangeSummary, setGradeChangeSummary] = useState<GradeChangeSummary | null>(null)
  const summaryNavigateIdRef = useRef(matriculaId)
  const [sedeChange, setSedeChange] = useState<{
    fromSede: string
    toSede: string
    fromGrade: number
    toGrade: number
    fromGroup: string
    toGroup: string
  } | null>(null)
  const [groupChange, setGroupChange] = useState<{ from: string; to: string } | null>(null)
  const [confirmarSalida, setConfirmarSalida] = useState(false)

  // Bloque 15: la media técnica y las asignaturas viven en su propio endpoint, no en el detalle.
  const asignaturasQuery = useMatriculaAsignaturasQuery(matriculaId)
  const asignaturasData = asignaturasQuery.data

  // Estado ajustado durante el render (sin efecto): se siembra una vez y el estado sigue al backend.
  if (data?.status === "ok" && data.details && values === null && municipalities.length > 0 && asignaturasData) {
    const base = resolveMatriculaMunicipioDepartments(data.details, municipalities)
    const resolved = {
      ...base,
      academic: {
        ...base.academic,
        mediaTecnicaExterna: asignaturasData.mediaTecnicaExterna,
        institucionExterna: asignaturasData.institucionExterna,
      },
    }
    setValues(resolved)
    setInicial(resolved)
  }
  const nextStatus = data?.status === "ok" ? data.details?.academic.status : undefined
  if (nextStatus && values && nextStatus !== values.academic.status) {
    setValues({ ...values, academic: { ...values.academic, status: nextStatus } })
  }

  const guardianDocumentType = values?.guardian.documentType ?? ""
  const guardianDocumentNumber = values?.guardian.documentNumber ?? ""
  useEffect(() => {
    const original = initialGuardianDocument
    const changed =
      original != null &&
      (guardianDocumentType !== original.documentType || guardianDocumentNumber !== original.documentNumber)
    if (!changed) return

    const documentTypeId = Number(guardianDocumentType)
    const trimmed = guardianDocumentNumber.trim()
    if (!documentTypeId || trimmed.length < 6) return

    let cancelled = false
    const timeout = setTimeout(() => {
      findMatriculaUsuarioPorDocumento(documentTypeId, trimmed)
        .then((found) => {
          if (cancelled || !found) return
          setValues((prev) =>
            prev
              ? {
                  ...prev,
                  guardian: {
                    ...prev.guardian,
                    firstName: found.firstName,
                    secondName: found.secondName,
                    lastName: found.lastName,
                    secondLastName: found.secondLastName,
                    // Sin esto quedaba el género del acudiente que sale.
                    gender: found.gender,
                  },
                  guardianContact: {
                    ...prev.guardianContact,
                    phone: found.phone,
                    email: found.email,
                  },
                }
              : prev,
          )
        })
        .catch(() => {
        })
    }, 600)

    return () => {
      cancelled = true
      clearTimeout(timeout)
    }
  }, [guardianDocumentType, guardianDocumentNumber, initialGuardianDocument])

  const { data: dependentCatalogs } = useMatriculaDependentCatalogsQuery({
    campusId: values?.academic.campusId || undefined,
    campus: values?.academic.campus || undefined,
    shift: values?.academic.shift || undefined,
    grade: values?.academic.grade ? Number(values.academic.grade) : undefined,
  })
  const toGroupCodigo = dependentCatalogs.groups.find(
    (g) => String(g.id) === values?.academic.group,
  )?.codigo

  const departments: DepartmentOption[] = (() => {
    const byName = new Map<string, DepartmentOption["municipalities"]>()
    for (const municipality of municipalities) {
      const list = byName.get(municipality.department.name) ?? []
      list.push({ id: municipality.id, name: municipality.name })
      byName.set(municipality.department.name, list)
    }
    return Array.from(byName.entries()).map(([name, municipalities]) => ({ name, municipalities }))
  })()

  const updateMatricula = useUpdateMatricula({
    mutationConfig: {
      onError: (error) => {
        notify(getErrorMessage(error), { variant: "error" })
      },
    },
  })

  const moveMatricula = useMoveMatricula({
    mutationConfig: {
      // El move corre después del PATCH: los demás datos ya quedaron guardados.
      onError: (error) => {
        notify(`Los datos se guardaron, pero no se pudo aplicar el cambio: ${getErrorMessage(error)}`, {
          variant: "error",
        })
      },
    },
  })

  useEffect(() => {
    if (!hasSubmitted || !values) return
    setMissingFields(sinBloqueados(validateMatricula(values, undefined, fieldSettings, undefined, validacion)))
  }, [values, hasSubmitted, fieldSettings])

  // Solo se retira el aviso de pendientes: al abrir, el que dejó el alta (p. ej. la solicitud de retiro que falló) sigue a la vista.
  const avisoPendientes = useRef(false)
  useEffect(() => {
    if (missingFields.length === 0) {
      if (avisoPendientes.current) dismiss()
      avisoPendientes.current = false
      return
    }
    if (!values) return
    avisoPendientes.current = true
    notify(getMatriculaPendingMessage(missingFields, values), {
      variant: "error",
      autoCloseMs: 0,
    })
  }, [missingFields, values, notify, dismiss])
  const saveAsignaturas = useSaveMatriculaAsignaturas()
  const saving = updateMatricula.isPending || saveAsignaturas.isPending

  /** ¿Cambió la media técnica o alguna asignatura respecto de lo guardado? */
  function asignaturasCambiaron() {
    if (!values || !asignaturasData) return false
    const media = Boolean(values.academic.mediaTecnicaExterna)
    return (
      media !== asignaturasData.mediaTecnicaExterna ||
      (media && (values.academic.institucionExterna ?? "").trim() !== asignaturasData.institucionExterna.trim()) ||
      Object.keys(values.asignaturas ?? {}).length > 0
    )
  }

  function performSave(onSaved?: () => void) {
    if (!values || !data?.details || saving) return

    const { pkUsuarioAcudiente } = data.details
    // Sin autorizacion (Regla 81) o por adscripcion el contacto del estudiante llega enmascarado y en
    // solo lectura: no se envia al usuario, o se guardarian los asteriscos.
    const pkUsuarioEstudiante =
      data.details.restricciones?.sinAutorizacion || data.details.restricciones?.origenAdscripcion
        ? null
        : data.details.pkUsuarioEstudiante
    const originalGuardianDocument = initialGuardianDocument
    const guardianReplaced =
      originalGuardianDocument != null &&
      (values.guardian.documentType !== originalGuardianDocument.documentType ||
        values.guardian.documentNumber !== originalGuardianDocument.documentNumber)

    updateMatricula.mutate(
      {
        id: matriculaId,
        values,
        pkTpadre: data.details.pkTpadre,
        pkUsuarioEstudiante,
        pkUsuarioAcudiente,
        guardianReplaced,
      },
      {
        onSuccess: async ({ queued }) => {
          if (asignaturasCambiaron()) {
            try {
              await saveAsignaturas.mutateAsync({
                matriculaId,
                academic: values.academic,
                cambios: values.asignaturas ?? {},
              })
              setValues((prev) => (prev ? { ...prev, asignaturas: undefined } : prev))
            } catch (error) {
              notify(`Los datos se guardaron, pero no las asignaturas ni la media técnica: ${getErrorMessage(error)}`, {
                variant: "error",
              })
              return
            }
          }
          if (onSaved) {
            onSaved()
            return
          }
          // Sin conexión quedó en la cola (con las asignaturas detrás): el detalle ya lo muestra.
          // Encolado: el aviso lo muestra el NoticeProvider del detalle al montar (P.1); con `notify` se
          // perdía al desmontarse el de esta página.
          queueNotice(queued ? QUEUED_MESSAGE : SUCCESS_MESSAGES.matricula.updated)
          navigate({ to: paths.app.coberturaMatriculaDetalle.getHref(matriculaId), search: (prev) => ({ ...prev, accion: undefined }) })
        },
      },
    )
  }

  function handleGradeChangeCancel() {
    if (gradeChange && values && initialGrade) {
      setValues({ ...values, academic: { ...values.academic, grade: initialGrade } })
    }
    setGradeChange(null)
  }

  function handleGradeChangeConfirm(result: GradeChangeResult) {
    if (!gradeChange || !values || !data?.matricula) {
      setGradeChange(null)
      return
    }
    const currentGradeChange = gradeChange
    const isSuperior = currentGradeChange.to > currentGradeChange.from
    const moveKind = moveKindForGradeChange(result.kind, isSuperior)
    const toGroup = values.academic.group
    const studentName = `${data.matricula.firstName} ${data.matricula.lastName}`
    setGradeChange(null)
    performSave(() => {
      moveMatricula.mutate(
        {
          kind: moveKind,
          ids: [Number(matriculaId)],
          grupoDestino: Number(toGroup),
          motivo: moveKind !== "corregir" ? result.reason : undefined,
          soporte: moveKind !== "corregir" ? result.supportFile : undefined,
        },
        {
          onSuccess: (moveResult) => {
            const moved = moveResult?.matriculas?.[0]
            summaryNavigateIdRef.current = String(moved?.pkTmatriculaNueva ?? matriculaId)
            setGradeChangeSummary({
              studentName,
              movementKind: "grado",
              movementLabel: gradeChangeKindLabel(result.kind, isSuperior),
              fromCampus: values.academic.campus,
              toCampus: values.academic.campus,
              fromGrade: currentGradeChange.from,
              toGrade: currentGradeChange.to,
              fromGroup: moved?.anterior.grupo ?? data?.matricula?.group ?? "",
              toGroup: moved?.nuevo.grupo ?? toGroupCodigo ?? "",
              gradesAction: result.gradesAction,
              date: new Date(),
              userName: user?.name ?? "",
            })
          },
        },
      )
    })
  }

  function handleGradeChangeSummaryClose() {
    setGradeChangeSummary(null)
    navigate({ to: paths.app.coberturaMatriculaDetalle.getHref(summaryNavigateIdRef.current), search: (prev) => ({ ...prev, accion: undefined }) })
  }

  function handleSedeChangeCancel() {
    if (sedeChange && values && initialSede) {
      setValues({
        ...values,
        academic: {
          ...values.academic,
          campus: initialSede,
          campusId: initialSedeId ?? values.academic.campusId,
        },
      })
    }
    setSedeChange(null)
  }

  function handleSedeChangeConfirm(result: CambioSedeConfirmResult) {
    if (!sedeChange || !values || !data?.matricula) {
      setSedeChange(null)
      return
    }
    const currentSedeChange = sedeChange
    const moveKind = result.classification === "cambioGrado" ? "reubicar" : "corregir"
    const studentName = `${data.matricula.firstName} ${data.matricula.lastName}`
    setSedeChange(null)
    performSave(() => {
      moveMatricula.mutate(
        {
          kind: moveKind,
          ids: [Number(matriculaId)],
          grupoDestino: Number(currentSedeChange.toGroup),
          motivo: moveKind !== "corregir" ? result.reason : undefined,
          soporte: moveKind !== "corregir" ? result.supportFile : undefined,
        },
        {
          onSuccess: (moveResult) => {
            const moved = moveResult?.matriculas?.[0]
            summaryNavigateIdRef.current = String(moved?.pkTmatriculaNueva ?? matriculaId)
            setGradeChangeSummary({
              studentName,
              movementKind: "sede",
              movementLabel: SEDE_CLASSIFICATION_LABELS[result.classification],
              fromCampus: currentSedeChange.fromSede,
              toCampus: currentSedeChange.toSede,
              fromGrade: currentSedeChange.fromGrade,
              toGrade: currentSedeChange.toGrade,
              fromGroup: moved?.anterior.grupo ?? data?.matricula?.group ?? "",
              toGroup: moved?.nuevo.grupo ?? toGroupCodigo ?? "",
              gradesAction: null,
              date: new Date(),
              userName: user?.name ?? "",
            })
          },
        },
      )
    })
  }

  function handleGroupChangeCancel() {
    if (groupChange && values && initialGroup) {
      setValues({ ...values, academic: { ...values.academic, group: initialGroup } })
    }
    setGroupChange(null)
  }

  function handleGroupChangeConfirm(result: GroupChangeResult) {
    if (!groupChange || !values || !data?.matricula) {
      setGroupChange(null)
      return
    }
    const currentGroupChange = groupChange
    const studentName = `${data.matricula.firstName} ${data.matricula.lastName}`
    setGroupChange(null)
    performSave(() => {
      moveMatricula.mutate(
        {
          kind: "corregir",
          ids: [Number(matriculaId)],
          grupoDestino: Number(currentGroupChange.to),
        },
        {
          onSuccess: (moveResult) => {
            const moved = moveResult?.matriculas?.[0]
            summaryNavigateIdRef.current = matriculaId
            setGradeChangeSummary({
              studentName,
              movementKind: "grupo",
              movementLabel: "Corrección de matrícula (Cambio de grupo)",
              fromCampus: values.academic.campus,
              toCampus: values.academic.campus,
              fromGrade: Number(values.academic.grade),
              toGrade: Number(values.academic.grade),
              fromGroup: moved?.anterior.grupo ?? data?.matricula?.group ?? "",
              toGroup: moved?.nuevo.grupo ?? toGroupCodigo ?? "",
              gradesAction: result.gradesAction,
              date: new Date(),
              userName: user?.name ?? "",
            })
          },
        },
      )
    })
  }

  function handleSave() {
    if (!values) return
    setHasSubmitted(true)
    const missing = sinBloqueados(validateMatricula(values, undefined, fieldSettings, undefined, validacion))
    setMissingFields(missing)
    if (missing.length > 0) {
      // P.2: abre la sección del primer campo con error y lo enfoca.
      enfocarPrimerError({
        id: missing[0],
        abrirSeccion: (id) => window.dispatchEvent(new CustomEvent(OPEN_SECTION_EVENT, { detail: id })),
      })
      return
    }

    const originalSede = initialSede
    const currentSede = values.academic.campus
    const originalSedeId = initialSedeId
    const currentSedeId = values.academic.campusId
    const cambioDeSede =
      originalSedeId && currentSedeId
        ? originalSedeId !== currentSedeId
        : Boolean(originalSede && currentSede && originalSede !== currentSede)
    if (originalSede && currentSede && cambioDeSede) {
      const originalGrade = Number(initialGrade)
      const currentGrade = Number(values.academic.grade)
      const etiqueta = (id: string | null | undefined, nombre: string) =>
        catalogs?.sedes.find((sede) => sede.id === id)?.label ?? nombre
      setSedeChange({
        fromSede: etiqueta(originalSedeId, originalSede),
        toSede: etiqueta(currentSedeId, currentSede),
        fromGrade: originalGrade,
        toGrade: currentGrade,
        fromGroup: data?.matricula?.group ?? "",
        toGroup: values.academic.group,
      })
      return
    }

    const original = initialGrade
    const current = values.academic.grade
    if (
      original &&
      current &&
      original !== current &&
      !Number.isNaN(Number(original)) &&
      !Number.isNaN(Number(current))
    ) {
      setGradeChange({ from: Number(original), to: Number(current) })
      return
    }


    const originalGroup = initialGroup
    const currentGroup = values.academic.group
    if (originalGroup && currentGroup && originalGroup !== currentGroup) {
      setGroupChange({ from: originalGroup, to: currentGroup })
      return
    }

    performSave()
  }

  // Cerrar con cambios sin guardar pregunta antes de salir; el estado lo sincroniza el backend, no cuenta.
  const irALista = () =>
    navigate({ to: paths.app.coberturaMatricula.getHref(), search: (prev) => ({ ...prev, accion: undefined }) })
  function cerrar() {
    const hayCambios =
      values != null &&
      inicial != null &&
      JSON.stringify({ ...values, academic: { ...values.academic, status: inicial.academic.status } }) !==
        JSON.stringify(inicial)
    if (hayCambios) setConfirmarSalida(true)
    else irALista()
  }

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          // Miga y «Acción — entidad» (CLAUDE.md §13): Matrícula › Editar — <estudiante>.
          ruta="Matrícula"
          action={
            // Guardar arriba junto a Cerrar, como Agregar estudiante; el primario al final (CLAUDE.md §13).
            // Cerrar con cambios pregunta antes de salir (`cerrar`); sin cambios, Guardar queda deshabilitado.
            <div className="flex flex-wrap items-center gap-2 md:justify-end">
              <Button type="button" variant="outline" color="neutral" size="sm" disabled={saving} onClick={cerrar}>
                <XIcon data-icon="inline-start" />
                {hayCambios ? "Cancelar" : "Cerrar"}
              </Button>
              {values ? (
                <Button
                  type="button"
                  variant="fill"
                  color="primary"
                  size="sm"
                  disabled={saving || !hayCambios}
                  onClick={handleSave}
                >
                  {saving ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <CheckIcon data-icon="inline-start" />}
                  Guardar
                </Button>
              ) : null}
            </div>
          }
        >
          <span className="inline-flex flex-wrap items-center gap-2">
            {data?.matricula ? `Editar — ${data.matricula.firstName} ${data.matricula.lastName}` : "Editar matrícula"}
            {restricciones?.tieneComplementaria ? <BadgeComplementaria /> : null}
            {restricciones?.tipo === "COMPLEMENTARIA" ? (
              <Badge variant="soft" color="secondary" className="rounded-full text-xs font-medium tracking-normal">
                Complementaria
              </Badge>
            ) : null}
          </span>
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>

      {isPending && (
        <div className="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
          <SpinnerIcon className="animate-spin" />
          Cargando…
        </div>
      )}

      {isError && (
        <div className="p-10 text-center text-sm text-destructive">
          {getErrorMessage(error)}
        </div>
      )}

      {data?.status === "ok" &&
        data.matricula &&
        data.matricula.status !== "Cursando" && (
          <div className="p-10 text-center text-sm text-destructive">
            Esta matrícula está {data.matricula.status.toLowerCase()} y no se puede editar.
          </div>
        )}

      {data?.status === "ok" &&
        data.matricula &&
        values &&
        data.matricula.status === "Cursando" && (
        <>
          <TableScreenBody className="rounded-b-none border-b-0">
            <div id={EDIT_MATRICULA_FORM_ID} className="flex flex-col gap-6">
              {/* Formulario largo: buscador de campos en la línea de las acciones (CLAUDE.md §13), como en Ver detalle. */}
              <DetalleConBusqueda
                etiqueta="Buscar un campo o valor"
                acciones={
              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                {/* Regla 43: la identidad no se edita aquí; el back limita a Administrador y Gestor administrativo. */}
                {puedeEditar && data.matricula.status === "Cursando" && restricciones?.tipo !== "COMPLEMENTARIA" ? (
                  <Button type="button" variant="outline" color="neutral" size="sm" onClick={() => setCorrigiendo(true)}>
                    <PencilIcon data-icon="inline-start" />
                    Corregir datos de identidad
                  </Button>
                ) : null}
                <MatriculaToolbar matricula={data.matricula} showModificar={false} />
              </div>
                }
              >
              {restricciones?.anulacionPendiente ? (
                <div role="status" className="flex items-start gap-3 rounded-md border border-red-stroke bg-red-22 px-4 py-3 text-sm">
                  <WarningIcon className="size-5 shrink-0 text-red" aria-hidden />
                  <p>
                    La matrícula de {data.matricula.firstName} {data.matricula.lastName} tiene una anulación pendiente:
                    el Administrador territorial cerró la solicitud de retiro sin retiro. Anule la matrícula desde la lista
                    para continuar; mientras tanto no se cambian sede, jornada, grado ni grupo.
                  </p>
                </div>
              ) : null}
              {restricciones?.retiroSolicitadoPor ? (
                <div role="status" className="flex items-start gap-3 rounded-md border border-yellow-stroke bg-yellow-22 px-4 py-3 text-sm">
                  <WarningIcon className="size-5 shrink-0 text-yellow" aria-hidden />
                  <p>
                    La matrícula de {data.matricula.firstName} {data.matricula.lastName} tiene un retiro solicitado por{" "}
                    {restricciones.retiroSolicitadoPor}. Responda la solicitud (Retirar u Objetar) para cambiar sede,
                    jornada, grado o grupo.
                  </p>
                </div>
              ) : null}
              {restricciones?.sinAutorizacion ? (
                <div role="status" className="flex items-start gap-3 rounded-md border border-yellow-stroke bg-yellow-22 px-4 py-3 text-sm">
                  <WarningIcon className="size-5 shrink-0 text-yellow" aria-hidden />
                  <div className="flex flex-1 flex-col gap-1">
                    <p className="font-semibold">Falta la autorización de tratamiento de datos del acudiente.</p>
                    <p>
                      Los datos del estudiante (bloques 2 a 9) están en solo lectura y enmascarados. Puede editar los datos de
                      la matrícula, los del acudiente, los soportes y las asignaturas matriculadas.
                    </p>
                  </div>
                  <Button type="button" variant="outline" color="neutral" size="sm" onClick={() => setAutorizando(true)}>
                    <ShieldCheckIcon data-icon="inline-start" />
                    Registrar autorización
                  </Button>
                  {autorizando ? (
                    <DialogRegistrarAutorizacion
                      matricula={data.matricula}
                      onOpenChange={setAutorizando}
                      onDone={async () => {
                        // Se resiembra el formulario con los datos ya sin enmascarar.
                        await queryClient.refetchQueries({ queryKey: matriculaKeys.detalle(matriculaId) })
                        setValues(null)
                        setInicial(null)
                      }}
                    />
                  ) : null}
                </div>
              ) : restricciones?.origenAdscripcion ? (
                <div role="status" className="flex items-start gap-3 rounded-md border border-blue-stroke bg-blue-22 px-4 py-3 text-sm">
                  <InfoIcon className="size-5 shrink-0 text-blue" aria-hidden />
                  <p>
                    Estudiante de {restricciones.origenAdscripcion} por adscripción: sus datos se ven protegidos y en solo
                    lectura. Los corrige su establecimiento de origen.
                  </p>
                </div>
              ) : null}
              <MatriculaFormBody
                values={values}
                datosProtegidos={Boolean(restricciones?.sinAutorizacion || restricciones?.origenAdscripcion)}
                onChange={setValues}
                catalogs={catalogs}
                departments={departments}
                invalidFields={missingFields}
                fieldSettings={fieldSettings}
                academicDisabled={
                  data.matricula.status !== "Cursando" ||
                  Boolean(restricciones?.retiroSolicitadoPor) ||
                  Boolean(restricciones?.anulacionPendiente)
                }
                tipoMatricula={restricciones?.tipo === "COMPLEMENTARIA" ? "Complementaria" : "Principal"}
                especialidadBloqueo={
                  // La de una complementaria se cambia con su acción, con grupo y cupo (Sección 2.16).
                  restricciones?.tipo === "COMPLEMENTARIA"
                    ? "Cambie la especialidad con Cambiar de especialidad, en la lista de Matrícula."
                    : restricciones?.tieneComplementaria
                    ? "Cambie la especialidad desde su matrícula complementaria."
                    : restricciones?.postulacionRegistrada
                      ? "Cambie la especialidad con Cambiar cupo."
                      : undefined
                }
                guardianIdentityDisabled={guardianSinCambio}
                studentIdentityDisabled
              />
              <MatriculaSoportesSection
                matriculaId={data.matricula.id}
                editable={puedeEditar}
                porAdscripcion={restricciones?.tipo === "COMPLEMENTARIA" && Boolean(restricciones?.origenAdscripcion)}
              />
              <MatriculaAsignaturasSection
                asignaturas={asignaturasData?.asignaturas ?? []}
                cambios={values.asignaturas ?? {}}
                onChange={(asignaturas) => setValues((prev) => (prev ? { ...prev, asignaturas } : prev))}
                mediaTecnicaExterna={Boolean(values.academic.mediaTecnicaExterna)}
                institucionExterna={values.academic.institucionExterna ?? ""}
                isLoading={asignaturasQuery.isPending}
                estudiante={`${values.student.firstName} ${values.student.lastName}`}
                disabled={data.matricula.status !== "Cursando"}
                onGuardarFila={async (asignatura, matriculada) => {
                  // Solo esa fila, con la media técnica guardada (no la que se esté editando).
                  const academic = inicial?.academic ?? values.academic
                  await saveAsignaturas.mutateAsync({
                    matriculaId,
                    academic,
                    cambios: { [asignatura.id]: { matriculada, externa: matriculada && asignatura.externa } },
                  })
                }}
              />
              {corrigiendo ? (
                <DialogCorregirIdentidadEstudiante
                  open
                  onOpenChange={cambiarCorrigiendo}
                  matriculaId={data.matricula.id}
                  student={values.student}
                  departments={departments}
                  onCorrected={(student) => {
                    setValues((prev) => (prev ? { ...prev, student } : prev))
                    // Ya quedó guardado: no cuenta como cambio pendiente.
                    setInicial((prev) => (prev ? { ...prev, student } : prev))
                    cambiarCorrigiendo(false)
                    notify("Datos de identidad corregidos.")
                  }}
                />
              ) : null}
              </DetalleConBusqueda>
            </div>
          </TableScreenBody>

        </>
      )}

      {data?.status === "error" && (
        <div className="p-10 text-center text-sm text-destructive">{data.message}</div>
      )}

      {gradeChange && (
        <CambioGradoMatriculaDialog
          modo="individual"
          open
          fromGrade={gradeChange.from}
          toGrade={gradeChange.to}
          onConfirm={handleGradeChangeConfirm}
          onClose={handleGradeChangeCancel}
        />
      )}

      <CambioMatriculaSummaryDialog
        modo="individual"
        open={gradeChangeSummary != null}
        summary={gradeChangeSummary}
        onClose={handleGradeChangeSummaryClose}
      />

      {sedeChange && (
        <CambioSedeMatriculaDialog
          open
          fromSede={sedeChange.fromSede}
          toSede={sedeChange.toSede}
          fromGrade={sedeChange.fromGrade}
          toGrade={sedeChange.toGrade}
          fromGroup={sedeChange.fromGroup}
          toGroup={toGroupCodigo ?? sedeChange.toGroup}
          gradeWillChange={sedeChange.fromGrade !== sedeChange.toGrade}
          sameOrigin
          onConfirm={handleSedeChangeConfirm}
          onClose={handleSedeChangeCancel}
        />
      )}

      {groupChange && (
        <CambioGrupoMatriculaDialog
          modo="individual"
          open
          fromGroup={data?.matricula?.group ?? groupChange.from}
          toGroup={toGroupCodigo ?? groupChange.to}
          hasGrades={data?.matricula?.hasGrades ?? false}
          onConfirm={handleGroupChangeConfirm}
          onClose={handleGroupChangeCancel}
        />
      )}

      <ConfirmDiscardDialog open={confirmarSalida} onOpenChange={setConfirmarSalida} onConfirm={irALista} />
    </TableScreen>
  )
}
