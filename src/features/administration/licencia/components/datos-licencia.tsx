import type { ReactNode } from "react"

import { Badge } from "@/components/ui/badge"

import type { Licencia } from "@/features/administration/licencia/api/types"
import {
  ESTADO_COLOR,
  ESTADO_LABEL,
  MODALIDAD_LABEL,
  formatFecha,
  formatFechaHora,
} from "@/features/administration/licencia/lib/licencia"

const SIN_DATO = "—"

function Dato({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="text-sm">{children}</div>
    </div>
  )
}

function Conexion({ licencia }: { licencia: Licencia }) {
  if (licencia.ultimaComunicacion == null) {
    return <>Sin comunicación todavía: la instalación aún no se ha activado</>
  }
  if (!licencia.conectado) {
    return (
      <span className="font-semibold text-yellow">
        Sin conexión desde {formatFechaHora(licencia.ultimaComunicacion)}
      </span>
    )
  }
  return <>Última comunicación: {formatFechaHora(licencia.ultimaComunicacion)}</>
}

export function DatosLicencia({ licencia }: { licencia: Licencia }) {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
      <Dato label="Estado de la licencia">
        {/* Alterada o no autorizada (S.15.LIC.1h): el estado no se conoce; lo explica el aviso. */}
        {licencia.estado === "NO_VALIDA" ? (
          SIN_DATO
        ) : (
          <Badge variant="soft" color={ESTADO_COLOR[licencia.estado]}>
            {ESTADO_LABEL[licencia.estado]}
          </Badge>
        )}
      </Dato>
      <Dato label="Cliente">{licencia.cliente ?? SIN_DATO}</Dato>
      <Dato label="Modalidad de alojamiento">
        {licencia.modalidad ? MODALIDAD_LABEL[licencia.modalidad] : SIN_DATO}
      </Dato>
      <Dato label="Vigencia">
        {licencia.fechaInicio && licencia.fechaFin
          ? `${formatFecha(licencia.fechaInicio)} a ${formatFecha(licencia.fechaFin)} (${licencia.zonaHoraria})`
          : SIN_DATO}
      </Dato>
      <Dato label="Conexión con el servicio">
        <Conexion licencia={licencia} />
      </Dato>
      <Dato label="Versión de la licencia">{licencia.version || SIN_DATO}</Dato>
    </div>
  )
}
