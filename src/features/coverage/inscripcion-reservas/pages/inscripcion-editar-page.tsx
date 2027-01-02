import { useState } from "react"
import { avisar } from "@/lib/avisar"
import { MarcaPendientes } from "@/components/marca-pendientes"
import { NotaObligatorios } from "@/components/nota-obligatorios"

import { conSocioeconomico } from "@/features/coverage/inscripcion-reservas/api/types/socioeconomico"
import {
  conAcudienteRegistrado,
  conAspiranteRegistrado,
  idPorNombre as idDe,
  seccionesCargadas,
  sinAcudienteRegistrado,
  sinAspiranteRegistrado,
} from "@/features/coverage/shared/lib/persona-registrada"
import { VerificacionAspirante } from "@/features/coverage/inscripcion-reservas/components/verificacion-aspirante"
import { useCargaRegistrada } from "@/features/coverage/shared/hooks/use-carga-registrada"
import { Badge } from "@/components/ui/badge"
import { useNavigate } from "@tanstack/react-router"

import { ImageUploadField } from "@/components/image-upload-field"
import { MarcoOpciones } from "@/components/marco-opciones"
import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CaretRightIcon,
  CheckCircleIcon,
  CheckIcon,
  ControlPointIcon,
  FloppyDiskIcon,
  XIcon,
} from "@/components/ui/icons"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AvisoAutorizacionPendiente,
  AvisoSinAutorizacion,
} from "@/features/autorizacion-datos/components/aviso-autorizacion-pendiente"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { coberturaInscripcionEditarRoute } from "@/router"

import { useMunicipalitiesQuery } from "@/features/establishment/institution/api/query/use-municipalities"
import {
  MatriculaBenefitsSection,
  MatriculaComplementarySection,
  MatriculaConflictVictimSection,
  MatriculaContactSection,
  MatriculaGuardianEmploymentSection,
  MatriculaGuardianSection,
  MatriculaOriginSectorSection,
  MatriculaPreviousYearSection,
  MatriculaResidenceSection,
  MatriculaSelectField,
  MatriculaStudentSection,
  MatriculaTextField,
  type DepartmentOption,
} from "@/features/coverage/matricula/components/forms/form-create-matricula"
import { useMatriculaCatalogQuery } from "@/features/coverage/matricula/api/query/use-matricula-catalog-select"
import type { MatriculaUsuarioAutocompletado } from "@/features/coverage/matricula/api/query/use-matricula-usuario-por-documento"
import { usePersonaRegistrada } from "@/features/coverage/inscripcion-reservas/hooks/use-persona-registrada"
import { createInitialMatriculaValues } from "@/features/coverage/matricula/utils/matricula-form-defaults"

import {
  useCrearInscripcion,
  useEditarInscripcion,
} from "@/features/coverage/inscripcion-reservas/api/mutations/editar-inscripcion"
import {
  conValor,
  useCascadaOpciones,
} from "@/features/coverage/inscripcion-reservas/hooks/use-cascada-opciones"
import {
  useGrupoAdmisionQuery,
  useInscripcionDetalleQuery,
  useInscripcionesVigentesQuery,
  usePersonaRegistradaDatosQuery,
  type InscripcionVigente,
} from "@/features/coverage/inscripcion-reservas/api/query/use-inscripciones-query"
import { AmpliarInscripcionDialog } from "@/features/coverage/inscripcion-reservas/components/dialogs/dialog-ampliar-elegir"
import type {
  InscripcionDetalle,
  OpcionCupoInput,
} from "@/features/coverage/inscripcion-reservas/api/types/inscripcion"
import {
  Rejilla,
  Seccion,
  SeccionMatricula,
  Secciones,
} from "@/features/coverage/inscripcion-reservas/components/reserva-ui"

const FORM_ID = "editar-inscripcion-form"

const MAX_OPCIONES = 3
// Documento del hermano (Regla 27): dígitos o alfanumérico extranjero, sin puntos ni espacios.
const DOCUMENTO_HERMANO = /^[A-Za-z0-9]{5,20}$/

/** Editar inscripción (Cobertura, Sección 3.3): los datos de la persona y sus opciones. */
export function InscripcionEditarPage() {
  const { inscripcionId } = coberturaInscripcionEditarRoute.useParams()
  const navigate = useNavigate()
  const { data, isPending, isError, error } = useInscripcionDetalleQuery(inscripcionId)

  if (isPending) {
    return (
      <TableScreen>
        <TableScreenBody>
          <Skeleton className="h-96 w-full" />
        </TableScreenBody>
      </TableScreen>
    )
  }
  if (isError) {
    return (
      <TableScreen>
        <TableScreenBody>
          <p className="p-10 text-center text-sm text-red">{getErrorMessage(error)}</p>
        </TableScreenBody>
      </TableScreen>
    )
  }
  // Sin autorización de datos (Regla 81) el back no devuelve a las personas: no hay qué editar.
  if (data.datosRestringidos) {
    return (
      <TableScreen>
        <TableScreenHeader>
          <TableScreenTitle
            action={
              <Button
                variant="outline"
                color="neutral"
                onClick={() => navigate({ to: `${paths.app.coberturaInscritos.getHref()}?tab=inscripciones` })}
              >
                <XIcon data-icon="inline-start" />
                Cerrar
              </Button>
            }
          >
            Editar inscripción {data.numeroInscripcion}
          </TableScreenTitle>
        </TableScreenHeader>
        <TableScreenBody>
          <AvisoAutorizacionPendiente>
            El acudiente no ha autorizado el tratamiento de datos a este establecimiento: solo se ven
            número, grado y opciones, y la inscripción no se puede editar hasta que lo autorice.
          </AvisoAutorizacionPendiente>
        </TableScreenBody>
      </TableScreen>
    )
  }
  return <InscripcionForm key={data.id} inscripcion={data} />
}

/** Nueva inscripción (Cobertura, Sección 3.3): el mismo formulario, vacío. */
export function NuevaInscripcionPage() {
  return <InscripcionForm inscripcion={null} />
}

function valoresIniciales(d: InscripcionDetalle | null) {
  const base = createInitialMatriculaValues()
  if (!d) return base
  const e = d.estudiante
  const a = d.acudiente
  const guardado = conSocioeconomico(base, d.socioeconomico)
  const municipio = (municipality: string) => ({ department: "", municipality })
  return {
    ...guardado,
    studentAddress: { ...municipio(e.municipioResidenciaId), address: e.direccion, neighborhood: e.barrio, location: e.ubicacion },
    studentContact: { phone: e.telefono, email: e.email },
    complementary: {
      ...guardado.complementary,
      socioeconomicStratum: e.estratoId,
      sisben: e.sisbenId,
      tipoSangre: e.tipoSangreId,
    },
    guardianAddress: { ...municipio(a.municipioResidenciaId), address: a.direccion },
    guardianEmployment: {
      profession: a.profesion,
      entityName: a.entidad,
      entityAddress: a.direccionEntidad,
      entityPhone: a.telefonoEntidad,
      entityPosition: a.cargoEntidad,
    },
    student: {
      ...base.student,
      documentType: e.tipoDocumento,
      documentNumber: e.documento,
      firstName: e.primerNombre,
      secondName: e.segundoNombre ?? "",
      lastName: e.primerApellido,
      secondLastName: e.segundoApellido ?? "",
      birthDate: e.fechaNacimiento,
      gender: e.genero,
      ethnicity: e.etniaId,
      documentExpedition: municipio(e.municipioDocumentoId),
      birthPlace: municipio(e.municipioNacimientoId),
    },
    guardian: {
      ...base.guardian,
      relationship: a.parentesco,
      documentType: a.tipoDocumento,
      documentNumber: a.documento,
      firstName: a.nombre,
      documentExpedition: municipio(a.municipioDocumentoId),
      lastName: a.primerApellido,
      secondLastName: a.segundoApellido ?? "",
    },
    guardianContact: { phone: a.telefono, email: a.email },
  }
}

const SIN_IDENTIDAD = { firstName: "", secondName: "", lastName: "", secondLastName: "", gender: "" }
const identidad = (p: MatriculaUsuarioAutocompletado) => ({
  ...(p.documentType ? { documentType: p.documentType } : {}),
  firstName: p.firstName,
  secondName: p.secondName,
  lastName: p.lastName,
  secondLastName: p.secondLastName,
  gender: p.gender,
})

const vacia = (): OpcionCupoInput => ({ establecimiento: "", sede: "", jornada: "" })
const PAIS_POR_DEFECTO = "Colombia"
type Catalogo = { id: number; nombre: string }[] | undefined
// La inscripción guarda país, lengua y condición migratoria por nombre; el formulario los usa por id.
const nombreDe = (c: Catalogo, id: string | undefined) => c?.find((x) => String(x.id) === id)?.nombre ?? ""
// Al editar, tipo de documento, género y parentesco también llegan por nombre.
const comoId = (c: Catalogo, valor: string) => (valor && Number.isNaN(Number(valor)) ? idDe(c, valor) : valor)
const cuenta = (...valores: unknown[]) => valores.filter((v) => !v).length

function InscripcionForm({ inscripcion }: { inscripcion: InscripcionDetalle | null }) {
  const navigate = useNavigate()
  const volver = () =>
    navigate({
      to: inscripcion
        ? paths.app.coberturaInscripcionDetalle.getHref(inscripcion.id)
        : `${paths.app.coberturaInscritos.getHref()}?tab=inscripciones${registrada ? `&inscGrado=${encodeURIComponent(grado)}` : ""}`,
    })

  const { data: grupo } = useGrupoAdmisionQuery()
  const { data: municipalities = [] } = useMunicipalitiesQuery()
  const editarMut = useEditarInscripcion()
  const crearMut = useCrearInscripcion()
  const editar = inscripcion ? editarMut : crearMut
  // Editar solo quita y reordena opciones (3.3): agregar es Ampliar, y el grado no cambia.
  const edicion = Boolean(inscripcion)
  // Al editar se abre la primera; al crear todas cerradas, guiadas por los pendientes.
  const [abiertas, setAbiertas] = useState<string[]>(inscripcion ? ["estudiante"] : [])

  const [datos, setDatos] = useState(() => valoresIniciales(inscripcion))
  const [foto, setFoto] = useState<File | null>(null)
  const { data: paises } = useMatriculaCatalogQuery("pais")
  const { data: lenguas } = useMatriculaCatalogQuery("lenguaMaterna")
  const { data: condiciones } = useMatriculaCatalogQuery("condicionMigratoria")
  const { data: tiposDocumento } = useMatriculaCatalogQuery("tipoDocumento")
  const { data: generos } = useMatriculaCatalogQuery("genero")
  const { data: parentescos } = useMatriculaCatalogQuery("parentesco")
  const datosAcudiente = {
    ...datos.guardian,
    relationship: comoId(parentescos, datos.guardian.relationship),
    documentType: comoId(tiposDocumento, datos.guardian.documentType),
  }
  const documentoAspirante = datos.student.documentNumber.trim()
  // C.3.INS.4: al escribir el documento se busca a la persona y se cargan sus datos.
  const aspirante = usePersonaRegistrada(datos.student.documentNumber, !edicion)
  const { data: aspiranteRegistrado } = usePersonaRegistradaDatosQuery(
    grupo?.establecimientoId,
    documentoAspirante,
    Boolean(aspirante),
  )
  // Lo guardado llega por nombre: se ve hasta que la persona lo cambie.
  const estudiante = {
    ...datos.student,
    documentType: comoId(tiposDocumento, datos.student.documentType),
    gender: comoId(generos, datos.student.gender),
    paisOrigen: datos.student.paisOrigen ?? idDe(paises, inscripcion?.estudiante.paisOrigen || PAIS_POR_DEFECTO),
    lenguaMaterna: datos.student.lenguaMaterna ?? idDe(lenguas, inscripcion?.estudiante.lenguaMaterna ?? ""),
    condicionMigratoria:
      datos.student.condicionMigratoria ?? idDe(condiciones, inscripcion?.estudiante.condicionMigratoria ?? ""),
  }

  const [aspiranteCargado, setAspiranteCargado] = useState<string | null>(null)
  if (aspirante && aspiranteCargado !== datos.student.documentNumber.trim()) {
    setAspiranteCargado(datos.student.documentNumber.trim())
    setDatos((d) => ({
      ...d,
      student: { ...d.student, ...identidad(aspirante), birthDate: aspirante.birthDate },
      studentContact: { ...d.studentContact, phone: aspirante.phone, email: aspirante.email },
    }))
  } else if (aspiranteCargado !== null && aspiranteCargado !== datos.student.documentNumber.trim()) {
    setAspiranteCargado(null)
    setDatos((d) => ({
      ...d,
      student: { ...d.student, ...SIN_IDENTIDAD, birthDate: "" },
      studentContact: { ...d.studentContact, phone: "", email: "" },
    }))
  }
  useCargaRegistrada({
    documento: documentoAspirante,
    registrada: aspirante ? aspiranteRegistrado : null,
    datos,
    cargar: (p) =>
      setDatos((d) => {
        const { acudiente: a } = p
        const cargado = conAspiranteRegistrado(d, p, {
          paisOrigen: idDe(paises, p.paisOrigen ?? ""),
          lenguaMaterna: idDe(lenguas, p.lenguaMaterna ?? ""),
          condicionMigratoria: idDe(condiciones, p.condicionMigratoria ?? ""),
        })
        // El acudiente escrito a mano manda sobre el de la última matrícula.
        if (!a || d.guardian.documentNumber.trim()) return cargado
        return {
          ...cargado,
          guardian: {
            ...d.guardian,
            documentNumber: a.documento,
            documentType: a.tipoDocumentoId != null ? String(a.tipoDocumentoId) : d.guardian.documentType,
            relationship: a.parentescoId != null ? String(a.parentescoId) : d.guardian.relationship,
          },
        }
      }),
    deshacer: (antes, p) =>
      setDatos((d) => {
        const previo = sinAspiranteRegistrado(d, antes)
        if (d.guardian.documentNumber.trim() !== p.acudiente?.documento) return previo
        const { documentNumber, documentType, relationship } = antes.guardian
        return { ...previo, guardian: { ...d.guardian, documentNumber, documentType, relationship } }
      }),
  })
  // C.3.INS.6: una sola inscripción vigente por Año, Modalidad y Ciclo.
  const { data: vigentes = [] } = useInscripcionesVigentesQuery(
    grupo?.establecimientoId,
    datos.student.documentNumber.trim(),
    Boolean(aspirante),
  )
  const [vigenteVista, setVigenteVista] = useState("")
  const [porAmpliar, setPorAmpliar] = useState<InscripcionVigente | null>(null)
  const nombreAspirante = [datos.student.firstName, datos.student.secondName, datos.student.lastName, datos.student.secondLastName]
    .filter(Boolean)
    .join(" ")
  const documentoAcudiente = datos.guardian.documentNumber.trim()
  const mismoAcudiente = edicion && documentoAcudiente === inscripcion?.acudiente.documento
  const acudiente = usePersonaRegistrada(documentoAcudiente, !mismoAcudiente)
  const [acudienteCargado, setAcudienteCargado] = useState<string | null>(null)
  if (acudiente && acudienteCargado !== documentoAcudiente) {
    setAcudienteCargado(documentoAcudiente)
    setDatos((d) => ({
      ...d,
      guardian: { ...d.guardian, ...identidad(acudiente) },
      guardianContact: { ...d.guardianContact, phone: acudiente.phone, email: acudiente.email },
    }))
  } else if (acudienteCargado !== null && acudienteCargado !== documentoAcudiente) {
    setAcudienteCargado(null)
    setDatos((d) => ({
      ...d,
      guardian: { ...d.guardian, ...SIN_IDENTIDAD },
      guardianContact: { ...d.guardianContact, phone: "", email: "" },
    }))
  }
  const { data: acudienteRegistrado } = usePersonaRegistradaDatosQuery(
    grupo?.establecimientoId,
    documentoAcudiente,
    Boolean(acudiente),
  )
  useCargaRegistrada({
    documento: documentoAcudiente,
    registrada: acudiente ? acudienteRegistrado : null,
    datos,
    // Al editar, lo que hay es del acudiente anterior: no pasa al nuevo.
    cargar: (p) =>
      setDatos((d) => {
        const { guardianAddress, guardianEmployment } = createInitialMatriculaValues()
        return conAcudienteRegistrado(edicion ? { ...d, guardianAddress, guardianEmployment } : d, p)
      }),
    deshacer: (antes) => setDatos((d) => sinAcudienteRegistrado(d, antes)),
  })
  const cargadas = seccionesCargadas(
    createInitialMatriculaValues(),
    (aspirante && aspiranteRegistrado) || null,
    (acudiente && acudienteRegistrado) || null,
  )
  const [grado, setGrado] = useState(inscripcion?.grado ?? "")
  // Cascada de las opciones con los períodos que ofrecen el grado elegido.
  const { grados: ofrecidos, cargado: opcionesCargadas, establecimientos, sedesDe, jornadasDe } = useCascadaOpciones(grado)
  // En el orden del grupo de admisión; al final, los que solo ofrecen otros establecimientos.
  const conOferta = new Set(ofrecidos)
  const grados = [...new Set([...(grupo?.grados ?? []).filter((x) => conOferta.has(x)), ...ofrecidos])]
  const [opciones, setOpciones] = useState<OpcionCupoInput[]>(() =>
    inscripcion
      ? inscripcion.opciones
          // Las descartadas ya salieron de la inscripción: el back solo recibe las vigentes.
          .filter((o) => o.estado !== "DESCARTADA")
          .map((o) => ({
            establecimiento: o.establecimiento,
            sede: o.sede,
            jornada: o.jornada,
            redistribucion: o.redistribucion,
            motivoNoQuitar: o.motivoNoQuitar,
            guardada:
              o.periodoId != null && o.gradoId != null
                ? { periodo: o.periodoId, grado: o.gradoId }
                : undefined,
          }))
      : [vacia()],
  )
  const [hermano, setHermano] = useState({
    tiene: Boolean(inscripcion?.documentoHermano),
    documento: inscripcion?.documentoHermano ?? "",
  })
  // Regla 81: la autorización es opcional y solo se pide al crear; después la da el acudiente
  // (Consultar inscripción o Mi cuenta), por establecimiento.
  const [autoriza, setAutoriza] = useState(false)
  const [registrada, setRegistrada] = useState<{ numeroInscripcion: string; autorizacionPendiente: boolean } | null>(null)
  const [intentado, setIntentado] = useState(false)
  const estadoFormulario = JSON.stringify([datos, grado, opciones, hermano, autoriza])
  const [estadoInicial] = useState(estadoFormulario)
  const hayCambios = foto != null || estadoFormulario !== estadoInicial
  const documentoHermanoValido = !hermano.tiene || DOCUMENTO_HERMANO.test(hermano.documento)

  const departments: DepartmentOption[] = (() => {
    const byName = new Map<string, DepartmentOption["municipalities"]>()
    for (const m of municipalities) {
      const list = byName.get(m.department.name) ?? []
      list.push({ id: m.id, name: m.name })
      byName.set(m.department.name, list)
    }
    return Array.from(byName, ([name, municipalities]) => ({ name, municipalities }))
  })()

  // Obligatorios sin llenar por sección: la marca "N pendientes" o "Completo".
  const s = datos.student
  const g = datosAcudiente
  const acudienteNuevo = !mismoAcudiente && !acudiente
  const pendientes: Record<string, number> = {
    estudiante: cuenta(
      s.documentType,
      s.documentNumber,
      s.gender,
      s.firstName,
      s.lastName,
      s.birthDate,
    ),
    // Un acudiente nuevo necesita género y correo: con ellos se le crea la cuenta.
    acudiente:
      cuenta(g.relationship, g.documentType, g.documentNumber, g.firstName, g.lastName) +
      (acudienteNuevo ? cuenta(g.gender) : 0),
    "contacto-acudiente":
      cuenta(datos.guardianContact.phone) + (acudienteNuevo ? cuenta(datos.guardianContact.email) : 0),
    opciones:
      cuenta(grado, documentoHermanoValido) +
      opciones.reduce((n, o) => n + cuenta(o.establecimiento, o.sede, o.jornada), 0),
  }
  const totalPendientes = Object.values(pendientes).reduce((a, b) => a + b, 0)
  const valido = totalPendientes === 0
  const marca = (seccion: string) => <MarcaPendientes pendientes={pendientes[seccion]} />
  const cargado = (si: unknown, texto = "Cargado · revisar") =>
    si ? (
      <Badge variant="soft" color="info" className="rounded-full text-xs font-medium tracking-normal">
        {texto}
      </Badge>
    ) : null

  // Abre la primera sección con pendientes y la lleva a la vista.
  function verPendientes() {
    const primera = Object.keys(pendientes).find((k) => pendientes[k] > 0)
    if (!primera) return
    if (!abiertas.includes(primera)) setAbiertas([...abiertas, primera])
    requestAnimationFrame(() =>
      document
        .getElementById(`seccion-${primera}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    )
  }

  const obligatoriosAcudiente = Object.fromEntries(
    [
      "guardian-document-number",
      "guardian-first-name",
      "guardian-last-name",
      "guardian-contact-phone",
      ...(acudienteNuevo ? ["guardian-gender", "guardian-contact-email"] : []),
    ].map((id) => [id, { requerido: true, visible: true }]),
  )
  // Tras intentar guardar, cada obligatorio vacío se marca en su campo.
  const invalidos = intentado
    ? [
        !s.documentType && "student-document-type",
        !s.documentNumber && "student-document-number",
        !s.firstName && "student-first-name",
        !s.lastName && "student-last-name",
        !s.birthDate && "student-birth-date",
        !s.gender && "student-gender",
        !g.relationship && "guardian-relationship",
        !g.documentType && "guardian-document-type",
        !g.documentNumber && "guardian-document-number",
        !g.firstName && "guardian-first-name",
        !g.lastName && "guardian-last-name",
        acudienteNuevo && !g.gender && "guardian-gender",
        !datos.guardianContact.phone && "guardian-contact-phone",
        acudienteNuevo && !datos.guardianContact.email && "guardian-contact-email",
      ].filter((id): id is string => Boolean(id))
    : []

  const ordenFijo = Boolean(inscripcion?.ordenFijo)
  // Regla 27: siempre queda al menos una opción elegida por el acudiente.
  const elegidas = opciones.filter((o) => !o.redistribucion).length
  const setOpcion = (i: number, patch: Partial<OpcionCupoInput>) =>
    setOpciones(opciones.map((o, j) => (j === i ? { ...o, ...patch, guardada: undefined } : o)))
  const mover = (i: number, d: -1 | 1) => {
    const otra = [...opciones]
    ;[otra[i], otra[i + d]] = [otra[i + d], otra[i]]
    setOpciones(otra)
  }

  function guardar() {
    setIntentado(true)
    if (!valido) {
      avisar("Complete los campos obligatorios de las secciones con pendientes.", { variant: "error" })
      verPendientes()
      return
    }
    const input = {
      id: inscripcion?.id ?? "",
      datos: { ...datos, student: estudiante, guardian: datosAcudiente },
      paisOrigen: nombreDe(paises, estudiante.paisOrigen),
      lenguaMaterna: nombreDe(lenguas, estudiante.lenguaMaterna),
      condicionMigratoria: nombreDe(condiciones, estudiante.condicionMigratoria),
      grado,
      opciones,
      foto,
      documentoHermano: hermano.tiene ? hermano.documento.trim() : null,
      autorizaDatos: autoriza,
    }
    const onError = (e: unknown) => avisar(getErrorMessage(e), { variant: "error" })
    if (inscripcion) {
      editarMut.mutate(input, {
        onSuccess: () => {
          avisar(`Se guardó la inscripción ${inscripcion.numeroInscripcion}.`)
          volver()
        },
        onError,
      })
      return
    }
    // U.2.CON.1b: confirma el número y avisa si quedó sin autorización de datos.
    crearMut.mutate(input, { onSuccess: setRegistrada, onError })
  }

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          action={
            <div className="flex flex-wrap items-center gap-2 md:justify-end">
              {totalPendientes > 0 && (
                <Button variant="link" size="sm" onClick={verPendientes}>
                  Ver {totalPendientes} pendientes
                  <CaretRightIcon data-icon="inline-end" />
                </Button>
              )}
              <Button
                variant="outline"
                color="neutral"
                disabled={editar.isPending}
                onClick={volver}
              >
                <XIcon data-icon="inline-start" />
                {hayCambios ? "Cancelar" : "Cerrar"}
              </Button>
              <Button type="submit" form={FORM_ID} disabled={editar.isPending || !hayCambios}>
                {editar.isPending ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <FloppyDiskIcon data-icon="inline-start" />
                )}
                Guardar
              </Button>
            </div>
          }
        >
          {inscripcion
            ? `Editar inscripción ${inscripcion.numeroInscripcion}`
            : "Nueva inscripción"}
        </TableScreenTitle>
      </TableScreenHeader>

      <TableScreenBody>
        <form
          id={FORM_ID}
          noValidate
          // El * de obligatorio va en rojo, como en el resto de formularios
          // (regla global de `[data-required-mark]` en index.css).
          onSubmit={(e) => {
            e.preventDefault()
            guardar()
          }}
        >
          <NotaObligatorios className="mb-4" />
          <Secciones abiertas={abiertas} onAbiertasChange={setAbiertas} numeradas>
            <SeccionMatricula
              value="estudiante"
              titulo="Información del estudiante"
              extra={marca("estudiante")}
            >
              <div className="grid gap-5">
                <ImageUploadField
                  value={foto}
                  onValueChange={setFoto}
                  title="Foto del estudiante"
                  description={null}
                  deleteLabel="Quitar foto"
                  className="size-40"
                />
                <MatriculaStudentSection
                  value={estudiante}
                  onChange={(student) => setDatos({ ...datos, student })}
                  departments={departments}
                  invalidFields={invalidos}
                  identityDisabled={edicion}
                  identidadExistente={Boolean(aspirante)}
                  aviso={
                    aspirante ? (
                      <VerificacionAspirante
                        identidad={[
                          `${nombreDe(tiposDocumento, aspirante.documentType)} ${documentoAspirante}`.trim(),
                          [aspirante.firstName, aspirante.secondName, aspirante.lastName, aspirante.secondLastName].filter(Boolean).join(" "),
                          aspirante.birthDate.split("-").reverse().join("/"),
                        ]}
                        registrado={aspiranteRegistrado ?? null}
                      />
                    ) : undefined
                  }
                />
              </div>
            </SeccionMatricula>
            <SeccionMatricula value="domicilio" titulo="Domicilio del estudiante" extra={cargado(cargadas.has("studentAddress"))}>
              <MatriculaResidenceSection
                title="Domicilio del estudiante"
                addressLabel="Dirección del estudiante"
                departmentLabel="Lugar de residencia departamento estudiante"
                municipalityLabel="Lugar de residencia municipio estudiante"
                idPrefix="student-residence"
                value={datos.studentAddress}
                onChange={(studentAddress) => setDatos({ ...datos, studentAddress })}
                departments={departments}
              />
            </SeccionMatricula>
            <SeccionMatricula value="contacto" titulo="Información de contacto del estudiante" extra={cargado(aspirante?.phone || aspirante?.email)}>
              <MatriculaContactSection
                title="Información de contacto del estudiante"
                idPrefix="student-contact"
                phoneLabel="Teléfono de estudiante"
                emailLabel="Email estudiante"
                value={datos.studentContact}
                onChange={(studentContact) => setDatos({ ...datos, studentContact })}
              />
            </SeccionMatricula>
            <SeccionMatricula value="anio-anterior" titulo="Información académica del año anterior" extra={cargado(cargadas.has("previousYear"))}>
              <MatriculaPreviousYearSection
                value={datos.previousYear}
                onChange={(previousYear) => setDatos({ ...datos, previousYear })}
              />
            </SeccionMatricula>
            <SeccionMatricula value="sector" titulo="Sector de origen" extra={cargado(cargadas.has("originSector"))}>
              <MatriculaOriginSectorSection
                value={datos.originSector}
                onChange={(originSector) => setDatos({ ...datos, originSector })}
              />
            </SeccionMatricula>
            <SeccionMatricula value="victima" titulo="Víctima conflicto armado" extra={cargado(cargadas.has("conflictVictim"))}>
              <MatriculaConflictVictimSection
                value={datos.conflictVictim}
                departments={departments}
                onChange={(conflictVictim) => setDatos({ ...datos, conflictVictim })}
              />
            </SeccionMatricula>
            <SeccionMatricula value="complementaria" titulo="Información complementaria" extra={cargado(cargadas.has("complementary"))}>
              <MatriculaComplementarySection
                value={datos.complementary}
                onChange={(complementary) => setDatos({ ...datos, complementary })}
              />
            </SeccionMatricula>
            <SeccionMatricula value="subsidio" titulo="Subsidio o beneficios" extra={cargado(cargadas.has("benefits"))}>
              <MatriculaBenefitsSection
                value={datos.benefits}
                onChange={(benefits) => setDatos({ ...datos, benefits })}
              />
            </SeccionMatricula>
            <SeccionMatricula
              value="acudiente"
              titulo="Información del acudiente"
              extra={pendientes.acudiente ? marca("acudiente") : cargado(acudiente, "Cargado · protegido")}
            >
              <MatriculaGuardianSection
                value={datosAcudiente}
                onChange={(guardian) => setDatos({ ...datos, guardian })}
                departments={departments}
                invalidFields={invalidos}
                fieldSettings={obligatoriosAcudiente}
                protegido={Boolean(acudiente) || mismoAcudiente}
              />
            </SeccionMatricula>
            <SeccionMatricula value="domicilio-acudiente" titulo="Domicilio del acudiente" extra={cargado(cargadas.has("guardianAddress"))}>
              <MatriculaResidenceSection
                title="Domicilio del acudiente"
                addressLabel="Dirección de acudiente"
                departmentLabel="Lugar de residencia departamento acudiente"
                municipalityLabel="Lugar de residencia municipio acudiente"
                idPrefix="guardian-residence"
                value={datos.guardianAddress}
                onChange={(guardianAddress) => setDatos({ ...datos, guardianAddress })}
                departments={departments}
              />
            </SeccionMatricula>
            <SeccionMatricula
              value="contacto-acudiente"
              titulo="Información de contacto del acudiente"
              extra={pendientes["contacto-acudiente"] ? marca("contacto-acudiente") : cargado(acudiente)}
            >
              <MatriculaContactSection
                title="Información de contacto de acudiente"
                idPrefix="guardian-contact"
                phoneLabel="Teléfono de acudiente"
                emailLabel="Email acudiente"
                value={datos.guardianContact}
                invalidFields={invalidos}
                fieldSettings={obligatoriosAcudiente}
                onChange={(guardianContact) => setDatos({ ...datos, guardianContact })}
              />
            </SeccionMatricula>
            <SeccionMatricula value="laboral" titulo="Información laboral del acudiente" extra={cargado(cargadas.has("guardianEmployment"))}>
              <MatriculaGuardianEmploymentSection
                value={datos.guardianEmployment}
                onChange={(guardianEmployment) => setDatos({ ...datos, guardianEmployment })}
              />
            </SeccionMatricula>

            <Seccion value="opciones" titulo="Grado y opciones de cupo" extra={marca("opciones")}>
              <div className="grid gap-5">
                <Rejilla>
                  <MatriculaSelectField
                    id="grado"
                    label="Grado"
                    required
                    value={grado}
                    options={conValor(grados, grado)}
                    onChange={(nuevo) => {
                      setGrado(nuevo)
                      // Las opciones eran de los períodos del grado anterior.
                      setOpciones([vacia()])
                    }}
                    description={
                      opcionesCargadas && !edicion && grados.length === 0
                        ? "No hay períodos en Inscripciones que reciban solicitudes."
                        : undefined
                    }
                    invalid={intentado && !grado}
                    disabled={edicion}
                  />
                </Rejilla>
                {opciones.map((o, i) => (
                  <fieldset key={i} className="grid gap-3">
                    <legend className="mb-3 flex w-full items-center justify-between text-sm font-medium">
                      Opción {i + 1}
                      <span className="flex gap-1">
                        {edicion && i > 0 && (
                          <Button variant="ghost" color="neutral" size="sm" disabled={ordenFijo} onClick={() => mover(i, -1)}>
                            <ArrowUpIcon data-icon="inline-start" />
                            Subir
                          </Button>
                        )}
                        {edicion && i < opciones.length - 1 && (
                          <Button variant="ghost" color="neutral" size="sm" disabled={ordenFijo} onClick={() => mover(i, 1)}>
                            <ArrowDownIcon data-icon="inline-start" />
                            Bajar
                          </Button>
                        )}
                        {opciones.length > 1 && (
                          <Button
                            variant="ghost"
                            color="neutral"
                            size="sm"
                            disabled={Boolean(o.motivoNoQuitar) || (!o.redistribucion && elegidas <= 1)}
                            onClick={() => setOpciones(opciones.filter((_, j) => j !== i))}
                          >
                            <XIcon data-icon="inline-start" />
                            Quitar
                          </Button>
                        )}
                      </span>
                    </legend>
                    {edicion && o.motivoNoQuitar ? (
                      <p className="text-xs text-muted-foreground">No se puede quitar. {o.motivoNoQuitar}</p>
                    ) : null}
                    <Rejilla>
                      <MatriculaSelectField
                        id={`opcion-${i}-establecimiento`}
                        label="Establecimiento"
                        required
                        value={o.establecimiento}
                        options={conValor(establecimientos, o.establecimiento)}
                        onChange={(establecimiento) =>
                          setOpcion(i, { establecimiento, sede: "", jornada: "" })
                        }
                        invalid={intentado && !o.establecimiento}
                        disabled={edicion}
                      />
                      <MatriculaSelectField
                        id={`opcion-${i}-sede`}
                        label="Sede"
                        required
                        value={o.sede}
                        options={conValor(sedesDe(o.establecimiento), o.sede)}
                        onChange={(sede) => setOpcion(i, { sede, jornada: "" })}
                        invalid={intentado && !o.sede}
                        disabled={edicion}
                      />
                      <MatriculaSelectField
                        id={`opcion-${i}-jornada`}
                        label="Jornada"
                        required
                        value={o.jornada}
                        options={conValor(jornadasDe(o), o.jornada)}
                        onChange={(jornada) => setOpcion(i, { jornada })}
                        invalid={intentado && !o.jornada}
                        disabled={edicion}
                      />
                    </Rejilla>
                  </fieldset>
                ))}
                {ordenFijo && opciones.length > 1 && (
                  <p className="text-xs text-muted-foreground">
                    El sorteo ya se ejecutó: el orden de preferencia queda fijo.
                  </p>
                )}
                {!edicion && opciones.length < MAX_OPCIONES && (
                  <Button
                    variant="outline"
                    color="neutral"
                    className="w-fit"
                    onClick={() => setOpciones([...opciones, vacia()])}
                  >
                    <ControlPointIcon data-icon="inline-start" />
                    Agregar otra opción
                  </Button>
                )}

                <div className="grid gap-5 border-t border-border pt-5">
                  <MarcoOpciones
                    id="inscripcion-tiene-hermano"
                    label="¿Tiene hermano en algún establecimiento de las opciones?"
                    required
                    className="md:max-w-xl"
                  >
                    <label className="flex w-fit cursor-pointer items-center gap-2">
                      <Switch
                        round
                        size="sm"
                        checked={hermano.tiene}
                        onCheckedChange={(v) =>
                          setHermano({
                            tiene: v,
                            documento: v ? hermano.documento : "",
                          })
                        }
                        aria-labelledby="inscripcion-tiene-hermano-label"
                      />
                      <span className={hermano.tiene ? undefined : "text-muted-foreground"}>
                        {hermano.tiene ? "Sí" : "No"}
                      </span>
                    </label>
                  </MarcoOpciones>
                  {hermano.tiene && (
                    <Rejilla>
                      <div className="grid gap-1.5">
                        <MatriculaTextField
                          id="documento-hermano"
                          kind="documento-alfanumerico"
                          label="Documento del hermano"
                          required
                          maxLength={20}
                          value={hermano.documento}
                          onChange={(documento) =>
                            setHermano({
                              ...hermano,
                              documento,
                            })
                          }
                          invalid={intentado && !documentoHermanoValido}
                        />
                        <p
                          className={
                            intentado && !documentoHermanoValido
                              ? "text-xs text-red"
                              : "text-xs text-muted-foreground"
                          }
                        >
                          Entre 5 y 20 letras o dígitos, sin puntos ni espacios. Se verifica en los
                          establecimientos de las opciones.
                        </p>
                      </div>
                    </Rejilla>
                  )}
                </div>

                {/* Solo al crear: después la autorización la da el acudiente, por establecimiento. */}
                {!inscripcion && (
                  <div className="grid gap-3 border-t border-border pt-5">
                    <label className="flex w-fit cursor-pointer items-start gap-2 text-sm">
                      <Checkbox checked={autoriza} onCheckedChange={(c) => setAutoriza(Boolean(c))} />
                      <span>Autorizo el tratamiento de datos (Ley 1581 de 2012)</span>
                    </label>
                    {!autoriza && <AvisoSinAutorizacion />}
                  </div>
                )}
              </div>
            </Seccion>
          </Secciones>
        </form>
      </TableScreenBody>

      <Dialog
        // Al guardar se vuelve a consultar y la recién creada también cuenta como vigente.
        open={vigentes.length > 0 && vigenteVista !== datos.student.documentNumber && !crearMut.isPending && !crearMut.isSuccess}
        onOpenChange={(open) => !open && setVigenteVista(datos.student.documentNumber)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva inscripción — {nombreAspirante}</DialogTitle>
          </DialogHeader>
          {vigentes.map((v) => (
            <p key={v.id} className="text-sm">
              El aspirante ya tiene la inscripción <strong>{v.numeroInscripcion}</strong> vigente para {v.grupoAdmision}.
            </p>
          ))}
          <DialogFooter>
            {vigentes.some((v) => v.ampliable) && (
              <Button
                type="button"
                variant="outline"
                color="neutral"
                onClick={() => {
                  setVigenteVista(datos.student.documentNumber)
                  setPorAmpliar(vigentes.find((v) => v.ampliable) ?? null)
                }}
              >
                <ControlPointIcon data-icon="inline-start" />
                Ampliar inscripción
              </Button>
            )}
            <Button type="button" onClick={() => setVigenteVista(datos.student.documentNumber)}>
              <CheckIcon data-icon="inline-start" />
              Entendido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AmpliarInscripcionDialog
        objetivo={
          porAmpliar && { inscripcionId: String(porAmpliar.id), aspirante: nombreAspirante, grado: porAmpliar.grado }
        }
        onOpenChange={(open) => !open && setPorAmpliar(null)}
      />
      <Dialog open={registrada != null} onOpenChange={(open) => !open && volver()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircleIcon className="text-green size-5 shrink-0" aria-hidden />
              Inscripción {registrada?.numeroInscripcion} registrada.
            </DialogTitle>
          </DialogHeader>
          {registrada?.autorizacionPendiente && (
            // El funcionario no autoriza en nombre del acudiente: el back le envía el
            // recordatorio y el acudiente autoriza en Consultar inscripción o Mi cuenta.
            <AvisoAutorizacionPendiente>
              El acudiente puede autorizarla desde Consultar inscripción o Mi cuenta; le enviamos un
              recordatorio. Mientras tanto, los establecimientos solo ven número, grado y opciones.
            </AvisoAutorizacionPendiente>
          )}
          <DialogFooter>
            <Button type="button" onClick={volver}>
              Entendido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TableScreen>
  )
}
