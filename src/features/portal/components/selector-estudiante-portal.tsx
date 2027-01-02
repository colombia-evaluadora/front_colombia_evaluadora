import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { useEsAcudiente, useEstudiantePortal } from "@/features/portal/hooks/use-estudiante-portal"
import { useRegistrarConsulta } from "@/features/portal/hooks/use-registrar-consulta"

const etiqueta = (nombre: string, gradoGrupo: string) =>
  [nombre, gradoGrupo].filter(Boolean).join(" · ")

/**
 * «Estudiante» en la cabecera del portal del acudiente (W.5.PRE.1): elige de qué estudiante son las pantallas del
 * portal. Solo con el perfil Acudiente y al menos un estudiante.
 */
export function SelectorEstudiantePortal() {
  const esAcudiente = useEsAcudiente()
  const { estudiantes, estudiante, elegir } = useEstudiantePortal()
  useRegistrarConsulta(esAcudiente && estudiante ? estudiante.matriculaId : null)
  if (!esAcudiente || estudiantes.length === 0) return null

  return (
    <div className="flex min-w-0 items-center gap-2 sm:min-w-32">
      <label
        htmlFor="portal-estudiante"
        className="hidden shrink-0 text-sm text-muted-foreground lg:inline"
      >
        Estudiante
      </label>
      <Select
        items={Object.fromEntries(
          estudiantes.map((e) => [String(e.matriculaId), etiqueta(e.nombre, e.gradoGrupo)]),
        )}
        value={estudiante ? String(estudiante.matriculaId) : null}
        onValueChange={(next) => {
          if (next) elegir(Number(next))
        }}
      >
        <SelectTrigger
          variant="outlined"
          id="portal-estudiante"
          size="sm"
          className="w-56 max-w-full lg:w-72"
          aria-label="Estudiante"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {estudiantes.map((e) => (
            <SelectItem key={e.matriculaId} value={String(e.matriculaId)}>
              {etiqueta(e.nombre, e.gradoGrupo)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
