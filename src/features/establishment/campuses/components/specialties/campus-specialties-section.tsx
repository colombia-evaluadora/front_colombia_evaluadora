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
import { Button } from "@/components/ui/button"
import { CheckIcon,
  EyeIcon,
  PauseCircleIcon,
  PencilIcon,
  PlayCircleIcon,
  ProhibitIcon,
  SpinnerIcon,
  TrashIcon,
  XIcon, ControlPointIcon } from "@/components/ui/icons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { actionsOverlayClass } from "@/components/table-row-actions"
import { useNotify } from "@/components/notice/notice-context"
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
import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"

interface CampusSpecialtiesSectionProps {
  campusId: number
  /** En Ver detalle se lista sin acciones. */
  readOnly: boolean
}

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
              <AlertDialogDescription>{blockedMessage}</AlertDialogDescription>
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
              <AlertDialogTitle>Eliminar</AlertDialogTitle>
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
            color={inactivar ? "destructive" : "primary"}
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
export function CampusSpecialtiesSection({ campusId, readOnly }: CampusSpecialtiesSectionProps) {
  const { data: items = [], isPending, isError, error } = useCampusSpecialtiesQuery(campusId)
  const [editing, setEditing] = useState<CampusSpecialty | "new" | null>(null)
  const [deleting, setDeleting] = useState<CampusSpecialty | null>(null)
  const [changingStatus, setChangingStatus] = useState<CampusSpecialty | null>(null)
  const [viewing, setViewing] = useState<CampusSpecialty | null>(null)

  return (
    <div className="flex flex-col gap-3">
      {readOnly ? null : (
        <div className="flex justify-end">
          <Button type="button" variant="fill" color="primary" size="sm" onClick={() => setEditing("new")}>
            <ControlPointIcon data-icon="inline-start" />
            Agregar especialidad
          </Button>
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-border bg-card">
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
                // Las especialidades por convenio (Regla 115) solo se consultan: lo demás va deshabilitado.
                const porConvenio = item.agreement != null
                const nombre = item.ownName ?? item.specialtyName
                return (
                  <TableRow key={item.id} className="group/row">
                    <TableCell>{item.characterName}</TableCell>
                    <TableCell>{item.specialtyName}</TableCell>
                    <TableCell>{item.ownName ?? "—"}</TableCell>
                    <TableCell>{item.agreement ?? "—"}</TableCell>
                    <TableCell className="relative">
                      <CampusStatusBadge status={item.status} />
                      <div className={actionsOverlayClass(false, "background")}>
                        <AccionesFila
                          etiqueta={`Acciones de la especialidad ${nombre}`}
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
                                    destructiva: item.status === "A",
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
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      <SpecialtyDetailDialog item={viewing} onClose={() => setViewing(null)} />
      {readOnly ? null : (
        <>
          <SpecialtyDialog
            campusId={campusId}
            item={editing === "new" ? null : editing}
            open={editing != null}
            onOpenChange={(open) => !open && setEditing(null)}
          />
          <DeleteSpecialtyDialog campusId={campusId} item={deleting} onClose={() => setDeleting(null)} />
          <ChangeSpecialtyStatusDialog campusId={campusId} item={changingStatus} onClose={() => setChangingStatus(null)} />
        </>
      )}
    </div>
  )
}
