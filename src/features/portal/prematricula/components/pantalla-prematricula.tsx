import type { ReactNode } from "react"

import { NoticeOutlet } from "@/components/notice/notice-context"
import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"

/** Marco de todas las vistas de la prematrícula: título «Prematrícula», sus acciones a la derecha y el contenido. */
export function PantallaPrematricula({
  acciones,
  children,
}: {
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
          Prematrícula
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody>
        <div className="flex flex-col gap-4">{children}</div>
      </TableScreenBody>
    </TableScreen>
  )
}
