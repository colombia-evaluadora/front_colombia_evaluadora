import { useState } from "react"

import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { SeccionPlegable } from "@/components/seccion-plegable"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { ArrowCounterClockwiseIcon, ArrowRightIcon, CheckIcon, ListNumbersIcon, ShieldCheckIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { useUser } from "@/lib/auth"
import { toDigitsOnly } from "@/lib/text-input"
import {
  useActivarSegundoFactor,
  useConfirmarActivacion,
  useDesactivarSegundoFactor,
  useEstadoSegundoFactor,
  useRegenerarCodigos,
} from "@/features/auth/api/segundo-factor"
import { CodigosRespaldo, QrApp } from "@/features/auth/components/segundo-factor"
import { Aviso } from "@/features/coverage/matricula/components/dialogs/acciones/compartido"

type Accion = "ACTIVAR" | "CONFIGURAR" | "DESACTIVAR" | "CODIGOS"

const DIALOGO: Record<Accion, { titulo: string; texto: string; boton: string }> = {
  ACTIVAR: {
    titulo: "Activar la verificación en dos pasos",
    texto:
      "Para activar la verificación en dos pasos, escriba su contraseña actual. Después configurará la app de autenticación y recibirá 10 códigos de respaldo.",
    boton: "Continuar",
  },
  CONFIGURAR: {
    titulo: "Configurar de nuevo la app",
    texto: "Escriba su contraseña actual. Después configurará la app de autenticación de nuevo y recibirá 10 códigos de respaldo.",
    boton: "Continuar",
  },
  DESACTIVAR: {
    titulo: "Desactivar la verificación en dos pasos",
    texto: "Escriba su contraseña actual. Al entrar ya no se pedirá el código de la app.",
    boton: "Desactivar",
  },
  CODIGOS: {
    titulo: "Generar códigos de respaldo nuevos",
    texto: "Se generarán 10 códigos de respaldo nuevos y los anteriores dejarán de servir.",
    boton: "Generar códigos",
  },
}

/**
 * Mi cuenta › Seguridad › Verificación en dos pasos (S.8.CTA.1a, 1h, 1j; S.8.VER.1–2). Solo cuentas de funcionario:
 * obligatoria para el Superadministrador y el Participante de procesos, opcional para los demás. Activar y desactivar
 * con el interruptor (pedido de diseño); la contraseña, la app y los códigos van en diálogos, como el prototipo.
 */
export function SeguridadSegundoFactor() {
  const { data: user } = useUser()
  const estado = useEstadoSegundoFactor()
  const [accion, setAccion] = useState<Accion | null>(null)

  if (estado.isPending || estado.isError || !estado.data.disponible) return null
  const { activo, obligatorio, codigosRestantes } = estado.data
  const politica = obligatorio
    ? `Obligatoria para el ${user?.isSuperAdmin ? "Superadministrador" : "Participante de procesos"}.`
    : activo
      ? "Se pide al iniciar sesión, con cualquier perfil."
      : "Opcional para los funcionarios."
  // Mientras el diálogo de activar o desactivar está abierto, el interruptor muestra el estado al que se va.
  const encendido = accion === "ACTIVAR" ? true : accion === "DESACTIVAR" ? false : activo

  return (
    // Segundo acordeón de Seguridad (después de Contraseña): contraído.
    <SeccionPlegable
      variante="tarjeta"
      defaultAbierto={false}
      titulo={
        <span className="flex flex-wrap items-center gap-3">
          Verificación en dos pasos
          <Badge variant="soft" color={activo ? "success" : "neutral"}>
            {activo ? "Activa" : "Inactiva"}
          </Badge>
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          Además de la contraseña, al entrar se pide un código de su app de autenticación. {politica}
          {activo ? ` Le quedan ${codigosRestantes} códigos de respaldo.` : ""}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <MarcoOpciones id="dos-pasos" label="Verificación en dos pasos" className="sm:w-72">
            <label className="flex w-fit items-center gap-2 text-sm">
              <Switch
                aria-label="Verificación en dos pasos"
                checked={encendido}
                // Obligatoria y activa: no se puede apagar (no se ofrece Desactivar).
                disabled={activo && obligatorio}
                onCheckedChange={(v) => setAccion(v ? (activo ? null : "ACTIVAR") : activo ? "DESACTIVAR" : null)}
              />
              {encendido ? "Sí" : "No"}
            </label>
          </MarcoOpciones>
          {activo ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" color="neutral" size="sm" onClick={() => setAccion("CONFIGURAR")}>
                <ArrowCounterClockwiseIcon data-icon="inline-start" />
                Configurar de nuevo la app
              </Button>
              <Button variant="outline" color="neutral" size="sm" onClick={() => setAccion("CODIGOS")}>
                <ListNumbersIcon data-icon="inline-start" />
                Generar códigos de respaldo nuevos
              </Button>
            </div>
          ) : null}
        </div>
      </div>
      {accion ? <DialogSegundoFactor accion={accion} onClose={() => setAccion(null)} /> : null}
    </SeccionPlegable>
  )
}

/** Un diálogo por acción: contraseña → (activar/configurar) código de la app → códigos de respaldo. */
function DialogSegundoFactor({ accion, onClose }: { accion: Accion; onClose: () => void }) {
  const { notify } = useNotify()
  const activar = useActivarSegundoFactor()
  const confirmar = useConfirmarActivacion()
  const desactivar = useDesactivarSegundoFactor()
  const regenerar = useRegenerarCodigos()
  const [password, setPassword] = useState("")
  const [codigo, setCodigo] = useState("")
  const [intento, setIntento] = useState(false)
  const [guardados, setGuardados] = useState(false)

  const d = DIALOGO[accion]
  const codigos = confirmar.data?.codigosRespaldo ?? regenerar.data?.codigosRespaldo
  const config = activar.data && !confirmar.data ? activar.data : null
  const error = activar.error ?? confirmar.error ?? desactivar.error ?? regenerar.error
  const pendiente = activar.isPending || confirmar.isPending || desactivar.isPending || regenerar.isPending
  const paso = codigos ? "codigos" : config ? "app" : "contrasena"

  function enviarContrasena() {
    setIntento(true)
    if (!password) return
    if (accion === "DESACTIVAR")
      desactivar.mutate(password, {
        onSuccess: () => {
          notify("Se desactivó la verificación en dos pasos.", { variant: "success" })
          onClose()
        },
      })
    // El paso siguiente empieza sin errores a la vista.
    else if (accion === "CODIGOS") regenerar.mutate(password, { onSuccess: () => setIntento(false) })
    else activar.mutate(password, { onSuccess: () => setIntento(false) })
  }
  function enviarCodigo() {
    setIntento(true)
    if (codigo.length !== 6) return
    confirmar.mutate(codigo)
  }
  function terminar() {
    notify(accion === "CODIGOS" ? "Se generaron los códigos de respaldo nuevos." : "Se activó la verificación en dos pasos.", {
      variant: "success",
    })
    onClose()
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !pendiente && paso !== "codigos" && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{d.titulo}</DialogTitle>
          <DialogDescription>
            {paso === "contrasena"
              ? d.texto
              : paso === "app"
                ? "1. Escanee el código con su app de autenticación. 2. Escriba el código de 6 dígitos que muestra la app."
                : "Guarde estos códigos en un lugar seguro: cada uno sirve una sola vez si no tiene la app a la mano."}
          </DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={error} />

        {paso === "contrasena" ? (
          <div className="grid gap-4">
            {accion === "CODIGOS" ? <Aviso tono="advertencia" titulo="Los códigos que tiene guardados o impresos ya no servirán." /> : null}
            <Field variant="outlined" className="gap-1.5" data-invalid={(intento && !password) || undefined}>
              <FieldLabel htmlFor="password-2fa">
                Contraseña actual<span data-required-mark="">*</span>
              </FieldLabel>
              <Input placeholder="Agregar" id="password-2fa" size="sm" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              {intento && !password ? <FieldError>Escriba su contraseña actual.</FieldError> : null}
            </Field>
          </div>
        ) : paso === "app" && config ? (
          <div className="grid gap-4">
            <QrApp config={config} />
            <Field variant="outlined" className="gap-1.5" data-invalid={(intento && codigo.length !== 6) || undefined}>
              <FieldLabel htmlFor="codigo-activar">
                Código de 6 dígitos de la app<span data-required-mark="">*</span>
              </FieldLabel>
              <Input placeholder="Agregar" id="codigo-activar" size="sm" inputMode="numeric" className="tabular-nums" value={codigo} onChange={(e) => setCodigo(toDigitsOnly(e.target.value, 6))} />
              {intento && codigo.length !== 6 ? <FieldError>Escriba los 6 dígitos que muestra la app.</FieldError> : null}
            </Field>
          </div>
        ) : codigos ? (
          <CodigosRespaldo codigos={codigos} guardados={guardados} onGuardadosChange={setGuardados} />
        ) : null}

        <DialogFooter>
          {paso === "codigos" ? (
            <Button type="button" size="sm" disabled={!guardados} onClick={terminar}>
              <CheckIcon data-icon="inline-start" />
              Listo
            </Button>
          ) : (
            <>
              {paso === "contrasena" ? (
                <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
              ) : null}
              <Button type="button" variant="outline" color="neutral" size="sm" disabled={pendiente} onClick={onClose}>
                <XIcon data-icon="inline-start" />
                Cancelar
              </Button>
              {paso === "contrasena" ? (
                // Desactivar apaga la verificación: rojo (CLAUDE.md §13).
                <Button type="button" size="sm" color={accion === "DESACTIVAR" ? "destructive" : "primary"} disabled={pendiente || !password} onClick={enviarContrasena}>
                  {pendiente ? (
                    <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                  ) : accion === "DESACTIVAR" ? (
                    <ShieldCheckIcon data-icon="inline-start" />
                  ) : accion === "CODIGOS" ? (
                    <ListNumbersIcon data-icon="inline-start" />
                  ) : (
                    <ArrowRightIcon data-icon="inline-start" />
                  )}
                  {d.boton}
                </Button>
              ) : (
                <Button type="button" size="sm" disabled={pendiente || codigo.length !== 6} onClick={enviarCodigo}>
                  {pendiente ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <CheckIcon data-icon="inline-start" />}
                  Confirmar
                </Button>
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
