import type { ReactNode } from "react"

import { NoticeOutlet } from "@/components/notice/notice-context"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"

interface PantallaAcademicoProps {
  titulo: ReactNode
  /** Miga de las pantallas hijas («Informes de período ›»); con `onVolver` es el regreso. */
  ruta?: ReactNode
  onVolver?: () => void
  subtitulo?: string
  /** Línea de acciones bajo el título, a la derecha (el primario al final). */
  acciones?: ReactNode
  /** Selector de la pantalla, a la izquierda de la línea de acciones. */
  selector?: ReactNode
  children: ReactNode
}

/** Marco común de Agenda, Asistencia, Horario e Informes: título, subtítulo del estudiante, acciones y cuerpo. */
export function PantallaAcademico({
  titulo,
  ruta,
  onVolver,
  subtitulo,
  acciones,
  selector,
  children,
}: PantallaAcademicoProps) {
  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle ruta={ruta} onVolver={onVolver} description={subtitulo}>
          {titulo}
        </TableScreenTitle>
        {acciones || selector ? (
          <TableScreenToolbar className="flex flex-wrap items-end gap-2">
            {selector}
            <TableScreenActions>{acciones}</TableScreenActions>
          </TableScreenToolbar>
        ) : (
          <NoticeOutlet className="mx-(--screen-spacing) my-4" />
        )}
      </TableScreenHeader>
      <TableScreenBody>
        <div className="flex flex-col gap-4">{children}</div>
      </TableScreenBody>
    </TableScreen>
  )
}
