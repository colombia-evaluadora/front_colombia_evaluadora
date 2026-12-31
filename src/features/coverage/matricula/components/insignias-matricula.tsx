import { Badge } from "@/components/ui/badge"
import type { Matricula } from "@/features/coverage/matricula/api/types/matricula"

// Fichero aparte de columns-matricula: importarlo no debe arrastrar los diálogos de la tabla.

type BadgeColor = "info" | "muted" | "success" | "destructive" | "orange" | "warning"

// Colores del prototipo C.1.LIS; un estado nuevo cae en gris.
const STATUS_COLORS: Partial<Record<string, BadgeColor>> = {
  Cursando: "info",
  Promovido: "info",
  Retirado: "muted",
  Aprobado: "success",
  Reprobado: "destructive",
  Reubicado: "orange",
}

export function MatriculaStatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? "muted"
  return (
    <Badge variant="soft" color={color} className="text-xs font-medium tracking-normal">
      {status}
    </Badge>
  )
}

export function BadgeComplementaria() {
  return (
    <Badge variant="soft" color="info" className="rounded-full text-xs font-medium tracking-normal">
      Con matrícula complementaria
    </Badge>
  )
}

/**
 * Marca de la matrícula complementaria (Sección 2.16): la principal muestra
 * «Con matrícula complementaria»; la complementaria, «Complementaria» o, por
 * adscripción, «Complementaria de [Establecimiento de origen]».
 */
export function MarcaComplementaria({
  matricula,
}: {
  matricula: Pick<Matricula, "tipo" | "origenAdscripcion" | "tieneComplementaria">
}) {
  if (matricula.tipo === "COMPLEMENTARIA")
    return (
      <Badge variant="soft" color="secondary" className="rounded-full text-xs font-medium tracking-normal">
        {/* El nombre del establecimiento conserva sus siglas (Badge pasaría «IE» a minúscula). */}
        <>{matricula.origenAdscripcion ? `Complementaria de ${matricula.origenAdscripcion}` : "Complementaria"}</>
      </Badge>
    )
  return matricula.tieneComplementaria ? <BadgeComplementaria /> : null
}
