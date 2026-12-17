import { useState, type ReactNode } from "react"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import {
  ArrowCounterClockwiseIcon,
  CheckCircleIcon,
  SpinnerIcon,
  WarningCircleIcon,
  XIcon,
} from "@/components/ui/icons"
import { FichaDatos } from "@/components/ficha-datos"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { getErrorMessage, isConflictError } from "@/lib/api-client"

import { bitacoraKeys } from "@/features/bitacora/api/query-keys"
import { restaurarEvento, useRestaurarEvento } from "@/features/bitacora/api/mutations/restaurar-evento"
import { TablaCambios } from "@/features/bitacora/components/tabla-cambios"
import { fechaHora, lineaEvento } from "@/features/bitacora/lib/textos"
import {
  BITACORA_ACCIONES,
  BITACORA_MODULOS,
  TIPO_RESTAURACION_LABEL,
  type BitacoraAccion,
  type BitacoraEstado,
  type BitacoraEvento,
  type BitacoraModulo,
  type EventoPosterior,
} from "@/features/bitacora/api/types/bitacora"

const MOTIVO_MIN = 10
const MOTIVO_MAX = 500
// La vista previa valida el evento, no el motivo: va uno válido de relleno.
const MOTIVO_VISTA_PREVIA = "Vista previa de la restauración."

interface DialogRestaurarEventoProps {
  modulo: BitacoraModulo
  establecimiento: string
  evento: BitacoraEvento | null
  estado: BitacoraEstado | undefined
  onClose: () => void
  onRestaurado: () => void
}

/** Restaurar información (§12.3): valida antes y crea un evento Restauración. */
export function DialogRestaurarEvento(props: DialogRestaurarEventoProps) {
  return (
    <Dialog open={props.evento != null} onOpenChange={(next) => !next && props.onClose()}>
      {props.evento && <Contenido key={props.evento.id} {...props} evento={props.evento} />}
    </Dialog>
  )
}

function Contenido({
  modulo,
  establecimiento,
  evento,
  estado,
  onClose,
  onRestaurado,
}: DialogRestaurarEventoProps & { evento: BitacoraEvento }) {
  const [motivo, setMotivo] = useState("")
  const [intento, setIntento] = useState(false)
  const restaurar = useRestaurarEvento({ mutationConfig: { onSuccess: onRestaurado } })

  // El back corre todas las validaciones sin escribir (vigencia, dependencias, reglas del módulo).
  const vistaPrevia = useQuery({
    queryKey: bitacoraKeys.vistaPrevia(evento.id),
    queryFn: () =>
      restaurarEvento({ id: evento.id, motivo: MOTIVO_VISTA_PREVIA, establecimiento, vistaPrevia: true }),
    retry: false,
    gcTime: 0,
  })

  const recuperar = evento.tipoRestauracion === "RECUPERAR_REGISTRO"
  const validaciones = recuperar ? estado?.validaciones : null
  const fallaPrevia = validaciones != null && (!validaciones.dependencias.ok || !validaciones.reglas.ok)
  const puede = vistaPrevia.isSuccess && !fallaPrevia

  const largo = motivo.trim().length
  const errorMotivo =
    largo === 0
      ? "El motivo es obligatorio."
      : largo < MOTIVO_MIN
        ? `El motivo debe tener al menos ${MOTIVO_MIN} caracteres.`
        : null

  function handleRestaurar() {
    setIntento(true)
    if (errorMotivo || !puede) return
    restaurar.mutate({ id: evento.id, motivo: motivo.trim(), establecimiento })
  }

  return (
    <DialogContent className="sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>Restaurar información</DialogTitle>
      </DialogHeader>

      <ErrorNoticeBanner error={restaurar.isError ? restaurar.error : null} />

      {/* Mismo formato que el detalle del reconocimiento: nombre del dato en gris claro y valor en blanco. */}
      <FichaDatos
        datos={[
          {
            etiqueta: "Evento",
            ancho: true,
            valor: lineaEvento({
              fecha: evento.fecha,
              usuario: evento.usuario.nombre,
              rol: evento.usuario.rol,
              // En Evaluación del Desempeño importa el registro de la configuración, no la sede (B.1.EVA.1a).
              donde: modulo === "EVALUACION_DESEMPENO" ? [evento.entidad, evento.registro] : [evento.sede],
              accion: evento.accion,
            }),
          },
          {
            etiqueta: "Tipo de restauración",
            ancho: true,
            valor: (
              <span>
                {evento.tipoRestauracion && TIPO_RESTAURACION_LABEL[evento.tipoRestauracion]}{" "}
                <span className="text-muted-foreground">(lo determina el evento)</span>
              </span>
            ),
          },
        ]}
      />

      {!recuperar && estado && (
        <TablaCambios
          columnas={["Valor actual", "Se restaurará a"]}
          filas={estado.cambios.map((c) => ({
            campo: c.campo,
            valores: [c.actual ?? "—", c.anterior ?? "—"],
            // En rojo el valor actual que ya no es el que dejó el evento (cambió después).
            resaltar: [c.actual !== c.nuevo, false],
          }))}
        />
      )}

      {/* B.1.RES.3: al recuperar un eliminado se muestra la copia guardada que se volverá a crear. */}
      {recuperar && estado && (
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium">Se volverá a crear con la copia guardada:</p>
          {/* Un par por fila: el modal es angosto y en dos columnas los valores se partían. */}
          <FichaDatos datos={estado.cambios.map((c) => ({ etiqueta: c.campo, valor: c.anterior ?? "—", ancho: true }))} />
        </div>
      )}

      <Field orientation="vertical" variant="outlined" data-invalid={(intento && errorMotivo) || undefined}>
        <FieldLabel htmlFor="restaurar-motivo">Motivo *</FieldLabel>
        <Textarea kind="texto-largo"
          id="restaurar-motivo"
          className={TEXTAREA_OUTLINED}
          value={motivo}
          maxLength={MOTIVO_MAX}
          placeholder="Por qué se deshace este cambio"
          aria-invalid={Boolean(intento && errorMotivo)}
          onChange={(e) => setMotivo(e.target.value)}
        />
        <div className="flex justify-between gap-2">
          {intento && errorMotivo ? <FieldError>{errorMotivo}</FieldError> : <span />}
          <CharacterCounter value={motivo} max={MOTIVO_MAX} />
        </div>
      </Field>

      <ul
        className={
          "flex flex-col gap-2 rounded-md border px-3 py-2 text-sm " +
          (vistaPrevia.isError || fallaPrevia ? "border-red-stroke bg-red-22/40" : "border-border")
        }
      >
        {validaciones && (fallaPrevia || !vistaPrevia.isError) ? (
          <>
            <Validacion ok={validaciones.dependencias.ok}>
              {validaciones.dependencias.mensaje || dependencias(estado)}
            </Validacion>
            {validaciones.reglas.ok ? (
              <Validacion ok>Se cumplen las reglas vigentes del módulo {BITACORA_MODULOS[modulo]}.</Validacion>
            ) : (
              <Validacion ok={false}>
                <span className="font-semibold">No se cumplen las reglas vigentes del módulo {BITACORA_MODULOS[modulo]}.</span>
                <span className="block text-muted-foreground">{validaciones.reglas.motivo}</span>
              </Validacion>
            )}
          </>
        ) : vistaPrevia.isPending ? (
          <li className="flex items-center gap-2 text-muted-foreground">
            <SpinnerIcon className="size-4 animate-spin" aria-hidden />
            Comprobando si se puede restaurar…
          </li>
        ) : vistaPrevia.isError ? (
          <NoSePuede
            error={vistaPrevia.error}
            cambioDespues={!recuperar && isConflictError(vistaPrevia.error)}
            posteriores={evento.eventosPosteriores}
            modulo={modulo}
            onIrAEvento={onClose}
          />
        ) : (
          <>
            <Validacion ok>
              {recuperar
                ? dependencias(estado)
                : "El valor actual sigue siendo el que dejó el evento."}
            </Validacion>
            <Validacion ok>Se cumplen las reglas vigentes del módulo {BITACORA_MODULOS[modulo]}.</Validacion>
          </>
        )}
      </ul>

      <DialogFooter>
        <Button variant="outline" color="neutral" size="sm" onClick={onClose} disabled={restaurar.isPending}>
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
        <Button size="sm" color="primary" disabled={!puede || restaurar.isPending} onClick={handleRestaurar}>
          <ArrowCounterClockwiseIcon data-icon="inline-start" />
          Restaurar
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}

/** «Sus dependencias siguen existiendo (la Sede IE Central).» (B.1.RES.3). */
function dependencias(estado: BitacoraEstado | undefined) {
  const sede = estado?.cambios.find((c) => c.campo === "Sede")?.anterior
  return `Sus dependencias siguen existiendo${sede ? ` (la Sede ${sede})` : ""}.`
}

const textoPosterior = (p: EventoPosterior) =>
  [fechaHora(p.fecha), p.usuario, p.sede, BITACORA_ACCIONES[p.accion as BitacoraAccion] ?? p.accion].filter(Boolean).join(" · ") +
  (p.campo ? ` (${p.campo})` : "")

/** Validación fallida: el valor cambió después del evento (B.1.RES.2) o una regla vigente lo impide (B.1.RES.4). */
function NoSePuede({
  error,
  cambioDespues,
  posteriores,
  modulo,
  onIrAEvento,
}: {
  error: unknown
  cambioDespues: boolean
  posteriores: BitacoraEvento["eventosPosteriores"]
  modulo: BitacoraModulo
  onIrAEvento: () => void
}) {
  if (!cambioDespues) {
    return (
      <Validacion ok={false}>
        <span className="font-semibold">No se cumplen las reglas vigentes del módulo {BITACORA_MODULOS[modulo]}.</span>
        <span className="block text-muted-foreground">{getErrorMessage(error)}</span>
      </Validacion>
    )
  }
  return (
    <Validacion ok={false}>
      <span className="font-semibold">El valor actual cambió después del evento.</span>
      <span className="block text-muted-foreground">
        {posteriores.length > 0 ? (
          <>
            Eventos posteriores:{" "}
            {posteriores.map((p, i) => (
              <span key={p.pk}>
                {i > 0 && "; "}
                <EnlacePosterior posterior={p} onClick={onIrAEvento} />
              </span>
            ))}
            . Revise ese evento antes de restaurar.
          </>
        ) : (
          "Revise los eventos posteriores antes de restaurar."
        )}
      </span>
    </Validacion>
  )
}

/** Ubica el evento posterior en la Bitácora: filtra el listado por su día. */
function EnlacePosterior({ posterior, onClick }: { posterior: EventoPosterior; onClick: () => void }) {
  const dia = format(new Date(posterior.fecha), "yyyy-MM-dd")
  return (
    <Link
      to="."
      search={(prev: Record<string, unknown>) => ({ ...prev, vista: undefined, desde: dia, hasta: dia, page: 0 })}
      onClick={onClick}
      className="text-primary underline-offset-2 hover:underline"
    >
      {textoPosterior(posterior)}
    </Link>
  )
}

function Validacion({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      {ok ? (
        <CheckCircleIcon aria-label="Cumple" className="mt-0.5 size-4 shrink-0 text-green" />
      ) : (
        <WarningCircleIcon aria-label="No cumple" className="mt-0.5 size-4 shrink-0 text-red" />
      )}
      <span>{children}</span>
    </li>
  )
}
