import { useState, type ReactNode } from "react"

import { FichaDatos } from "@/components/ficha-datos"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { SeccionPlegable } from "@/components/seccion-plegable"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { EnvelopeIcon, FloppyDiskIcon, LockIcon, PaperPlaneTiltIcon, PencilIcon, ShieldCheckIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useUser } from "@/lib/auth"
import { toDigitsOnly, toEmailInput } from "@/lib/text-input"

import { useAutorizacionesPendientesQuery, useAutorizarDatos } from "@/features/autorizacion-datos/api/autorizaciones"
import { DialogAutorizarDatos } from "@/features/autorizacion-datos/components/dialog-autorizar-datos"
import { listarNombres, mensajeAutorizados, pendientesDe } from "@/features/autorizacion-datos/lib/autorizaciones"
import { useSolicitarCambioCorreo } from "@/features/cuenta/api/cambio-correo"
import { miCuentaKeys, useGuardarContacto, useMiCuentaQuery, type ContactoCuenta, type MiCuenta } from "@/features/cuenta/api/mi-cuenta"
import { Aviso } from "@/features/coverage/matricula/components/dialogs/acciones/compartido"
import { PERFIL_LABEL, perfilesDeRoles } from "@/features/navigation/lib/perfil"
import { useQueryClient } from "@tanstack/react-query"

const TELEFONO_MAX = 15
const TELEFONO_VALIDO = /^\+?\d{7,15}$/

/** Solo dígitos, con «+» al inicio si es internacional (Regla 37). */
function aTelefono(texto: string) {
  return (texto.trimStart().startsWith("+") ? "+" : "") + toDigitsOnly(texto, TELEFONO_MAX)
}

const DIRECCION_MAX = 150
const DESCRIPCION_FUNCIONARIO =
  "Marque los establecimientos que lo agregaron como funcionario y pueden consultar sus datos personales (Ley 1581 de 2012)."

/** «06/11/2026 09:12» */
function fechaHora(iso: string) {
  const [f, h = ""] = iso.split("T")
  const [a, m, d] = f.split("-")
  return `${d}/${m}/${a}${h ? ` ${h.slice(0, 5)}` : ""}`
}

/**
 * Mi cuenta › Mis datos (S.8.CTA.1, W.18.DAT.1): datos de la cuenta con Cambiar correo (en diálogo, W.18.COR.1) y
 * el correo pendiente de confirmar (W.18.DAT.2a); para el funcionario, el aviso de autorización pendiente
 * (S.8.CTA.1c–1e), sus datos de contacto (S.8.CTA.1f–1g) y las autorizaciones que dio.
 */
export function MisDatos() {
  const { data: user } = useUser()
  const cuenta = useMiCuentaQuery()
  // Si el servicio de la cuenta no responde, lo del token: nombre, correo y perfiles.
  const c: MiCuenta = cuenta.data ?? {
    nombre: user?.name ?? "",
    documento: null,
    perfiles: perfilesDeRoles(user?.roles).map((p) => PERFIL_LABEL[p]),
    correo: user?.email ?? "",
    correoPendiente: null,
    contacto: null,
    autorizaciones: [],
  }
  const [cambiarCorreo, setCambiarCorreo] = useState(false)
  const sinAcordeon = !c.contacto && c.autorizaciones.length === 0

  return (
    <div className="flex flex-col gap-4">
      <AvisoAutorizacionFuncionario />

      <SeccionPlegable
        variante="tarjeta"
        titulo={<TituloConAyuda titulo="Datos de la cuenta" ayuda="Los datos con los que ingresa. Solo se consultan aquí." />}
        // Sin datos de contacto ni autorizaciones es el único bloque: sin acordeón (CLAUDE.md §13).
        sinAcordeon={sinAcordeon}
      >
        <div className="flex flex-col gap-4">
          {sinAcordeon ? (
            <div className="flex items-center gap-4">
              <h2 className="text-base font-semibold">
                <TituloConAyuda titulo="Datos de la cuenta" ayuda="Los datos con los que ingresa. Solo se consultan aquí." />
              </h2>
              <span aria-hidden className="h-px flex-1 bg-border" />
            </div>
          ) : null}
          <dl className="grid gap-4 sm:grid-cols-3">
            <DatoCuenta etiqueta="Nombre">{c.nombre || "—"}</DatoCuenta>
            <DatoCuenta etiqueta="Documento">{c.documento || "—"}</DatoCuenta>
            <DatoCuenta etiqueta="Perfiles">
              {c.perfiles.length ? (
                <span className="flex flex-wrap gap-1.5">
                  {c.perfiles.map((p) => (
                    <Badge key={p} variant="soft" color="neutral" className="h-auto whitespace-normal text-foreground">
                      <span data-sin-punto>{p}</span>
                    </Badge>
                  ))}
                </span>
              ) : (
                "—"
              )}
            </DatoCuenta>
          </dl>
          <dl className="flex flex-wrap gap-x-8 gap-y-4">
            <DatoCuenta etiqueta="Correo">
              <span className="flex flex-wrap items-center gap-3">
                {c.correo || "—"}
                <Button type="button" variant="outline" color="neutral" size="sm" onClick={() => setCambiarCorreo(true)}>
                  <EnvelopeIcon data-icon="inline-start" />
                  Cambiar correo
                </Button>
              </span>
            </DatoCuenta>
            {c.correoPendiente ? (
              <DatoCuenta etiqueta="Correo pendiente de confirmar">
                <span className="flex flex-wrap items-center gap-2">
                  {c.correoPendiente}
                  <Badge variant="soft" color="warning">
                    Sin confirmar
                  </Badge>
                </span>
              </DatoCuenta>
            ) : null}
          </dl>
        </div>
      </SeccionPlegable>

      {c.contacto ? <DatosContacto contacto={c.contacto} /> : null}

      {c.autorizaciones.length ? (
        <SeccionPlegable variante="tarjeta" titulo="Autorizaciones de establecimientos" defaultAbierto={false}>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Establecimiento</TableHead>
                <TableHead>Autorizó el</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {c.autorizaciones.map((a) => (
                <TableRow key={a.establecimiento}>
                  <TableCell>{a.establecimiento}</TableCell>
                  <TableCell className="tabular-nums">{fechaHora(a.autorizoEl)}</TableCell>
                  <TableCell>
                    <Badge variant="soft" color="success">
                      Autorizada
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </SeccionPlegable>
      ) : null}

      {cambiarCorreo ? <DialogCambiarCorreo correoActual={c.correo} onClose={() => setCambiarCorreo(false)} /> : null}
    </div>
  )
}

function DatoCuenta({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
      <dd className="text-sm [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

/** S.8.CTA.1c: un establecimiento que agregó al usuario como funcionario le pide autorización (opcional). */
function AvisoAutorizacionFuncionario() {
  const { notify } = useNotify()
  const queryClient = useQueryClient()
  const { data } = useAutorizacionesPendientesQuery()
  const autorizarMut = useAutorizarDatos()
  const [abierto, setAbierto] = useState(false)
  const pendiente = data?.find((p) => p.tipo === "FUNCIONARIO")
  const faltan = pendiente ? pendientesDe(pendiente.establecimientos) : []
  if (!pendiente || faltan.length === 0) return null
  const nombres = listarNombres(faltan.map((e) => e.establecimiento))

  async function autorizar(ids: number[]) {
    if (!pendiente) return
    const despues = await autorizarMut.mutateAsync({ pendiente, establecimientos: ids })
    // S.8.CTA.1e: «Autorización registrada: IE San José ya puede consultar su información.»
    notify(`Autorización registrada: ${mensajeAutorizados(pendiente.establecimientos, despues, ids)}`, { variant: "success" })
    queryClient.invalidateQueries({ queryKey: miCuentaKeys.all })
    setAbierto(false)
  }

  return (
    <>
      <Aviso tono="info" titulo={`${nombres} le ${faltan.length === 1 ? "pide" : "piden"} autorización para consultar su información.`}>
        <span className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span>
            Lo agregaron como funcionario. Sin su autorización, el establecimiento no ve sus datos de contacto. Es opcional y
            puede autorizar cuando quiera.
          </span>
          <Button type="button" variant="outline" color="neutral" size="sm" className="shrink-0" onClick={() => setAbierto(true)}>
            <ShieldCheckIcon data-icon="inline-start" />
            Autorizar ahora
          </Button>
        </span>
      </Aviso>
      <DialogAutorizarDatos
        establecimientos={abierto ? pendiente.establecimientos : null}
        onOpenChange={(open) => !open && setAbierto(false)}
        onAutorizar={autorizar}
        descripcion={DESCRIPCION_FUNCIONARIO}
      />
    </>
  )
}

/** S.8.CTA.1f–1g: datos de contacto del funcionario, en solo lectura con «Editar»; al editar, Cancelar y Guardar. */
function DatosContacto({ contacto }: { contacto: ContactoCuenta }) {
  const { notify } = useNotify()
  const guardar = useGuardarContacto()
  const [editando, setEditando] = useState(false)
  const [abierto, setAbierto] = useState(false)
  const [telefono, setTelefono] = useState(contacto.telefono ?? "")
  const [direccion, setDireccion] = useState(contacto.direccion ?? "")
  const [intento, setIntento] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const hayCambios = telefono !== (contacto.telefono ?? "") || direccion !== (contacto.direccion ?? "")
  const errorTelefono = telefono && !TELEFONO_VALIDO.test(telefono) ? "Entre 7 y 15 dígitos, con + al inicio si es internacional." : undefined
  const direccionLimpia = direccion.trim()
  const errorDireccion =
    contacto.conDireccion && direccionLimpia && direccionLimpia.length < 8 ? "Al menos 8 caracteres." : undefined

  function salir() {
    setTelefono(contacto.telefono ?? "")
    setDireccion(contacto.direccion ?? "")
    setIntento(false)
    setError(null)
    setEditando(false)
  }
  function onGuardar() {
    setIntento(true)
    setError(null)
    if (errorTelefono || errorDireccion) return
    guardar.mutate(
      { telefono, direccion: direccionLimpia },
      {
        onSuccess: () => {
          notify("Se guardaron sus datos de contacto.", { variant: "success" })
          setIntento(false)
          setEditando(false)
        },
        onError: setError,
      },
    )
  }

  return (
    <SeccionPlegable
      variante="tarjeta"
      titulo="Datos de contacto"
      abierto={abierto || editando}
      onAlternar={() => !editando && setAbierto((a) => !a)}
      accion={
        editando ? (
          <div className="flex gap-2">
            {/* Sin cambios: Cerrar sale de la edición; con cambios, Cancelar la deshace (CLAUDE.md §13). */}
            <Button type="button" variant="outline" color="neutral" size="sm" disabled={guardar.isPending} onClick={salir}>
              <XIcon data-icon="inline-start" />
              {hayCambios ? "Cancelar" : "Cerrar"}
            </Button>
            <Button type="button" size="sm" disabled={!hayCambios || guardar.isPending} onClick={onGuardar}>
              {guardar.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <FloppyDiskIcon data-icon="inline-start" />}
              Guardar
            </Button>
          </div>
        ) : (
          <Button type="button" variant="outline" color="neutral" size="sm" onClick={() => setEditando(true)}>
            <PencilIcon data-icon="inline-start" />
            Editar
          </Button>
        )
      }
    >
      {editando ? (
        <div className="flex flex-col gap-4">
          <ErrorNoticeBanner error={error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field variant="outlined" className="gap-1.5" data-invalid={Boolean(intento && errorTelefono) || undefined}>
              <FieldLabel htmlFor="contacto-telefono">Teléfono</FieldLabel>
              <Input placeholder="Agregar"
                kind="telefono"
                id="contacto-telefono"
                size="sm"
                inputMode="tel"
                className="tabular-nums"
                value={telefono}
                onChange={(e) => setTelefono(aTelefono(e.target.value))}
              />
              {intento && errorTelefono ? <FieldError>{errorTelefono}</FieldError> : null}
            </Field>
            {contacto.conDireccion ? (
            <Field variant="outlined" className="gap-1.5" data-invalid={Boolean(intento && errorDireccion) || undefined}>
              <FieldLabel htmlFor="contacto-direccion">Dirección</FieldLabel>
              <Input placeholder="Agregar" kind="direccion" id="contacto-direccion" size="sm" maxLength={DIRECCION_MAX} value={direccion} onChange={(e) => setDireccion(e.target.value)} />
              {intento && errorDireccion ? <FieldError>{errorDireccion}</FieldError> : null}
              <CharacterCounter value={direccion} max={DIRECCION_MAX} className="self-end" />
            </Field>
            ) : null}
          </div>
        </div>
      ) : (
        <FichaDatos
          datos={[
            { etiqueta: "Teléfono", valor: contacto.telefono || "—" },
            ...(contacto.conDireccion ? [{ etiqueta: "Dirección", valor: contacto.direccion || "—" }] : []),
          ]}
        />
      )}
    </SeccionPlegable>
  )
}

/** W.18.COR.1: el enlace va al correo nuevo (24 h); el actual sigue vigente hasta que lo abra. */
function DialogCambiarCorreo({ correoActual, onClose }: { correoActual: string; onClose: () => void }) {
  const { notify } = useNotify()
  const queryClient = useQueryClient()
  const solicitar = useSolicitarCambioCorreo()
  const [correo, setCorreo] = useState("")
  const [password, setPassword] = useState("")
  const [intento, setIntento] = useState(false)
  const errores = {
    correo: !correo.trim()
      ? "Escriba el correo nuevo."
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())
        ? "Escriba un correo válido."
        : correo.trim().toLowerCase() === correoActual.toLowerCase()
          ? "Es el mismo correo actual."
          : undefined,
    password: !password ? "Escriba su contraseña actual." : undefined,
  }
  const ver = (k: keyof typeof errores) => (intento ? errores[k] : undefined)
  const hayCambios = Boolean(correo || password)

  function enviar() {
    setIntento(true)
    if (errores.correo || errores.password) return
    solicitar.mutate(
      { correoNuevo: toEmailInput(correo.trim()), password },
      {
        onSuccess: (r) => {
          notify(`Le enviamos el enlace a ${r.maskedEmail}. Ábralo en las próximas 24 horas para terminar el cambio.`, { variant: "success" })
          queryClient.invalidateQueries({ queryKey: miCuentaKeys.all })
          onClose()
        },
      },
    )
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !solicitar.isPending && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cambiar correo</DialogTitle>
          <DialogDescription>
            Le enviaremos un enlace a ese correo, válido por 24 horas. Su correo actual seguirá vigente hasta que lo abra.
          </DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={solicitar.error} />
        <div className="grid gap-4">
          <Field variant="outlined" className="gap-1.5">
            <FieldLabel htmlFor="correo-actual">Correo actual</FieldLabel>
            <div className="relative">
              <Input placeholder="Agregar" id="correo-actual" size="sm" value={correoActual} disabled readOnly className="pr-9" />
              <LockIcon aria-hidden className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </Field>
          <Field variant="outlined" className="gap-1.5" data-invalid={Boolean(ver("correo")) || undefined}>
            <FieldLabel htmlFor="correo-nuevo">
              Correo nuevo<span data-required-mark="">*</span>
            </FieldLabel>
            <Input placeholder="Agregar"
              kind="correo"
              id="correo-nuevo"
              size="sm"
              type="email"
              autoComplete="email"
              value={correo}
              aria-invalid={Boolean(ver("correo")) || undefined}
              onChange={(e) => setCorreo(toEmailInput(e.target.value))}
            />
            {ver("correo") ? <FieldError>{ver("correo")}</FieldError> : null}
          </Field>
          <Field variant="outlined" className="gap-1.5" data-invalid={Boolean(ver("password")) || undefined}>
            <FieldLabel htmlFor="correo-password">
              Contraseña actual<span data-required-mark="">*</span>
            </FieldLabel>
            <Input placeholder="Agregar"
              id="correo-password"
              size="sm"
              type="password"
              autoComplete="current-password"
              value={password}
              aria-invalid={Boolean(ver("password")) || undefined}
              onChange={(e) => setPassword(e.target.value)}
            />
            {ver("password") ? <FieldError>{ver("password")}</FieldError> : <FieldDescription>La pedimos para confirmar que es usted.</FieldDescription>}
          </Field>
        </div>
        <DialogFooter>
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <Button
            type="button"
            variant="outline"
            color="neutral"
            size="sm"
            disabled={solicitar.isPending}
            onClick={() => {
              if (!hayCambios) return onClose()
              setCorreo("")
              setPassword("")
              setIntento(false)
            }}
          >
            <XIcon data-icon="inline-start" />
            {hayCambios ? "Cancelar" : "Cerrar"}
          </Button>
          <Button type="button" size="sm" disabled={!hayCambios || solicitar.isPending} onClick={enviar}>
            {solicitar.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <PaperPlaneTiltIcon data-icon="inline-start" />}
            Enviar enlace
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
