import { useState } from "react"

import { Button } from "@/components/ui/button"
import { BookOpenIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useNotify } from "@/components/notice/notice-context"

import { useSubjectDetailsQuery } from "@/features/establishment/academic-period/api/query/use-subject-details-query"
import { QuickCreateSubjectDialog } from "@/features/establishment/academic-period/components/dialogs/dialog-quick-create-subject"

interface EditCatalogSubjectButtonProps {
  academicPeriodId?: number
  subjectId: number
  subjectName: string
  isPreescolar?: boolean
  subjectLabel?: string
}

// "Modificar del catálogo" (Sección 5.3): el modal de Crear asignatura ya lleno.
// El cambio aplica a todos los planes del período que la usan.
export function EditCatalogSubjectButton({
  academicPeriodId,
  subjectId,
  subjectName,
  isPreescolar,
  subjectLabel = "Asignatura",
}: EditCatalogSubjectButtonProps) {
  const [open, setOpen] = useState(false)
  const { notify } = useNotify()
  const { data: subjectDetails = [] } = useSubjectDetailsQuery(academicPeriodId)
  const subject = subjectDetails.find((s) => s.id === subjectId)

  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              color="neutral"
              size="icon-sm"
              disabled={!subject}
              onClick={() => setOpen(true)}
            />
          }
        >
          <span className="sr-only">Modificar {subjectName} del catálogo</span>
          <BookOpenIcon />
        </TooltipTrigger>
        <TooltipContent>Modificar del catálogo</TooltipContent>
      </Tooltip>
      {subject && (
        <QuickCreateSubjectDialog
          academicPeriodId={academicPeriodId}
          open={open}
          onOpenChange={setOpen}
          onSaved={({ nombreInterno }) => notify(`${nombreInterno} se actualizó en el catálogo del período.`)}
          isPreescolar={isPreescolar}
          subjectLabel={subjectLabel}
          subject={subject}
        />
      )}
    </>
  )
}
