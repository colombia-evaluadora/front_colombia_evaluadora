import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { AccionesSecundarias } from "@/components/layout/acciones-secundarias"
// BookOpenIcon -- solo el ícono del botón de Asignaturas, comentado abajo.
import { PencilIcon } from "@/components/ui/icons"

import { paths } from "@/config/paths"
import { RetirarMatriculaDialog } from "@/features/coverage/matricula/components/dialogs/dialog-retirar-matricula"
import { AccionesDocumentos } from "@/features/coverage/matricula/components/dialogs/acciones/documentos"
import { ReingresarMatriculaDialog } from "@/features/coverage/matricula/components/dialogs/dialog-reingresar-matricula"
import type { Matricula } from "@/features/coverage/matricula/api/types/matricula"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { useMatriculaCapacidades } from "@/features/coverage/matricula/api/query/use-matricula-capacidades"

interface MatriculaToolbarProps {
  matricula: Matricula
  showModificar?: boolean
  /** Abre Retirar al entrar (enlace del aviso por inasistencia continua). */
  abrirRetiro?: boolean
}

// Editar solo con la matrícula Cursando (tabla de acciones de la lista).

export function MatriculaToolbar({ matricula, showModificar = true, abrirRetiro = false }: MatriculaToolbarProps) {
  const { puedeEditar } = useMenuPermission("MATRICULA")
  const { operar, reactivar } = useMatriculaCapacidades()

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {/* Todavía no hay pantalla de asignaturas para matrícula -- no se va
          a mostrar de momento.
      <Button type="button" variant="outline" color="neutral" size="sm" disabled>
        <BookOpenIcon data-icon="inline-start" />
        Asignaturas
      </Button>
      */}
      {/* En celular, Retirar, Reingresar y los documentos van en el ⋮ «Más acciones»; Modificar queda a la vista. */}
      <AccionesSecundarias>
        {puedeEditar && operar ? <RetirarMatriculaDialog matricula={matricula} trigger="button" porInasistencia={abrirRetiro} /> : null}
        {puedeEditar && operar ? <ReingresarMatriculaDialog matricula={matricula} trigger="button" /> : null}
        {/* Los documentos en un desplegable: así caben en la línea del buscador del detalle. */}
        <AccionesDocumentos matricula={matricula} modo="menu" />
      </AccionesSecundarias>
      {/* Modificar va siempre el último, a la derecha del todo, en todos los detalles. */}
      {puedeEditar && reactivar && showModificar && matricula.status === "Cursando" && (
        <Button
          render={<Link to={paths.app.coberturaMatriculaEditar.getHref(matricula.id)} search={(prev) => prev} />}
          // «Modificar» en modo ver siempre es secundario (CLAUDE.md §13): no hay acción principal hasta editar.
          variant="outline"
          color="neutral"
          size="sm"
          nativeButton={false}
        >
          <PencilIcon data-icon="inline-start" />
          Modificar
        </Button>
      )}
    </div>
  )
}
