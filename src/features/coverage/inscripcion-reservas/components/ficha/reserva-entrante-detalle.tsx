import { XIcon } from "@/components/ui/icons"
import { useNavigate } from "@tanstack/react-router"
import { format, parseISO } from "date-fns"

import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { FichaDatos } from "@/components/ficha-datos"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { paths } from "@/config/paths"

import type { ReservaEntrante } from "@/features/coverage/inscripcion-reservas/api/query/use-reserva-ficha-query"
import { ESTADO_TRASLADO_LABELS } from "@/features/coverage/inscripcion-reservas/api/ui-mappings"
import { Aviso, SeccionFija } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"

const siNo = (v: boolean) => (v ? "Sí" : "No")

/**
 * Ver detalle de un traslado entrante: el destino ve solo lo de la Regla 31 (identidad, origen,
 * grados, resultado del año y datos del traslado), sin la ficha de matrícula.
 */
export function ReservaEntranteDetalle({ reserva: r }: { reserva: ReservaEntrante }) {
  const navigate = useNavigate()
  const volver = () => navigate({ to: paths.app.coberturaInscritos.getHref(), search: { tab: "reservas" } })
  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Inscripción y reservas"
          onVolver={volver}
          action={
            <Button
              type="button"
              variant="outline"
              color="neutral"
              size="sm"
              onClick={volver}
            >
              <XIcon data-icon="inline-start" />
              Cerrar
            </Button>
          }
        >
          {/* La miga ya dice de dónde viene; el tipo de reserva va como marca junto al nombre. */}
          <span className="inline-flex flex-wrap items-center gap-2">
            {r.estudiante.nombre}
            <Badge variant="soft" color="info" className="text-xs font-medium tracking-normal">
              Traslado entrante
            </Badge>
          </span>
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody>
        <div className="flex flex-col gap-4">
          <Aviso tono="info">
            Solicitud de traslado desde {r.establecimientoOrigen}. Se responde con Aceptar o Rechazar traslado en la
            lista de Reservas de cupo.
          </Aviso>
          <SeccionFija titulo="Estudiante">
            <FichaDatos
              datos={[
                { etiqueta: "Tipo de documento", valor: r.estudiante.tipoDocumento },
                { etiqueta: "Documento", valor: r.estudiante.documento },
                { etiqueta: "Nombre", valor: r.estudiante.nombre, ancho: true },
              ]}
            />
          </SeccionFija>
          <SeccionFija titulo="Traslado">
            <FichaDatos
              datos={[
                { etiqueta: "Establecimiento de origen", valor: r.establecimientoOrigen, ancho: true },
                { etiqueta: "Grado actual", valor: r.gradoActual },
                { etiqueta: "Grado solicitado", valor: r.gradoSolicitado },
                { etiqueta: "Resultado del año", valor: r.resultadoAnio },
                {
                  etiqueta: "Estado del traslado",
                  valor:
                    ESTADO_TRASLADO_LABELS[r.estadoTraslado as keyof typeof ESTADO_TRASLADO_LABELS] ?? r.estadoTraslado,
                },
                {
                  etiqueta: "Sede y jornada preferidas",
                  valor: [r.sedePreferida, r.jornadaPreferida].filter(Boolean).join(" · "),
                },
                { etiqueta: "Hermano verificado", valor: siNo(r.hermanoVerificado) },
                {
                  etiqueta: "Solicitado",
                  valor: r.solicitadoAt ? format(parseISO(r.solicitadoAt), "dd/MM/yyyy · HH:mm") : "",
                },
                { etiqueta: "Motivo del traslado", valor: r.motivoTraslado, ancho: true },
                { etiqueta: "Observación", valor: r.observacion, ancho: true },
              ]}
            />
          </SeccionFija>
        </div>
      </TableScreenBody>
    </TableScreen>
  )
}
