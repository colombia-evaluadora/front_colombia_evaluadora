import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { InfoIcon, WarningIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { CerrarSesionButton } from "@/components/layout/cerrar-sesion-button"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { useAceptarPolitica } from "@/features/politica-datos/api/aceptar-politica"
import {
  SIN_POLITICA_PENDIENTE,
  formatVigenteDesde,
  politicaPendienteQueryOptions,
} from "@/features/politica-datos/api/politica-pendiente"
import { aceptarPoliticaRoute } from "@/router"

const PARA_QUE_ES =
  "Permite que Colombia Evaluadora trate su información y que el establecimiento donde está registrado la vea y la procese."

/** U.5.ACE.1 Aceptar la política de tratamiento de datos antes de entrar. */
export function AceptarPoliticaPage() {
  const { redirectTo } = aceptarPoliticaRoute.useSearch()
  const navigate = useNavigate()
  const { data, isPending } = useQuery(politicaPendienteQueryOptions)
  const politica = data ?? SIN_POLITICA_PENDIENTE
  const aceptar = useAceptarPolitica()
  const [leida, setLeida] = useState(false)

  function continuar() {
    const destino = redirectTo?.startsWith("/app") ? redirectTo : paths.app.root.getHref()
    navigate({ to: destino })
  }

  if (isPending) {
    return (
      <CardContent className="flex justify-center py-10">
        <Spinner />
      </CardContent>
    )
  }

  if (!politica.pendiente) {
    return (
      <>
        <CardHeader className="text-center">
          <CardTitle>No hay una política por aceptar</CardTitle>
          <CardDescription>Ya puede continuar.</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button className="w-full" color="primary" onClick={continuar}>
            Continuar
          </Button>
        </CardFooter>
      </>
    )
  }

  const { primerIngreso, version, resumen } = politica
  const vigente = formatVigenteDesde(politica.vigenteDesde)
  const detalle = [version != null ? `Versión ${version}` : null, vigente ? `vigente desde el ${vigente}` : null]
    .filter(Boolean)
    .join(" · ")

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (!leida || version == null) return
    aceptar.mutate(version, { onSuccess: continuar })
  }

  return (
    <>
      <CardHeader className="text-center">
        <CardTitle>
          {primerIngreso
            ? "Antes de continuar, acepte la política de datos"
            : "Actualizamos la Política de tratamiento de datos"}
        </CardTitle>
        <CardDescription>
          {primerIngreso ? "Acéptela para usar Colombia Evaluadora." : "Léala y acéptela para continuar."}
          {detalle && <span className="block">{detalle}</span>}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form id="form-aceptar-politica" onSubmit={enviar} className="flex flex-col gap-4">
          <Alert variant="info">
            <InfoIcon aria-hidden="true" />
            <AlertTitle>{primerIngreso ? "Para qué es" : "Qué cambió"}</AlertTitle>
            <AlertDescription>{primerIngreso ? PARA_QUE_ES : resumen}</AlertDescription>
          </Alert>
          <a
            href={paths.publico.politicaDatos.getHref()}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary w-fit text-sm font-medium underline-offset-4 hover:underline"
          >
            Leer la política
          </a>
          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={leida} onCheckedChange={(v) => setLeida(v === true)} className="mt-0.5" />
            <span>
              He leído y acepto la Política de tratamiento de datos{version != null ? ` (versión ${version})` : ""}{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </span>
          </label>
          {aceptar.isError && (
            <Alert variant="destructive">
              <WarningIcon aria-hidden="true" />
              <AlertDescription>{getErrorMessage(aceptar.error)}</AlertDescription>
            </Alert>
          )}
        </form>
      </CardContent>
      <CardFooter className="flex flex-col gap-2">
        <Button
          type="submit"
          form="form-aceptar-politica"
          color="primary"
          className="w-full"
          disabled={!leida || version == null || aceptar.isPending}
        >
          {aceptar.isPending && <Spinner data-icon="inline-start" />}
          Aceptar y continuar
        </Button>
        <CerrarSesionButton variant="outline" />
      </CardFooter>
    </>
  )
}
