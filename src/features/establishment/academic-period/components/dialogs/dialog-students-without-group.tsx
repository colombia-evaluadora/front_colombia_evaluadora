import { ArrowLeftIcon, CheckIcon, WarningIcon } from "@/components/ui/icons"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

import type { StudentsWithoutGroup } from "@/features/establishment/academic-period/api/query/use-period-context-query"

interface DialogStudentsWithoutGroupProps {
  rows: StudentsWithoutGroup[] | null
  onBack: () => void
  onConfirm: () => void
}

// Regla 114: advertencia con decisión antes de guardar. Con "Guardar de todos modos",
// al llegar el Inicio esos estudiantes quedan en Pendiente de grupo (lo hace la
// continuidad de Cobertura, que también avisa al establecimiento).
export function DialogStudentsWithoutGroup({ rows, onBack, onConfirm }: DialogStudentsWithoutGroupProps) {
  return (
    <AlertDialog open={rows != null && rows.length > 0} onOpenChange={(open) => !open && onBack()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <WarningIcon className="size-5 text-yellow" />
            Hay estudiantes que continúan sin grupo
          </AlertDialogTitle>
          <AlertDialogDescription render={<div />} className="flex flex-col gap-2">
            {rows?.map((r) => (
              <p key={`${r.especialidad}-${r.grado}`}>
                {`${r.cantidad} ${r.cantidad === 1 ? "estudiante continúa" : "estudiantes continúan"} en ${r.especialidad} y no hay un grupo con cupo en ${r.grado}.`}
              </p>
            ))}
            <p>
              Si guarda de todos modos, quedarán Pendiente de grupo hasta que haya un grupo que dicte la
              especialidad.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" color="neutral" onClick={onBack}>
            <ArrowLeftIcon data-icon="inline-start" />
            Volver
          </Button>
          <Button onClick={onConfirm}>
            <CheckIcon data-icon="inline-start" />
            Guardar de todos modos
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
