import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CheckIcon, EyeIcon, XIcon } from "@/components/ui/icons"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { fetchArchivoViewUrl } from "@/lib/files"
import { takeServerMessage } from "@/lib/server-message"

import { useAceptarAvisoMutation, useRechazarAvisoMutation } from "@/features/academic-management/asistencia/api/mutations/use-aviso-mutaciones"
import type { AvisoAusencia } from "@/features/academic-management/asistencia/api/query/use-avisos-ausencia-query"
import { DialogRechazarAviso } from "@/features/academic-management/asistencia/components/dialogs/dialog-rechazar-aviso"

const AYUDA_COLA =
  "La cola es del grupo: no sigue el período ni la asignatura del encabezado"

/** `dd/MM/yyyy` de un `yyyy-mm-dd` del back (sin pasar por `Date`: el back manda la fecha local). */
export function ddMmAaaa(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`
}

interface AvisosAusenciaBloqueProps {
  avisos: AvisoAusencia[]
  /** Avisos por revisar del grupo: el contador del título. */
  total: number
  /** «Ver aviso»: resalta la celda de la ausencia en la tabla de abajo. */
  onVerAviso: (aviso: AvisoAusencia) => void
}

/**
 * Regla 123: la cola de avisos de ausencia del grupo. Solo la ve el
 * Responsable de grupo: el back devuelve 403 y 0 filas a los demás.
 */
export function AvisosAusenciaBloque({ avisos, total, onVerAviso }: AvisosAusenciaBloqueProps) {
  const { notify } = useNotify()
  const [aRechazar, setARechazar] = useState<AvisoAusencia | null>(null)
  const [error, setError] = useState<string | null>(null)
  const aceptar = useAceptarAvisoMutation()
  const rechazar = useRechazarAvisoMutation()

  function aceptarAviso(aviso: AvisoAusencia) {
    setError(null)
    aceptar.mutate(aviso.id, {
      onSuccess: () => {
        // El back manda su etiqueta de auditoría en `X-Mensaje`: se descarta
        // para que el texto del aviso sea el de la especificación.
        takeServerMessage()
        notify("Aviso aceptado: la ausencia quedó Justificada.", { variant: "success" })
      },
      onError: (e) => setError(getErrorMessage(e)),
    })
  }

  function rechazarAviso(motivo: string) {
    if (!aRechazar) return
    setError(null)
    rechazar.mutate(
      { id: aRechazar.id, motivo },
      {
        onSuccess: () => {
          takeServerMessage()
          notify("Aviso rechazado. Se avisó al acudiente.", { variant: "success" })
          setARechazar(null)
        },
        onError: (e) => setError(getErrorMessage(e)),
      },
    )
  }

  return (
    <section aria-label="Avisos de ausencia por revisar del grupo" className="flex flex-col gap-3">
      <h3 className="text-base font-semibold">
        <TituloConAyuda titulo="Avisos de ausencia por revisar del grupo" ayuda={AYUDA_COLA}>
          Avisos de ausencia por revisar del grupo ({total})
        </TituloConAyuda>
      </h3>

      {error && (
        <p role="alert" className="text-sm text-red">
          {error}
        </p>
      )}

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Estudiante</TableHead>
            <TableHead>Ausencia</TableHead>
            <TableHead>Explicación del acudiente</TableHead>
            <TableHead>Excusa</TableHead>
            <TableHead>Informado</TableHead>
            <TableHead>
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {avisos.map((aviso) => (
              <TableRow key={aviso.id}>
                <TableCell className="font-semibold">{aviso.estudiante}</TableCell>
                <TableCell>
                  {ddMmAaaa(aviso.fecha)} · {aviso.asignatura} · {aviso.tipoAusencia}
                </TableCell>
                <TableCell className="whitespace-normal [overflow-wrap:anywhere]">
                  {aviso.explicacion ?? "—"}
                </TableCell>
                <TableCell>
                  {aviso.soporte != null ? (
                    <BotonVerExcusa archivo={aviso.soporte} />
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell>{ddMmAaaa(aviso.informadoAt.slice(0, 10))}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" color="neutral" size="sm" onClick={() => onVerAviso(aviso)}>
                      <EyeIcon data-icon="inline-start" />
                      Ver aviso
                    </Button>
                    <Button
                      variant="fill"
                      color="primary"
                      size="sm"
                      disabled={aceptar.isPending}
                      onClick={() => aceptarAviso(aviso)}
                    >
                      <CheckIcon data-icon="inline-start" />
                      Aceptar
                    </Button>
                    <Button
                      variant="outline"
                      color="destructive"
                      size="sm"
                      disabled={rechazar.isPending}
                      onClick={() => setARechazar(aviso)}
                    >
                      <XIcon data-icon="inline-start" />
                      Rechazar
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
          ))}
        </TableBody>
      </Table>

      <DialogRechazarAviso
        aviso={aRechazar}
        onOpenChange={(abierto) => {
          if (!abierto) setARechazar(null)
        }}
        onRechazar={rechazarAviso}
        pendiente={rechazar.isPending}
      />
    </section>
  )
}

/** La excusa del aviso: se abre con el token de vista de `file-service`. */
function BotonVerExcusa({ archivo }: { archivo: number }) {
  const [error, setError] = useState<string | null>(null)
  return (
    <span className="flex items-center gap-2">
      <Button
        variant="link"
        color="primary"
        size="sm"
        onClick={async () => {
          setError(null)
          try {
            const { url } = await fetchArchivoViewUrl(archivo)
            window.open(url, "_blank", "noopener")
          } catch (e) {
            setError(getErrorMessage(e))
          }
        }}
      >
        Ver
      </Button>
      {error && <span className="text-xs text-red">{error}</span>}
    </span>
  )
}
