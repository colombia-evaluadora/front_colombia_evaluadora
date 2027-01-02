import { useEffect, useState } from "react"
import type { ReactNode } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import logo from "@/assets/icon.svg"
import { PUBLIC_SITE_NAME } from "@/components/public/public-layout"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BallotIcon, CheckIcon, DevicesIcon, XCircleIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { TarjetonPuesto } from "@/features/comunicaciones/procesos/components/puestos/tarjeton-puesto"
import {
  activarEquipo,
  borrarTokenEquipo,
  ErrorEquipo,
  estadoEquipo,
  guardarTokenEquipo,
  leerTokenEquipo,
  votarEnEquipo,
} from "@/features/comunicaciones/procesos/api/equipo-votacion"
import type { ComprobanteEquipo, EstadoEquipo } from "@/features/comunicaciones/procesos/api/equipo-votacion"
import { fechaHoraLocal, formatoCodigoEquipo } from "@/features/comunicaciones/procesos/lib/puestos"

/** Cada cuánto el equipo pregunta si el jurado ya lo habilitó. */
const REFRESCO_MS = 3000
/** Tiempo que se ve el comprobante antes de volver a la espera, sin datos del elector. */
const COMPROBANTE_MS = 8000
const claveEstado = (token: string) => ["puesto-equipo", "estado", token] as const

/**
 * M.4.PUE.8 Equipo de votación del puesto (público, sin sesión ni menú). Se activa una vez con el código
 * del jurado; luego espera (M.4.PUE.4) a que el jurado lo habilite, muestra el tarjetón a pantalla completa,
 * confirma el voto y enseña un comprobante sin la opción elegida. Tras unos segundos vuelve a la espera y
 * no queda nada del elector en pantalla ni en memoria.
 */
export function PuestoEquipoPage() {
  const [token, setToken] = useState<string | null>(() => leerTokenEquipo())
  const [aviso, setAviso] = useState<string | null>(null)

  const desactivar = (mensaje: string) => {
    borrarTokenEquipo()
    setToken(null)
    setAviso(mensaje)
  }

  return token ? (
    <EquipoActivo
      token={token}
      onInactivo={() => desactivar("Este equipo ya no está activo. Pida un código nuevo al jurado de votación.")}
    />
  ) : (
    <Marco>
      <Activar
        aviso={aviso}
        onActivado={(t) => {
          guardarTokenEquipo(t)
          setAviso(null)
          setToken(t)
        }}
      />
    </Marco>
  )
}

function Marco({ equipo, children }: { equipo?: EstadoEquipo; children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="bg-navy text-navy-foreground">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-8">
          <img src={logo} alt="" aria-hidden="true" className="size-8" />
          <span className="text-lg font-extrabold">{PUBLIC_SITE_NAME}</span>
          {equipo && (
            <span className="ml-auto flex min-w-0 items-center gap-2 text-sm">
              <span className="truncate">{[equipo.institucion, equipo.puesto, equipo.lugar].filter(Boolean).join(" · ")}</span>
              <Badge variant="soft" color="neutral">Equipo {equipo.numero}</Badge>
            </span>
          )}
        </div>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8">{children}</main>
    </div>
  )
}

function Activar({ aviso, onActivado }: { aviso: string | null; onActivado: (token: string) => void }) {
  const [codigo, setCodigo] = useState("")
  const activar = useMutation({ mutationFn: activarEquipo })

  return (
    <section aria-labelledby="activar-equipo" className="flex w-full max-w-md flex-col items-center rounded-xl border bg-card p-6 text-center shadow-sm">
      <span className="mb-4 grid size-16 place-items-center rounded-full bg-primary/10 text-primary">
        <DevicesIcon aria-hidden className="size-8" />
      </span>
      <h1 id="activar-equipo" className="text-xl font-semibold">Activar este equipo</h1>
      <p className="mt-1 mb-4 text-sm text-muted-foreground">Pida el código de activación al jurado de votación.</p>
      {aviso && <p className="mb-4 w-full rounded-lg bg-yellow-22 px-3 py-2 text-sm">{aviso}</p>}
      <form
        className="flex w-full flex-col gap-4"
        onSubmit={(ev) => {
          ev.preventDefault()
          if (codigo.length < 9) return
          activar.mutate(codigo, { onSuccess: (r) => onActivado(r.token) })
        }}
      >
        {/* M.4.PUE.8a: el servidor responde «El código no es válido.» sin decir si no existe, venció o ya se usó. */}
        {activar.isError && (
          <div role="alert" className="flex gap-3 rounded-lg border border-red-stroke bg-red-22 p-4 text-left">
            <XCircleIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-red" />
            <div>
              <p className="text-sm font-medium">{getErrorMessage(activar.error)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Pida otro código al jurado de votación.</p>
            </div>
          </div>
        )}
        <Input
          variant="outlined"
          id="codigo-equipo"
          aria-label="Código de activación"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="K7M4-9QTR"
          className="h-14 text-center font-mono text-2xl tracking-[0.3em]"
          value={codigo}
          aria-invalid={activar.isError}
          onChange={(ev) => {
            setCodigo(formatoCodigoEquipo(ev.target.value))
            activar.reset()
          }}
        />
        <Button type="submit" className="w-full" disabled={codigo.length < 9 || activar.isPending}>
          Activar
        </Button>
      </form>
    </section>
  )
}

function EquipoActivo({ token, onInactivo }: { token: string; onInactivo: () => void }) {
  const queryClient = useQueryClient()
  const [comprobante, setComprobante] = useState<ComprobanteEquipo | null>(null)
  const estado = useQuery({
    queryKey: claveEstado(token),
    queryFn: () => estadoEquipo(token),
    refetchInterval: comprobante ? false : REFRESCO_MS,
    refetchIntervalInBackground: true,
    retry: false,
  })
  const votar = useMutation({ mutationFn: (candidato: number | null) => votarEnEquipo(token, candidato) })

  const inactivo = estado.error instanceof ErrorEquipo && estado.error.status === 401
  useEffect(() => {
    if (inactivo) onInactivo()
  }, [inactivo, onInactivo])

  // El comprobante se ve unos segundos y se borra todo lo del elector (incluida la mutación).
  useEffect(() => {
    if (!comprobante) return
    const t = setTimeout(() => {
      setComprobante(null)
      votar.reset()
      queryClient.removeQueries({ queryKey: claveEstado(token) })
    }, COMPROBANTE_MS)
    return () => clearTimeout(t)
    // Solo cuenta desde que aparece el comprobante: `votar` cambia de identidad en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comprobante])

  const e = estado.data
  if (!e) {
    return (
      <Marco>
        {estado.isError && !inactivo ? (
          <ErrorNoticeBanner error={estado.error} action={{ label: "Reintentar", onClick: () => void estado.refetch() }} />
        ) : (
          <Spinner />
        )}
      </Marco>
    )
  }

  if (comprobante) {
    const { fecha, hora } = fechaHoraLocal(comprobante.registradoEn)
    return (
      <Marco equipo={e}>
        <section role="status" className="max-w-lg rounded-xl border bg-card px-6 py-10 text-center">
          <span className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-green text-white">
            <CheckIcon aria-hidden className="size-8" />
          </span>
          {/* M.4.PUE.6: sin puesto, equipo ni la opción elegida. */}
          <h1 className="text-3xl font-bold text-balance">Su voto fue recibido</h1>
          <p className="mt-3 text-muted-foreground">
            {comprobante.eleccion} · participación registrada el {fecha} a las {hora}. Gracias por participar.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">Esta pantalla se cierra sola.</p>
        </section>
      </Marco>
    )
  }

  if (e.estado === "HABILITADO" && e.tarjeton) {
    return (
      <Marco equipo={e}>
        <TarjetonPuesto
          tarjeton={e.tarjeton}
          pendiente={votar.isPending}
          error={votar.isError ? votar.error : null}
          onConfirmar={(candidato) => votar.mutate(candidato, { onSuccess: setComprobante })}
        />
      </Marco>
    )
  }

  return (
    <Marco equipo={e}>
      <section role="status" className="max-w-lg text-center">
        {/* M.4.PUE.4: espera con el nombre de la elección. */}
        <span className="mx-auto mb-4 grid size-20 place-items-center rounded-full bg-primary/10 text-primary">
          <BallotIcon aria-hidden className="size-10" />
        </span>
        <h1 className="text-3xl font-bold text-balance">{e.eleccion || "Espere a que el jurado habilite este equipo"}</h1>
        <p className="mt-3 text-muted-foreground">
          Identifíquese ante el jurado de votación. Cuando lo habiliten, aquí aparecerá su tarjetón.
        </p>
      </section>
    </Marco>
  )
}
