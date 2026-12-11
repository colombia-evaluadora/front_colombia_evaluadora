import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ControlPointIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import type { CategoriaCanal } from "@/features/comunicaciones/chat/api/types"
import { ICONO_CATEGORIA, TIPOS_CANAL } from "@/features/comunicaciones/chat/api/ui-mappings"
import { CHAT_FUNCIONES, PROXIMAMENTE } from "@/features/comunicaciones/chat/lib/funciones-disponibles"
import { CrearChatDialog } from "@/features/comunicaciones/chat/components/crear-chat-dialog"
import { CrearEleccionDialog } from "@/features/comunicaciones/chat/components/crear-eleccion-dialog"
import { CrearEncuestaDialog } from "@/features/comunicaciones/chat/components/crear-encuesta-dialog"
import { CrearEvaluacionDialog } from "@/features/comunicaciones/chat/components/crear-evaluacion-dialog"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

const ITEM =
  "gap-3 border-b py-2.5 text-sm font-normal tracking-normal normal-case last:border-b-0 [&_svg]:size-5!"

// Todos existen en comms-service; `CHAT_FUNCIONES` apaga lo que aún es solo mock.
const CATEGORIA_DISPONIBLE: Record<CategoriaCanal, boolean> = {
  GENERAL: true,
  VOTACION: CHAT_FUNCIONES.elecciones,
  ENCUESTA: CHAT_FUNCIONES.encuestas,
  EXAMEN: CHAT_FUNCIONES.evaluaciones,
  ANUNCIO: CHAT_FUNCIONES.comunicados,
}

// "Agregar canales": cada tipo de canal abre su propio asistente.
export function AgregarCanal({
  onCreado,
}: {
  onCreado: (id: number) => void
}) {
  const [abierto, setAbierto] = useState<CategoriaCanal | null>(null)
  const cerrar = () => setAbierto(null)
  const navigate = useNavigate()
  // Crear comunicados es un permiso por rol (menú COMUNICADOS, Administración › Roles y menús):
  // sin él la opción no se ofrece; comms-service igual lo exige (403).
  const comunicados = useMenuPermission("COMUNICADOS").puedeCrear
  const tipos = TIPOS_CANAL.filter((t) => t.categoria !== "ANUNCIO" || comunicados)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Agregar foro"
          title="Agregar foro"
          className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none data-popup-open:bg-muted/50 data-popup-open:text-foreground"
        >
          <ControlPointIcon className="size-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent side="right" align="start" className="w-64">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="px-3 pt-2 pb-1.5 text-sm font-semibold tracking-normal text-foreground normal-case">
              Selecciona el tipo de foro:
            </DropdownMenuLabel>
            {tipos.map((t) => {
              const Icono = ICONO_CATEGORIA[t.categoria]
              const disponible = CATEGORIA_DISPONIBLE[t.categoria]
              return (
                <DropdownMenuItem
                  key={t.categoria}
                  className={ITEM}
                  disabled={!disponible}
                  onClick={() =>
                    // El comunicado es una página propia, con la estructura del informe (Guía M.1.AGR.1).
                    t.categoria === "ANUNCIO"
                      ? void navigate({ to: paths.app.comunicacionesComunicadoNuevo.getHref() })
                      : setAbierto(t.categoria)
                  }
                >
                  <Icono className="text-muted-foreground" />
                  <span className="flex-1">{t.etiqueta}</span>
                  {!disponible && <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium tracking-normal text-muted-foreground normal-case">{PROXIMAMENTE}</span>}
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <CrearChatDialog open={abierto === "GENERAL"} onClose={cerrar} onCreado={onCreado} />
      <CrearEleccionDialog open={abierto === "VOTACION"} onClose={cerrar} onCreada={onCreado} />
      <CrearEncuestaDialog open={abierto === "ENCUESTA"} onClose={cerrar} onCreada={onCreado} />
      <CrearEvaluacionDialog open={abierto === "EXAMEN"} onClose={cerrar} onCreada={onCreado} />
    </>
  )
}
