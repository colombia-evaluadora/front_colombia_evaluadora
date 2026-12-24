import { useState } from "react"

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
import {
  CheckIcon,
  EyeIcon,
  PauseCircleIcon,
  PencilIcon,
  PlayCircleIcon,
  ProhibitIcon,
  SpinnerIcon,
  TrashIcon,
  XIcon,
} from "@/components/ui/icons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { actionsOverlayClass } from "@/components/table-row-actions"
import { TarjetaFila } from "@/components/tarjeta-fila"
import { useNotify } from "@/components/notice/notice-context"
import { useIsMobile } from "@/hooks/use-mobile"
import { getErrorMessage, isConflictError } from "@/lib/api-client"
import { SUCCESS_MESSAGES } from "@/lib/success-messages"

import { useCampusSpecialtiesQuery } from "@/features/establishment/campuses/api/query/use-campus-specialties"
import {
  toCampusSpecialtyValues,
  useDeleteCampusSpecialty,
  useSaveCampusSpecialty,
} from "@/features/establishment/campuses/api/mutations/specialties"
import type { CampusSpecialty } from "@/features/establishment/campuses/api/types/campus"
import { CampusStatusBadge } from "@/features/establishment/campuses/components/campus-badges"
import { SpecialtyDialog } from "@/features/establishment/campuses/components/specialties/specialty-dialog"
import { SpecialtyDetailDialog } from "@/features/establishment/campuses/components/specialties/specialty-detail-dialog"
import { AccionesFila } from "@/components/acciones-fila"
import { parseSpecialtyBlock } from "@/features/establishment/campuses/lib/blocks"

interface CampusSpecialtiesSectionProps {
  campusId: number
  /** En Ver detalle se lista sin acciones. */
  readOnly: boolean
  /** «Agregar especialidad» va en la cabecera del acordeón: abre el diálogo desde afuera. */
  adding: boolean
  onAddingChange: (adding: boolean) => void
}

/** Fila inactiva: texto gris, como `isRowMuted` de DataTable (sin opacidad, por contraste). */
const MUTED_CELL = "text-muted-foreground [&_*]:text-muted-foreground!"

function DeleteSpecialtyDialog({
  campusId,
  item,
  onClose,
}: {
  campusId: number
  item: CampusSpecialty | null
  onClose: () => void
}) {
  const { notify } = useNotify()
  const [blockedMessage, setBlockedMessage] = useState<string | null>(null)
  const label = item ? (item.ownName ?? item.specialtyName) : ""
  const block = blockedMessage ? parseSpecialtyBlock(blockedMessage) : null
  const mutation = useDeleteCampusSpecialty({
    mutationConfig: {
      onSuccess: () => {
        notify(SUCCESS_MESSAGES.campusSpecialty.deleted)
        onClose()
      },
      onError: (error) => {
        // Con asignaturas o matrículas que la usan, el backend responde 409 con la lista (Regla 86).
        if (isConflictError(error)) {
          setBlockedMessage(getErrorMessage(error))
          return
        }
        onClose()
        notify(getErrorMessage(error), { variant: "error" })
      },
    },
  })

  return (
    <AlertDialog
      open={item != null}
      onOpenChange={(open) => {
        if (open || mutation.isPending) return
        setBlockedMessage(null)
        onClose()
      }}
    >
      <AlertDialogContent>
        {blockedMessage ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-start gap-2">
                <ProhibitIcon className="mt-0.5 size-6 shrink-0 text-red" aria-hidden />
                No se puede eliminar la especialidad {label}
              </AlertDialogTitle>
              {block ? (
                <AlertDialogDescription render={<div />} className="flex flex-col gap-2">
                  <p>
                    No se puede eliminar la especialidad{" "}
                    <strong className="font-semibold text-foreground">{block.specialty}</strong> porque la usan:
                  </p>
                  <ul className="list-disc space-y-1 pl-5">
                    {block.items.map((dependency) => (
                      <li key={dependency}>{dependency}</li>
                    ))}
                  </ul>
                  <p className="text-muted-foreground">{block.closing}</p>
                </AlertDialogDescription>
              ) : (
                <AlertDialogDescription>{blockedMessage}</AlertDialogDescription>
              )}
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="fill" color="primary">
                <CheckIcon data-icon="inline-start" />
                Entendido
              </AlertDialogCancel>
            </AlertDialogFooter>
          </>
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Eliminar la especialidad {label}</AlertDialogTitle>
              <AlertDialogDescription>
                Se eliminará la especialidad {label} del catálogo de la sede. Esta acción no se puede deshacer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="outline" color="neutral" disabled={mutation.isPending}>
                <XIcon data-icon="inline-start" />
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                color="destructive"
                disabled={mutation.isPending}
                aria-busy={mutation.isPending}
                onClick={() => item && mutation.mutate({ campusId, specialtyItemId: item.id })}
              >
                {mutation.isPending ? (
                  <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                ) : (
                  <TrashIcon data-icon="inline-start" />
                )}
                Eliminar
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}

/**
 * Inactivar / Activar (3.2): reenvía el ítem con el otro estado. Inactiva, deja de ofrecerse
 * en los selectores de asignaturas y matrícula; lo que ya la tiene la conserva.
 */
function ChangeSpecialtyStatusDialog({
  campusId,
  item,
  onClose,
}: {
  campusId: number
  item: CampusSpecialty | null
  onClose: () => void
}) {
  const { notify } = useNotify()
  const inactivar = item?.status === "A"
  const label = inactivar ? "Inactivar" : "Activar"
  const name = item ? (item.ownName ?? item.specialtyName) : ""
  const mutation = useSaveCampusSpecialty({
    mutationConfig: {
      onSuccess: () => {
        notify(inactivar ? SUCCESS_MESSAGES.campusSpecialty.deactivated! : SUCCESS_MESSAGES.campusSpecialty.activated!)
        onClose()
      },
      onError: (error) => {
        onClose()
        notify(getErrorMessage(error), { variant: "error" })
      },
    },
  })

  return (
    <AlertDialog open={item != null} onOpenChange={(open) => !open && !mutation.isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {label} la especialidad {name}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {inactivar
              ? "La especialidad dejará de aparecer en los selectores de asignaturas y matrícula. Las asignaturas y matrículas que ya la tienen la conservan."
              : "La especialidad volverá a aparecer en los selectores de asignaturas y matrícula."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={mutation.isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            color="primary"
            disabled={mutation.isPending}
            aria-busy={mutation.isPending}
            onClick={(event) => {
              // Se cierra al terminar, no al hacer clic.
              event.preventDefault()
              if (!item) return
              mutation.mutate({
                campusId,
                specialtyItemId: item.id,
                values: { ...toCampusSpecialtyValues(item), status: inactivar ? "I" : "A" },
                isOther: item.isOther,
              })
            }}
          >
            {mutation.isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : inactivar ? (
              <PauseCircleIcon data-icon="inline-start" />
            ) : (
              <PlayCircleIcon data-icon="inline-start" />
            )}
            {label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/**
 * Catálogo de especialidades de la sede (sección 3.2, Regla 86). Las especialidades por convenio (E.2.ESP.4, Regla
 * 115) muestran el establecimiento que recibe en la columna Convenio y solo se consultan.
 */
export function CampusSpecialtiesSection({ campusId, readOnly, adding, onAddingChange }: CampusSpecialtiesSectionProps) {
  const { data: items = [], isPending, isError, error } = useCampusSpecialtiesQuery(campusId)
  const [editing, setEditing] = useState<CampusSpecialty | null>(null)
  const [deleting, setDeleting] = useState<CampusSpecialty | null>(null)
  const [changingStatus, setChangingStatus] = useState<CampusSpecialty | null>(null)
  const [viewing, setViewing] = useState<CampusSpecialty | null>(null)
  const movil = useIsMobile()

  function accionesDe(item: CampusSpecialty) {
    // Las especialidades por convenio (Regla 115) solo se consultan: lo demás va deshabilitado.
    const porConvenio = item.agreement != null
    return (
      <AccionesFila
        etiqueta={`Acciones de la especialidad ${item.ownName ?? item.specialtyName}`}
        acciones={[
          { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => setViewing(item) },
          ...(readOnly
            ? []
            : [
                {
                  id: "modificar",
                  label: "Modificar",
                  icon: <PencilIcon />,
                  onSelect: () => setEditing(item),
                  disabled: porConvenio,
                },
                {
                  id: "estado",
                  label: item.status === "A" ? "Inactivar" : "Activar",
                  icon: item.status === "A" ? <PauseCircleIcon /> : <PlayCircleIcon />,
                  onSelect: () => setChangingStatus(item),
                  disabled: porConvenio,
                },
                {
                  id: "eliminar",
                  label: "Eliminar",
                  icon: <TrashIcon />,
                  onSelect: () => setDeleting(item),
                  disabled: porConvenio,
                  destructiva: true,
                },
              ]),
        ]}
      />
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Celular: una tarjeta por especialidad con las acciones al pie, como `DataTable`. */}
      {movil && !isPending && !isError && items.length > 0 ? (
        <div className="flex flex-col gap-3">
          {items.map((item) => (
            <TarjetaFila
              key={item.id}
              inactiva={item.status === "I"}
              titulo={item.ownName ?? item.specialtyName}
              pares={[
                { id: "caracter", etiqueta: "Carácter", valor: item.characterName },
                { id: "especialidad", etiqueta: "Especialidad", valor: item.specialtyName },
                { id: "convenio", etiqueta: "Convenio", valor: item.agreement ?? "—" },
                { id: "estado", etiqueta: "Estado", valor: <CampusStatusBadge status={item.status} /> },
              ]}
              acciones={accionesDe(item)}
            />
          ))}
        </div>
      ) : (
      <div className="rounded-lg bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Carácter</TableHead>
              <TableHead>Especialidad</TableHead>
              <TableHead>Nombre propio</TableHead>
              <TableHead>Convenio</TableHead>
              <TableHead>Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              <TableRow>
                <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                  Cargando especialidades…
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={5} className="py-6 text-center text-red">
                  {getErrorMessage(error)}
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                  La sede aún no tiene especialidades. Use Agregar especialidad para elegirlas de la lista.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => {
                const muted = item.status === "I" ? MUTED_CELL : undefined
                return (
                  <TableRow key={item.id} className="group/row">
                    <TableCell className={muted}>{item.characterName}</TableCell>
                    <TableCell className={muted}>{item.specialtyName}</TableCell>
                    <TableCell className={muted}>{item.ownName ?? "—"}</TableCell>
                    <TableCell className={muted}>{item.agreement ?? "—"}</TableCell>
                    <TableCell className="relative">
                      <span className={muted}>
                        <CampusStatusBadge status={item.status} />
                      </span>
                      <div className={actionsOverlayClass(false, "background")}>{accionesDe(item)}</div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
      )}

      <SpecialtyDetailDialog item={viewing} onClose={() => setViewing(null)} />
      {readOnly ? null : (
        <>
          <SpecialtyDialog
            campusId={campusId}
            item={editing}
            open={editing != null || adding}
            onOpenChange={(open) => {
              if (open) return
              setEditing(null)
              onAddingChange(false)
            }}
          />
          <DeleteSpecialtyDialog campusId={campusId} item={deleting} onClose={() => setDeleting(null)} />
          <ChangeSpecialtyStatusDialog campusId={campusId} item={changingStatus} onClose={() => setChangingStatus(null)} />
        </>
      )}
    </div>
  )
}
