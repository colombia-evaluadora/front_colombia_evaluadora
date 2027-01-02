import { useNavigate, useSearch } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { DataTableColumnHeader } from "@/components/data-table"
import { ArrowsDownUpIcon, ArrowsLeftRightIcon, EyeIcon, IdentificationCardIcon, PencilIcon, UserSwitchIcon, EnvelopeIcon, ProhibitIcon, ArrowCounterClockwiseIcon, CloudSyncIcon, ShieldCheckIcon, StackIcon, FilePdfIcon, ClipboardCheckIcon } from "@/components/ui/icons"
import { downloadReport } from "@/lib/report-client"
import { useEffect, useState } from "react"
import { useNotify } from "@/components/notice/notice-context"
import { ESTADOS_REACTIVABLES } from "@/features/coverage/matricula/api/reactivar"
import { useSnapshotPendienteQuery } from "@/features/coverage/matricula/api/query/use-snapshot-pendiente"

import { paths } from "@/config/paths"
import { OnlineOnlyAction } from "@/components/offline/online-only-action"
import { AGE_SITUATION_LABELS, EDUCATION_LEVEL_LABELS } from "@/features/coverage/shared/api/ui-mappings"
import { useMatriculaGradeLabel } from "@/features/coverage/matricula/hooks/use-matricula-grade-label"
import type { Matricula } from "@/features/coverage/matricula/api/types/matricula"
import { AccionesDocumentos } from "@/features/coverage/matricula/components/dialogs/acciones/documentos"
import { AccionesDocumentosCreados } from "@/features/coverage/matricula/components/dialogs/acciones/documentos-creados"
import { AccionesFila, BotonAccion } from "@/features/coverage/matricula/components/dialogs/acciones/boton-accion"
import { MarcaComplementaria, MatriculaStatusBadge } from "@/features/coverage/matricula/components/insignias-matricula"
import { useMatriculaCapacidades } from "@/features/coverage/matricula/api/query/use-matricula-capacidades"
import { RetirarMatriculaDialog } from "@/features/coverage/matricula/components/dialogs/dialog-retirar-matricula"
import { ReingresarMatriculaDialog } from "@/features/coverage/matricula/components/dialogs/dialog-reingresar-matricula"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { dialogoDiferido } from "@/features/coverage/shared/components/dialogo-diferido"

// Se abren con un clic: no deben pesar en la carga de la lista.
const DialogMarcarSimpade = dialogoDiferido(() => import("@/features/coverage/matricula/components/dialogs/dialog-marcar-simpade"), "DialogMarcarSimpade")
const DialogUnificarEstudiantes = dialogoDiferido(() => import("@/features/coverage/matricula/components/dialogs/dialog-unificar-estudiantes"), "DialogUnificarEstudiantes")
const DialogAccionBloqueada = dialogoDiferido(() => import("@/features/coverage/matricula/components/dialogs/dialog-solicitud-retiro"), "DialogAccionBloqueada")
const DialogAnularMatricula = dialogoDiferido(() => import("@/features/coverage/matricula/components/dialogs/dialog-solicitud-retiro"), "DialogAnularMatricula")
const DialogResponderSolicitudRetiro = dialogoDiferido(() => import("@/features/coverage/matricula/components/dialogs/dialog-solicitud-retiro"), "DialogResponderSolicitudRetiro")
const DialogReactivarMatricula = dialogoDiferido(() => import("@/features/coverage/matricula/components/dialogs/dialog-reactivar-matricula"), "DialogReactivarMatricula")
const DialogHomologarSnapshot = dialogoDiferido(() => import("@/features/coverage/matricula/components/notas-homologadas/dialog-homologar-snapshot"), "DialogHomologarSnapshot")
const DialogRegistrarAutorizacion = dialogoDiferido(() => import("@/features/coverage/matricula/components/dialogs/dialog-registrar-autorizacion"), "DialogRegistrarAutorizacion")
const DialogAgregarComplementaria = dialogoDiferido(() => import("@/features/coverage/matricula/components/dialogs/dialog-agregar-complementaria"), "DialogAgregarComplementaria")
const DialogCambiarEspecialidad = dialogoDiferido(() => import("@/features/coverage/matricula-complementaria/components/dialogs-postulacion"), "DialogCambiarEspecialidad")
const DialogCambiarGrupo = dialogoDiferido(() => import("@/features/coverage/matricula/components/dialogs/acciones/dialog-cambiar-grupo"), "DialogCambiarGrupo")
const DialogCambiarGrado = dialogoDiferido(() => import("@/features/coverage/matricula/components/dialogs/acciones/dialog-cambiar-grado"), "DialogCambiarGrado")

// El back manda medianoche UTC («2026-09-16T00:00:00.000Z»): con `new Date` en hora de Bogotá salía el día anterior.
function formatFecha(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 10).split("-").reverse().join("/") : ""
}

function MatriculaGradeCell({ grade }: { grade: number }) {
  const gradeLabel = useMatriculaGradeLabel()
  return <span className="tabular-nums">{gradeLabel(grade)}</span>
}

// Editar solo con la matrícula Cursando (tabla de acciones de la lista).

/** Columnas que el prototipo deja fuera de la vista inicial; siguen en el menú de columnas. */
export const MATRICULA_INITIAL_VISIBILITY = {
  institution: false,
  campus: false,
  shift: false,
  educationLevel: false,
  grade: false,
  enrollmentDate: false,
  guardian: false,
  metodologiaGrupo: false,
  nuevo: false,
  tipoMatricula: false,
  birthDate: false,
  address: false,
  phone: false,
  guardianDetail: false,
  guardianEmail: false,
  asignaturas: false,
  soportes: false,
}

export const MATRICULA_EXPORT_COLUMN_KEYS: Partial<Record<string, string | string[]>> = {
  documentNumber: "document_number",
  student: ["first_name", "last_name"],
  metodologiaGrupo: "metodologia_grupo",
  nuevo: "nuevo",
  firstName: "first_name",
  lastName: "last_name",
  institution: "institution",
  campus: "campus",
  shift: "shift",
  educationLevel: "education_level",
  grade: "grade",
  group: "grupo",
  enrollmentDate: "enrollment_date",
  guardian: "guardian",
  status: "status",
  ageSituation: "age_situation",
}

export const columnsMatricula: ColumnDef<Matricula>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        aria-label="Seleccionar página"
        className="translate-y-0.5"
        checked={table.getIsAllPageRowsSelected()}
        indeterminate={!table.getIsAllPageRowsSelected() && table.getIsSomePageRowsSelected()}
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label={`Seleccionar ${row.original.firstName} ${row.original.lastName}`}
        className="translate-y-0.5"
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
      />
    ),
    enableSorting: false,
    enableHiding: false,
    size: 32,
  },
  {
    id: "documentNumber",
    accessorKey: "documentNumber",
    meta: { label: "Documento" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Documento" />,
    cell: ({ row }) => <span className="tabular-nums">{row.original.documentNumber}</span>,
  },
  {
    id: "student",
    // Ordena por nombres: el backend no tiene un orden por nombre completo.
    accessorKey: "firstName",
    meta: { label: "Estudiante", tarjeta: "titulo" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Estudiante" />,
    cell: ({ row }) => (
      <div className="grid justify-items-start gap-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium">{`${row.original.firstName} ${row.original.lastName}`}</span>
          <MarcaComplementaria matricula={row.original} />
        </div>
        {/* Regla 81: sin la autorización de datos del acudiente, la marca va debajo del nombre. */}
        {row.original.sinAutorizacion ? (
          <Badge variant="soft" color="warning" className="rounded-full text-xs font-medium tracking-normal">
            Sin autorización
          </Badge>
        ) : null}
      </div>
    ),
    enableHiding: false,
  },
  {
    id: "institution",
    accessorKey: "institution",
    meta: { label: "Institución" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Institución" />,
    cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.institution}</span>,
  },
  {
    id: "campus",
    accessorKey: "campus",
    meta: { label: "Sede" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Sede" />,
    cell: ({ row }) => <span>{row.original.campus}</span>,
  },
  {
    id: "shift",
    accessorKey: "shift",
    meta: { label: "Jornada" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Jornada" />,
    // Ya viene como nombre legible del catálogo de `TLISTA_VALOR` — no es el
    // `Shift` fijo de reservas, no necesita mapeo de labels.
    cell: ({ row }) => <span>{row.original.shift}</span>,
  },
  {
    id: "educationLevel",
    accessorKey: "educationLevel",
    meta: { label: "Nivel educativo" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Nivel educativo" />,
    cell: ({ row }) => <span>{EDUCATION_LEVEL_LABELS[row.original.educationLevel]}</span>,
  },
  {
    id: "grade",
    accessorKey: "grade",
    meta: { label: "Grado" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Grado" />,
    cell: ({ row }) => <MatriculaGradeCell grade={row.original.grade} />,
  },
  {
    id: "group",
    accessorKey: "group",
    meta: { label: "Grupo" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Grupo" />,
    cell: ({ row }) => <span>{row.original.group}</span>,
  },
  {
    id: "enrollmentDate",
    accessorKey: "enrollmentDate",
    meta: { label: "Fecha de matrícula" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha de matrícula" />,
    cell: ({ row }) => (
      <span className="tabular-nums">{formatFecha(row.original.enrollmentDate)}</span>
    ),
  },
  {
    id: "guardian",
    accessorKey: "guardian",
    meta: { label: "Acudiente" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Acudiente" />,
    cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.guardian}</span>,
  },
  {
    id: "tipoMatricula",
    accessorFn: (m) => (m.tipo === "COMPLEMENTARIA" ? "Complementaria" : "Principal"),
    meta: { label: "Tipo de matrícula" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo de matrícula" />,
  },
  {
    id: "birthDate",
    accessorKey: "birthDate",
    meta: { label: "Fecha de nacimiento" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha de nacimiento" />,
    cell: ({ row }) => <span className="tabular-nums">{formatFecha(row.original.birthDate)}</span>,
  },
  {
    id: "address",
    accessorKey: "address",
    meta: { label: "Dirección" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Dirección" />,
  },
  {
    id: "phone",
    accessorKey: "phone",
    meta: { label: "Teléfono" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Teléfono" />,
  },
  {
    id: "guardianDetail",
    accessorFn: (m) => [m.guardianRelationship, m.guardian].filter(Boolean).join(" · "),
    meta: { label: "Acudiente (parentesco y nombre)" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Acudiente (parentesco y nombre)" />,
  },
  {
    id: "guardianEmail",
    accessorKey: "guardianEmail",
    meta: { label: "Email acudiente" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Email acudiente" />,
  },
  {
    id: "asignaturas",
    accessorKey: "asignaturas",
    meta: { label: "Asignaturas matriculadas" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Asignaturas matriculadas" />,
  },
  {
    id: "soportes",
    accessorKey: "soportes",
    meta: { label: "Soportes cargados" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Soportes cargados" />,
  },
  {
    id: "status",
    accessorKey: "status",
    meta: { label: "Estado" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
    cell: ({ row }) => (
      <span className="inline-flex flex-wrap items-center gap-1">
        <MatriculaStatusBadge status={row.original.status} />
        {row.original.retiroSolicitado ? (
          <Badge variant="soft" color="warning" className="rounded-full text-xs font-medium tracking-normal">
            Retiro solicitado
          </Badge>
        ) : row.original.anulacionPendiente ? (
          <Badge variant="soft" color="destructive" className="rounded-full text-xs font-medium tracking-normal">
            Anulación pendiente
          </Badge>
        ) : null}
      </span>
    ),
  },
  {
    id: "ageSituation",
    accessorKey: "ageSituation",
    meta: { label: "Edad" },
    // Orden por SORTBY=ageSituation: pendiente en el back (docs/matricula/pendientes-back.md).
    header: ({ column }) => <DataTableColumnHeader column={column} title="Edad" />,
    cell: ({ row }) => (
      <Badge
        variant="soft"
        color={row.original.ageSituation === "EXTRAEDAD" ? "orange" : "muted"}
        className="rounded-full text-xs font-medium tracking-normal"
      >
        {AGE_SITUATION_LABELS[row.original.ageSituation ?? "SIN_CALCULAR"]}
      </Badge>
    ),
  },
  {
    id: "metodologiaGrupo",
    accessorKey: "metodologiaGrupo",
    meta: { label: "Metodología del grupo" },
    header: () => <span>Metodología del grupo</span>,
    cell: ({ row }) => row.original.metodologiaGrupo || "—",
    enableSorting: false,
  },
  {
    id: "nuevo",
    accessorKey: "nuevo",
    // Sin matrícula el año anterior en la entidad territorial.
    meta: { label: "Nuevo" },
    header: () => <span>Nuevo</span>,
    cell: ({ row }) => (row.original.nuevo ? "Sí" : "No"),
    enableSorting: false,
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Acciones</span>,
    cell: ({ row }) => <ActionsCell matricula={row.original} />,
    enableSorting: false,
    enableHiding: false,
    // Hasta 6 íconos (32px + 4px de separación) y el ⁞ de «Más acciones», más el relleno del bloque.
    size: 7 * 36 + 16,
  },
]

/** Acciones de la fila que el menú ⁞ del prototipo no ofrece (siguen en el detalle). */
const FUERA_DEL_MENU = ["Generar paquete de soporte"]

/** Acciones de fila: hasta 6 como íconos y el resto en «Más acciones» (⁞), CLAUDE.md §13. */
const ICONOS_FILA = 6

const SOLO_CURSANDO = "Solo con la matrícula Cursando."
const CON_ANULACION = "Tiene una anulación pendiente."

/**
 * Acciones de la fila (C.1.LIS.3/3a-3d, SOL.4a/8a): las 6 primeras como íconos y el resto en el
 * menú ⁞, en el orden del prototipo. Sin conexión (P6) «Ver detalle» queda activo
 * y las demás salen inactivas con el aviso estándar.
 */
function ActionsCell({ matricula }: { matricula: Matricula }) {
  const { puedeEditar } = useMenuPermission("MATRICULA")
  // Retirar y reingresar: Administrador, Gestor o Supervisor de sede (Sección 4.1).
  // Editar: Administrador o Gestor (V177, mismo gate que reactivar).
  const { operar, reactivar } = useMatriculaCapacidades()
  const navigate = useNavigate()
  const nombre = `${matricula.firstName} ${matricula.lastName}`
  const retiroTraslado = matricula.status === "Retirado" && Boolean(matricula.retiroTraslado)
  const verDetalle = (
    <BotonAccion
      modo="icon"
      label="Ver detalle"
      ariaLabel={`Ver detalle de ${nombre}`}
      Icon={EyeIcon}
      onClick={() =>
        void navigate({ to: paths.app.coberturaMatriculaDetalle.getHref(matricula.id), search: (prev) => ({ ...prev, accion: undefined }) })
      }
    />
  )

  // Retirada por traslado (C.1.LIS.3b): solo Ver detalle, Reingresar, Generar acta y Marcar SIMPADE.
  if (retiroTraslado)
    return (
      <AccionesFila limite={ICONOS_FILA}>
        {verDetalle}
        {puedeEditar && operar ? (
          <OnlineOnlyAction>
            <ReingresarMatriculaDialog matricula={matricula} />
          </OnlineOnlyAction>
        ) : null}
        <RetiroTrasladoAcciones matricula={matricula} />
        <AccionesDocumentosCreados matricula={matricula} />
      </AccionesFila>
    )

  return (
    <AccionesFila limite={ICONOS_FILA} ocultar={FUERA_DEL_MENU} inactivasAlMenu>
      {/* «Ver detalle» siempre es el primer ícono de la fila (CLAUDE.md §13); con solicitud pendiente, Responder
          o Anular va justo después (el prototipo SOL.4a/8a lo dejaba al final y el orden cambiaba entre filas). */}
      {verDetalle}
      <SolicitudRetiroAccion matricula={matricula} />
      {puedeEditar && reactivar && (
        <OnlineOnlyAction>
          <BotonAccion
            modo="icon"
            label="Editar"
            ariaLabel={`Editar ${nombre}`}
            Icon={PencilIcon}
            disabled={matricula.status !== "Cursando"}
            motivoInactiva={SOLO_CURSANDO}
            onClick={() =>
              void navigate({ to: paths.app.coberturaMatriculaEditar.getHref(matricula.id), search: (prev) => ({ ...prev, accion: undefined }) })
            }
          />
        </OnlineOnlyAction>
      )}
      <RegistrarAutorizacionAccion matricula={matricula} />
      {puedeEditar && operar ? (
        <OnlineOnlyAction>
          <RetirarMatriculaDialog
            matricula={matricula}
            motivoInactiva={
              matricula.status !== "Cursando"
                ? SOLO_CURSANDO
                : matricula.retiroSolicitado
                  ? "Tiene una solicitud de retiro por responder."
                  : matricula.anulacionPendiente
                    ? CON_ANULACION
                    : null
            }
          />
        </OnlineOnlyAction>
      ) : null}
      {puedeEditar && operar ? (
        <OnlineOnlyAction>
          <ReingresarMatriculaDialog
            matricula={matricula}
            motivoInactiva={matricula.status !== "Retirado" ? "Solo con la matrícula Retirado." : null}
          />
        </OnlineOnlyAction>
      ) : null}
      <ReactivarAccion matricula={matricula} />
      <AccionesEditar matricula={matricula} parte="cambios" />
      <AgregarComplementariaAccion matricula={matricula} />
      <AccionesEditar matricula={matricula} parte="identidad" />
      <UnificarAccion matricula={matricula} />
      <HomologarSnapshotAccion matricula={matricula} />
      <AccionesDocumentos matricula={matricula} motivoInactiva={matricula.status !== "Cursando" ? SOLO_CURSANDO : null} />
      <CambiarEspecialidadAccion matricula={matricula} />
      <AccionesDocumentosCreados matricula={matricula} />
    </AccionesFila>
  )
}

/**
 * Retirado por traslado (C.1.LIS.3b / RET.5): generar el acta de retiro (PDF) y
 * marcarla como ingresada al SIMPADE; ya marcada, la misma acción la corrige (RET.5).
 */
function RetiroTrasladoAcciones({ matricula }: { matricula: Matricula }) {
  const { puedeEditar } = useMenuPermission("MATRICULA")
  // SIMPADE y acta: Administrador o Gestor con la sede y jornada (V178, V281).
  const { reactivar } = useMatriculaCapacidades()
  const { notify } = useNotify()
  const [abierto, setAbierto] = useState(false)
  const [generando, setGenerando] = useState(false)
  // El acta es opcional y solo para el Administrador o el Gestor administrativo (Sección 4.1).
  if (!puedeEditar || !reactivar || matricula.status !== "Retirado" || !matricula.retiroTraslado) return null
  const nombre = `${matricula.firstName} ${matricula.lastName}`

  async function generarActa() {
    setGenerando(true)
    const r = await downloadReport("matricula-acta-retiro", { format: "pdf", filters: { IDS: [Number(matricula.id)] } })
    setGenerando(false)
    if (r.status !== "ok") notify(r.message, { variant: "error" })
  }

  return (
    <>
      <OnlineOnlyAction>
        <BotonAccion
          modo="icon"
          label="Generar acta de retiro"
          ariaLabel={`Generar acta de retiro de ${nombre}`}
          Icon={FilePdfIcon}
          disabled={generando}
          onClick={() => void generarActa()}
        />
      </OnlineOnlyAction>
      <OnlineOnlyAction>
          <BotonAccion
            modo="icon"
            label="Marcar como ingresado al SIMPADE"
            ariaLabel={`Marcar como ingresado al SIMPADE: ${nombre}`}
            Icon={ClipboardCheckIcon}
            onClick={() => setAbierto(true)}
          />
          {abierto ? <DialogMarcarSimpade matricula={matricula} onClose={() => setAbierto(false)} /> : null}
      </OnlineOnlyAction>
    </>
  )
}

/**
 * Registrar autorización de datos (Sección 2.1, Regla 81): Cursando y sin la
 * autorización del acudiente. El rol (Administrador o Gestor administrativo
 * del establecimiento) lo valida el back.
 */
function RegistrarAutorizacionAccion({ matricula }: { matricula: Matricula }) {
  const { puedeEditar } = useMenuPermission("MATRICULA")
  const [abierto, setAbierto] = useState(false)
  if (!puedeEditar) return null
  const motivo =
    matricula.status !== "Cursando" ? SOLO_CURSANDO : !matricula.sinAutorizacion ? "Ya tiene la autorización de datos." : null
  return (
    <OnlineOnlyAction>
      <BotonAccion
        modo="icon"
        disabled={motivo != null}
        motivoInactiva={motivo ?? undefined}
        label="Registrar autorización de datos"
        ariaLabel={`Registrar autorización de datos de ${matricula.firstName} ${matricula.lastName}`}
        Icon={ShieldCheckIcon}
        onClick={() => setAbierto(true)}
      />
      {abierto ? <DialogRegistrarAutorizacion matricula={matricula} onOpenChange={setAbierto} /> : null}
    </OnlineOnlyAction>
  )
}

/**
 * Cambiar de especialidad (Sección 2.16, Regla 80): solo desde la complementaria
 * Cursando, nunca desde la principal; la principal toma la nueva sola.
 */
function CambiarEspecialidadAccion({ matricula }: { matricula: Matricula }) {
  const { puedeEditar } = useMenuPermission("MATRICULA")
  const [abierto, setAbierto] = useState(false)
  if (!puedeEditar) return null
  const motivo =
    matricula.tipo !== "COMPLEMENTARIA" ? "Solo desde la matrícula complementaria." : matricula.status !== "Cursando" ? SOLO_CURSANDO : null
  const nombre = `${matricula.firstName} ${matricula.lastName}`
  return (
    <OnlineOnlyAction>
      <BotonAccion
        modo="icon"
        disabled={motivo != null}
        motivoInactiva={motivo ?? undefined}
        label="Cambiar de especialidad"
        ariaLabel={`Cambiar de especialidad a ${nombre}`}
        Icon={StackIcon}
        onClick={() => setAbierto(true)}
      />
      {abierto ? (
        <DialogCambiarEspecialidad matriculaId={Number(matricula.id)} estudiante={nombre} onOpenChange={setAbierto} />
      ) : null}
    </OnlineOnlyAction>
  )
}

/**
 * Agregar matrícula complementaria (C.1.COM.1): principal Cursando, sin
 * complementaria, sin retiro solicitado (Regla 71) y con alguna sede que ofrezca
 * su grado y especialidad en otra jornada. El rol (Administrador, Gestor o
 * Supervisor con Guardar en la sede y jornada destino) lo valida el back.
 */
function motivoAgregarComplementaria(m: Matricula): string | null {
  if (m.status !== "Cursando") return SOLO_CURSANDO
  if (m.tipo === "COMPLEMENTARIA") return "Ya es una matrícula complementaria."
  if (m.tieneComplementaria) return "Ya tiene matrícula complementaria."
  if (m.anulacionPendiente) return CON_ANULACION
  if (!m.puedeAgregarComplementaria) return "Ninguna sede ofrece su grado y especialidad en otra jornada."
  return null
}

function AgregarComplementariaAccion({ matricula }: { matricula: Matricula }) {
  const { puedeEditar } = useMenuPermission("MATRICULA")
  const [abierto, setAbierto] = useState(false)
  if (!puedeEditar) return null
  const motivo = motivoAgregarComplementaria(matricula)
  return (
    <OnlineOnlyAction>
      <BotonAccion
        modo="icon"
        disabled={motivo != null}
        motivoInactiva={motivo ?? undefined}
        label="Agregar matrícula complementaria"
        ariaLabel={`Agregar matrícula complementaria a ${matricula.firstName} ${matricula.lastName}`}
        Icon={StackIcon}
        onClick={() => setAbierto(true)}
      />
      {/* Con retiro solicitado (Regla 71) abre el aviso de acción bloqueada (SOL.4b). */}
      {abierto && matricula.retiroSolicitado ? (
        <DialogAccionBloqueada
          matricula={matricula}
          accion="Agregar matrícula complementaria"
          onClose={() => setAbierto(false)}
        />
      ) : abierto ? (
        <DialogAgregarComplementaria matricula={matricula} onOpenChange={setAbierto} />
      ) : null}
    </OnlineOnlyAction>
  )
}

/**
 * Cambiar de grupo y de grado abren su modal (el mismo de la barra de lote);
 * corregir identidad se resuelve en Editar con `accion`.
 */
function AccionesEditar({ matricula, parte }: { matricula: Matricula; parte: "cambios" | "identidad" }) {
  const { puedeEditar } = useMenuPermission("MATRICULA")
  const navigate = useNavigate()
  const [abierto, setAbierto] = useState<"grupo" | "grado" | null>(null)
  const [bloqueada, setBloqueada] = useState<string | null>(null)
  const capacidades = useMatriculaCapacidades()
  if (!puedeEditar) return null
  // Con retiro solicitado (Regla 71) los cambios abren el aviso de acción bloqueada (SOL.4b);
  // con anulación pendiente quedan inactivos. Corregir identidad sí.
  const cursando = matricula.status === "Cursando"
  const motivoCambios = !cursando ? SOLO_CURSANDO : matricula.anulacionPendiente ? CON_ANULACION : null
  // Regla 43: solo desde la matrícula principal; por adscripción, la tiene el establecimiento de origen.
  const motivoIdentidad = !cursando
    ? SOLO_CURSANDO
    : matricula.tipo === "COMPLEMENTARIA"
      ? matricula.origenAdscripcion
        ? `Los corrige ${matricula.origenAdscripcion}, donde tiene la matrícula principal.`
        : "Se corrigen desde su matrícula principal."
      : null
  const nombre = `${matricula.firstName} ${matricula.lastName}`
  const cerrar = (open: boolean) => !open && setAbierto(null)
  const abrir = (accion: "grupo" | "grado", label: string) =>
    matricula.retiroSolicitado ? setBloqueada(label) : setAbierto(accion)
  // Partido en dos: Agregar complementaria va entre los cambios y Corregir identidad (C.1.LIS.3).
  // Corregir identidad es del Administrador o el Gestor del establecimiento (Regla 43).
  if (parte === "identidad")
    return !capacidades.reactivar ? null : (
      <OnlineOnlyAction>
        <BotonAccion
          modo="icon"
          label="Corregir datos de identidad"
          ariaLabel={`Corregir datos de identidad de ${nombre}`}
          Icon={IdentificationCardIcon}
          disabled={motivoIdentidad != null}
          motivoInactiva={motivoIdentidad ?? undefined}
          onClick={() =>
            void navigate({ to: paths.app.coberturaMatriculaEditar.getHref(matricula.id), search: (prev) => ({ ...prev, accion: "corregir-identidad" }) })
          }
        />
      </OnlineOnlyAction>
    )
  return (
    <>
      {capacidades.operar ? (
        <OnlineOnlyAction>
          <BotonAccion modo="icon" label="Cambiar de grupo" ariaLabel={`Cambiar de grupo a ${nombre}`} Icon={ArrowsLeftRightIcon} disabled={motivoCambios != null} motivoInactiva={motivoCambios ?? undefined} onClick={() => abrir("grupo", "Cambiar de grupo")} />
        </OnlineOnlyAction>
      ) : null}
      {capacidades.cambiarGrado ? (
        <OnlineOnlyAction>
          <BotonAccion modo="icon" label="Cambiar de grado" ariaLabel={`Cambiar de grado a ${nombre}`} Icon={ArrowsDownUpIcon} disabled={motivoCambios != null} motivoInactiva={motivoCambios ?? undefined} onClick={() => abrir("grado", "Cambiar de grado")} />
        </OnlineOnlyAction>
      ) : null}
      {bloqueada ? <DialogAccionBloqueada matricula={matricula} accion={bloqueada} onClose={() => setBloqueada(null)} /> : null}
      {abierto === "grupo" ? <DialogCambiarGrupo matriculas={[matricula]} onOpenChange={cerrar} /> : null}
      {abierto === "grado" ? <DialogCambiarGrado matriculas={[matricula]} onOpenChange={cerrar} /> : null}
    </>
  )
}

/**
 * Unificar estudiantes (Regla 72): en un estudiante con matrícula principal
 * vigente. Lo hacen el Administrador y el Gestor administrativo; el back
 * restringe el rol y pide el Administrador territorial entre establecimientos.
 */
function UnificarAccion({ matricula }: { matricula: Matricula }) {
  const { puedeEditar } = useMenuPermission("MATRICULA")
  const { notify } = useNotify()
  const [abierto, setAbierto] = useState(false)
  // Principal Cursando (C.1.LIS.3a); con duplicado del informe de calidad se activa. El alcance (Regla 72) lo valida el back.
  if (!puedeEditar) return null
  const motivo =
    matricula.status !== "Cursando"
      ? SOLO_CURSANDO
      : matricula.tipo === "COMPLEMENTARIA"
        ? "Solo en la matrícula principal."
        : !matricula.posibleDuplicado
          ? "No hay un registro duplicado de este estudiante"
          : null
  const nombre = `${matricula.firstName} ${matricula.lastName}`
  return (
    <OnlineOnlyAction>
      <BotonAccion
        modo="icon"
        label={"Unificar estudiantes"}
        ariaLabel={`Unificar estudiantes: ${nombre}`}
        Icon={UserSwitchIcon}
        onClick={() => setAbierto(true)}
        disabled={motivo != null}
        motivoInactiva={motivo ?? undefined}
      />
      {abierto ? (
        <DialogUnificarEstudiantes
          open
          onOpenChange={setAbierto}
          documentoInicial={matricula.documentNumber}
          onUnified={(mensaje) => {
            setAbierto(false)
            notify(mensaje, { variant: "success" })
          }}
        />
      ) : null}
    </OnlineOnlyAction>
  )
}

/**
 * Solicitud de retiro (Sección 2.2, Regla 71): en el origen, Responder solicitud
 * de retiro; en el destino tras «Cerrar sin retiro», Anular matrícula. Las dos
 * reemplazan a Retirar en la fila.
 */
function SolicitudRetiroAccion({ matricula }: { matricula: Matricula }) {
  const { puedeEditar } = useMenuPermission("MATRICULA")
  // Responder y anular: Administrador o Gestor con la sede y jornada (V439).
  const { reactivar } = useMatriculaCapacidades()
  const { notify } = useNotify()
  const navigate = useNavigate()
  // El enlace del aviso trae la matrícula: abre su solicitud al entrar (C.1.SOL.2 y SOL.7).
  const { responder } = useSearch({ strict: false })
  const pendiente = matricula.status === "Cursando" && (matricula.retiroSolicitado || matricula.anulacionPendiente)
  const desdeAviso = pendiente && responder != null && String(responder) === String(matricula.id)
  const [pulsado, setPulsado] = useState(false)
  const abierto = pulsado || desdeAviso
  const setAbierto = (abrir: boolean) => {
    setPulsado(abrir)
    if (!abrir && desdeAviso) navigate({ to: ".", search: (prev) => ({ ...prev, responder: undefined }), replace: true })
  }
  if (!puedeEditar || !reactivar) return null
  // Sin solicitud ni anulación pendiente, la acción queda inactiva con su motivo (no se oculta).
  const origen = !pendiente || Boolean(matricula.retiroSolicitado)
  const label = origen ? "Responder solicitud de retiro" : "Anular matrícula"
  const Dialogo = origen ? DialogResponderSolicitudRetiro : DialogAnularMatricula
  return (
    <OnlineOnlyAction>
      <BotonAccion modo="icon" label={label} ariaLabel={`${label}: ${matricula.firstName} ${matricula.lastName}`} Icon={origen ? EnvelopeIcon : ProhibitIcon} onClick={() => setAbierto(true)} destructivo={!origen} disabled={!pendiente} motivoInactiva={matricula.status !== "Cursando" ? SOLO_CURSANDO : "No hay una solicitud de retiro por responder."} />
      {abierto ? (
        <Dialogo
          matricula={matricula}
          onOpenChange={setAbierto}
          onDone={(mensaje) => {
            setAbierto(false)
            notify(mensaje, { variant: "success" })
          }}
        />
      ) : null}
    </OnlineOnlyAction>
  )
}

/**
 * Reactivar (Sección 4.4, Regla 15): solo en Promovido, Reubicado, Aprobado o
 * Reprobado. El período abierto y los demás bloqueos los dice el modal.
 */
function ReactivarAccion({ matricula }: { matricula: Matricula }) {
  const { puedeEditar } = useMenuPermission("MATRICULA")
  const { notify } = useNotify()
  const { reactivar } = useMatriculaCapacidades()
  const [abierto, setAbierto] = useState(false)
  if (!puedeEditar || !reactivar) return null
  return (
    <OnlineOnlyAction>
      <BotonAccion modo="icon" disabled={!ESTADOS_REACTIVABLES.includes(matricula.status)} motivoInactiva="Solo con la matrícula Promovido, Reubicado, Aprobado o Reprobado." label={"Reactivar"} ariaLabel={`Reactivar la matrícula de ${matricula.firstName} ${matricula.lastName}`} Icon={ArrowCounterClockwiseIcon} onClick={() => setAbierto(true)} />
      {abierto ? (
        <DialogReactivarMatricula
          matricula={matricula}
          onOpenChange={setAbierto}
          onDone={(mensaje) => {
            setAbierto(false)
            notify(mensaje, { variant: "success" })
          }}
        />
      ) : null}
    </OnlineOnlyAction>
  )
}

/**
 * Homologar desde snapshot (Sección 4.5): traslado guardado con «No homologar
 * por ahora». Lo hacen Administrador, Gestor administrativo y Supervisor de sede.
 */
function HomologarSnapshotAccion({ matricula }: { matricula: Matricula }) {
  const { puedeEditar } = useMenuPermission("MATRICULA")
  const [abierto, setAbierto] = useState(false)
  // Solo la principal llega por traslado con snapshot (C.1.LIS.3c); el rol lo valida el back (Regla 45).
  if (!puedeEditar) return null
  const motivo =
    matricula.status !== "Cursando"
      ? SOLO_CURSANDO
      : matricula.tipo === "COMPLEMENTARIA"
        ? "Solo en la matrícula principal."
        : !matricula.snapshotPendiente
          ? "No hay un traslado por homologar."
          : null
  return (
    <OnlineOnlyAction>
      <BotonAccion modo="icon" disabled={motivo != null} motivoInactiva={motivo ?? undefined} label={"Homologar desde snapshot"} ariaLabel={`Homologar desde snapshot: ${matricula.firstName} ${matricula.lastName}`} Icon={CloudSyncIcon} onClick={() => setAbierto(true)} />
      {abierto ? <HomologarSnapshotDialogo matricula={matricula} onClose={() => setAbierto(false)} /> : null}
    </OnlineOnlyAction>
  )
}

function HomologarSnapshotDialogo({ matricula, onClose }: { matricula: Matricula; onClose: () => void }) {
  const { notify } = useNotify()
  const gradeLabel = useMatriculaGradeLabel()
  const { data: snapshot, isError } = useSnapshotPendienteQuery(matricula.id)
  useEffect(() => {
    if (!isError) return
    notify("No se pudo cargar el snapshot del traslado.", { variant: "error" })
    onClose()
  }, [isError, notify, onClose])
  if (!snapshot) return null
  const estudiante = `${matricula.firstName} ${matricula.lastName} (${[
    gradeLabel(matricula.grade),
    matricula.group,
    matricula.institution,
    matricula.shift,
  ]
    .filter(Boolean)
    .join(" · ")})`
  return (
    <DialogHomologarSnapshot
      matriculaId={matricula.id}
      snapshot={snapshot}
      estudiante={estudiante}
      onOpenChange={(open) => !open && onClose()}
      onHomologated={({ notasHomologadas, pendientes }) => {
        onClose()
        notify(
          (notasHomologadas === 1 ? "Se homologó 1 nota del traslado" : `Se homologaron ${notasHomologadas} notas del traslado`) +
            (pendientes > 0 ? `; ${pendientes} quedan pendientes por nivelación.` : "."),
          { variant: "success" },
        )
      }}
    />
  )
}

