import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { CaretDownIcon, DotsThreeIcon, PlusCircleIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import type { ActividadTab } from "@/features/planeador/api/query/use-actividades-tabs-query"
import { DialogImportarActividadesJson } from "@/features/planeador/components/dialogs/dialog-importar-actividades-json"
import type { usePlaneadorExportar } from "@/features/planeador/hooks/use-planeador-exportar"
import type { NivelCalendario } from "@/features/planeador/lib/calendario-niveles"

interface PlaneadorAccionesProps {
  puedeCrear: boolean
  viendoOtroDocente: boolean
  tabActiva: ActividadTab | undefined
  /** «Agregar actividad»: el rótulo es el del nivel elegido. */
  textoAgregar: string
  /** «Todos los niveles»: «Agregar» pide primero el nivel. */
  niveles: NivelCalendario[] | undefined
  /** `rotulo` de la pestaña de rótulo de ese nivel, para acotar el alta. */
  rotuloDeNivel: (nivelId: number) => string | undefined
  exportar: ReturnType<typeof usePlaneadorExportar>
  onRecargar: () => void
}

/** Acciones de la cabecera: el menú «…» y, al final, el primario «Agregar». */
export function PlaneadorAcciones({
  puedeCrear,
  viendoOtroDocente,
  tabActiva,
  textoAgregar,
  niveles,
  rotuloDeNivel,
  exportar,
  onRecargar,
}: PlaneadorAccionesProps) {
  const soloEnLinea = useOnlineOnly()
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button color="neutral" size="sm" variant="outline" aria-label="Más opciones" />}
        >
          <DotsThreeIcon />
        </DropdownMenuTrigger>
        {/* "Exportar todo"/"Importar" son el intercambio JSON, no el PDF/Excel. */}
        <DropdownMenuContent align="end">
          {/* La planilla no acepta `?docente=`: mostraría la del usuario. */}
          {!viendoOtroDocente && (
            <DropdownMenuItem render={<Link to={paths.app.planeadorPlanilla.getHref()} />}>
              Planilla de calificación
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={onRecargar}>Recargar</DropdownMenuItem>
          <DropdownMenuItem
            disabled={exportar.exportando || soloEnLinea.disabled}
            onClick={exportar.handleExportarJson}
          >
            Exportar todo
          </DropdownMenuItem>
          {puedeCrear && (
            <DropdownMenuItem disabled={soloEnLinea.disabled} onClick={() => exportar.setImportarOpen(true)}>
              Importar
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {puedeCrear && niveles ? (
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button color="primary" size="sm" variant="fill" />}>
            <PlusCircleIcon data-icon="inline-start" />
            {textoAgregar}
            <CaretDownIcon data-icon="inline-end" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72 *:whitespace-nowrap">
            {/* El Label fuera de un Group tumba la página (Base UI). */}
            <DropdownMenuGroup>
              <DropdownMenuLabel>Primero elija el nivel</DropdownMenuLabel>
              {niveles.map((nivel) => {
                const rotulo = rotuloDeNivel(nivel.id)
                return (
                  <DropdownMenuItem
                    key={nivel.id}
                    render={<Link to={paths.app.planeadorActividadCrear.getHref()} search={{ rotulo }} />}
                  >
                    {rotulo ? `${rotulo} · ${nivel.nombre}` : nivel.nombre}
                  </DropdownMenuItem>
                )
              })}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        puedeCrear && (
          <Button
            color="primary"
            size="sm"
            variant="fill"
            nativeButton={false}
            render={
              <Link
                to={paths.app.planeadorActividadCrear.getHref()}
                search={tabActiva ? { rotulo: tabActiva.rotulo } : undefined}
              />
            }
          >
            <PlusCircleIcon data-icon="inline-start" />
            {textoAgregar}
          </Button>
        )
      )}
      {/* Controlado acá: un diálogo anidado en el menú se desmonta al cerrarse el menú. */}
      <DialogImportarActividadesJson open={exportar.importarOpen} onOpenChange={exportar.setImportarOpen} />
    </>
  )
}
