import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { PendientesEstudiantesTable } from "@/features/academic-management/reports/components/table/pendientes-estudiantes-table"
import { PendientesResponsablesTable } from "@/features/academic-management/reports/components/table/pendientes-responsables-table"

export type VistaPendientes = "responsables" | "estudiantes"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  grupos: number[]
  periodoId: number
  periodo: string
  vista: VistaPendientes
  onVistaChange: (vista: VistaPendientes) => void
}

/** A.5.PEN.2/PEN.3: panel lateral con las evaluaciones pendientes de un período, por responsable o por estudiante. */
export function PendientesSheet({ open, onOpenChange, grupos, periodoId, periodo, vista, onVistaChange }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 p-0 data-[side=right]:sm:w-[40vw] data-[side=right]:sm:max-w-none data-[side=right]:sm:min-w-2xl">
        <SheetHeader className="pb-4">
          <SheetTitle>Evaluaciones pendientes · {periodo}</SheetTitle>
        </SheetHeader>
        <Tabs
          value={vista}
          onValueChange={(valor) => onVistaChange(valor as VistaPendientes)}
          className="flex min-h-0 flex-1 flex-col gap-3"
        >
          <TabsList className="mx-8">
            <TabsTrigger value="responsables">Por Responsable de enseñanza</TabsTrigger>
            <TabsTrigger value="estudiantes">Por estudiante</TabsTrigger>
          </TabsList>
          <TabsContent value="responsables" className="flex min-h-0 flex-1 flex-col">
            {open && <PendientesResponsablesTable grupos={grupos} periodoId={periodoId} />}
          </TabsContent>
          <TabsContent value="estudiantes" className="flex min-h-0 flex-1 flex-col">
            {open && <PendientesEstudiantesTable grupos={grupos} periodoId={periodoId} />}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
