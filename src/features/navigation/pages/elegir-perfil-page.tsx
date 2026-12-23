import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { paths } from "@/config/paths"
import { useUser } from "@/lib/auth"
import { useMiCuentaQuery } from "@/features/cuenta/api/mi-cuenta"
import { cambiarPerfil } from "@/features/navigation/api/mutations/cambiar-perfil"
import { SelectorPerfiles } from "@/features/navigation/components/selector-perfiles"
import { getUltimoPerfil, perfilesDeRoles, type Perfil } from "@/features/navigation/lib/perfil"
import { elegirPerfilRoute } from "@/router"

/** U.5.PER.1 Iniciar sesión — elegir perfil. */
const NUMEROS: Record<number, string> = { 2: "dos", 3: "tres", 4: "cuatro", 5: "cinco" }

export function ElegirPerfilPage() {
  const { redirectTo } = elegirPerfilRoute.useSearch()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [cambiando, setCambiando] = useState(false)
  const { data: user, isPending } = useUser()
  const cuenta = useMiCuentaQuery({ enabled: !!user })

  if (isPending || !user) {
    return (
      <CardContent className="flex justify-center py-10">
        <Spinner />
      </CardContent>
    )
  }

  const email = user.email
  const perfiles = perfilesDeRoles(user.roles)
  const ultimo = getUltimoPerfil(email)

  async function elegir(perfil: Perfil) {
    // Solo rutas internas: un redirectTo externo no se sigue.
    const destino = redirectTo?.startsWith("/app") ? redirectTo : paths.app.root.getHref()
    setCambiando(true)
    await cambiarPerfil(queryClient, email, perfil, () => navigate({ to: destino }))
    setCambiando(false)
  }

  return (
    <>
      <CardHeader className="text-center">
        <CardTitle>¿Con qué perfil desea entrar?</CardTitle>
        <CardDescription>
          {user.name ? `${user.name}, su` : "Su"} cuenta tiene {NUMEROS[perfiles.length] ?? perfiles.length} perfiles.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <SelectorPerfiles
          perfiles={perfiles}
          marcado={ultimo}
          etiquetaMarcado="Último usado"
          perfilesCuenta={cuenta.data?.perfiles}
          ocupado={cambiando}
          onElegir={elegir}
        />
        <p className="text-muted-foreground text-xs">
          Puede cambiar de perfil en cualquier momento desde el menú del usuario, en la cabecera.
        </p>
      </CardContent>
    </>
  )
}
