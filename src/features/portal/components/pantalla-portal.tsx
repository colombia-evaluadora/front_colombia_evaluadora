import type { ReactNode } from "react"

import { NoticeOutlet } from "@/components/notice/notice-context"
import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"

/** Marco de las pantallas de Matrícula del portal: título con su chip de estado, acciones a la derecha y cuerpo. */
export function PantallaPortal({
  titulo,
  chip,
  acciones,
  children,
}: {
  titulo: string
  chip?: ReactNode
  acciones?: ReactNode
  children: ReactNode
}) {
  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          action={
            acciones ? (
              <div className="flex flex-wrap items-center gap-2">{acciones}</div>
            ) : undefined
          }
        >
          <span className="flex flex-wrap items-center gap-2">
            {titulo}
            {chip}
          </span>
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody>
        <div className="flex flex-col gap-4">{children}</div>
      </TableScreenBody>
    </TableScreen>
  )
}
