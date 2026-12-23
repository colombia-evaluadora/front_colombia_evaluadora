import { useState } from "react"

import {
  ArrowsLeftRightIcon,
  CloudOffIcon,
  CloudSyncIcon,
  DevicesIcon,
  LifebuoyIcon,
  SignOutIcon,
  TrashIcon,
  UserCircleIcon,
  XIcon,
} from "@/components/ui/icons"
import { PrepareOfflineDialog } from "@/components/offline/prepare-offline-dialog"
import { Link, useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { paths } from "@/config/paths"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useUser, useLogout } from "@/lib/auth"
import { logoutKeepsDeviceData } from "@/lib/offline/device-policy"
import { outboxStore } from "@/lib/offline/outbox/store"
import { getDeviceMode } from "@/lib/offline/query-persister"
import { LogoutDeviceDialog } from "@/features/offline/components/logout-device-dialog"
import { LogoutPendingDialog } from "@/features/offline/components/logout-pending-dialog"
import { WipeDeviceDataDialog } from "@/features/offline/components/wipe-device-data-dialog"
import { lineaPerfil, partirLineaPerfil, perfilesDeRoles, usePerfilActivo } from "@/features/navigation/lib/perfil"
import { DialogCambiarPerfil } from "@/features/navigation/components/dialog-cambiar-perfil"
import { MenuApariencia } from "@/features/navigation/components/menu-apariencia"
import { useMiCuentaQuery } from "@/features/cuenta/api/mi-cuenta"

export function NavUser() {
  const navigate = useNavigate()
  const { data: user, isPending } = useUser()
  const [menuAbierto, setMenuAbierto] = useState(false)
  // Mi cuenta solo se pide al abrir el menú; comparte caché con la página Mi cuenta.
  const cuenta = useMiCuentaQuery({ enabled: menuAbierto && !!user })
  const [prepareOpen, setPrepareOpen] = useState(false)
  const [perfilOpen, setPerfilOpen] = useState(false)
  const [confirmarSalirOpen, setConfirmarSalirOpen] = useState(false)
  const [logoutPendingOpen, setLogoutPendingOpen] = useState(false)
  // App instalada (D-12): cerrar sesión conserva y bloquea; borrar es aparte.
  const [logoutDeviceOpen, setLogoutDeviceOpen] = useState(false)
  const [wipeOpen, setWipeOpen] = useState(false)
  const perfilElegido = usePerfilActivo()
  const personal = getDeviceMode() === "personal"
  const logoutMutation = useLogout({
    mutationConfig: {
      onSuccess: () => {
        toast.success("Sesión cerrada.")
        navigate({ to: paths.auth.login.path })
      },
    },
  })

  // App instalada: se conserva todo y se bloquea (D-12). En el navegador, con
  // cambios sin sincronizar se pregunta (§7.8).
  function cerrarSesion() {
    if (logoutKeepsDeviceData(getDeviceMode())) setLogoutDeviceOpen(true)
    else if (outboxStore.getSummary().total > 0) setLogoutPendingOpen(true)
    else logoutMutation.mutate(undefined)
  }

  if (isPending) {
    return <Skeleton className="size-10 rounded-full" />
  }

  if (!user) {
    return (
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label="Cuenta"
                    className="flex size-8 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                }
              />
            }
          >
            <Avatar className="rounded-lg">
              <AvatarFallback className="rounded-lg">?</AvatarFallback>
            </Avatar>
          </TooltipTrigger>
          <TooltipContent>Cuenta</TooltipContent>
        </Tooltip>
      </DropdownMenu>
    )
  }

  const perfiles = perfilesDeRoles(user.roles)
  const perfilActual = perfilElegido ?? (perfiles.length === 1 ? perfiles[0] : null)

  return (
    <DropdownMenu open={menuAbierto} onOpenChange={setMenuAbierto}>
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label="Cuenta de usuario"
                  className="flex items-center gap-2 rounded-full p-0 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              }
            />
          }
        >
          <Avatar className="size-10 rounded-full">
            <AvatarFallback className="rounded-full">{user.initials}</AvatarFallback>
          </Avatar>
        </TooltipTrigger>
        <TooltipContent>{user.name}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" side="bottom" className="min-w-56 max-w-80">
        <DropdownMenuGroup>
          {/* P.11: nombre y perfil con que se entró, sin mayúsculas: «Funcionario · IE Central» y debajo «(cargo)». */}
          <DropdownMenuLabel className="p-0 font-normal tracking-normal normal-case">
            <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
              <Avatar className="size-10 rounded-full">
                <AvatarFallback className="rounded-full">{user.initials}</AvatarFallback>
              </Avatar>
              <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
                <span className="text-foreground font-medium break-words">{user.name}</span>
                {perfilActual &&
                  partirLineaPerfil(lineaPerfil(perfilActual, cuenta.data?.perfiles)).map((linea) => (
                    <span key={linea} className="text-muted-foreground text-xs break-words">
                      {linea}
                    </span>
                  ))}
              </div>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem render={<Link to={paths.app.miCuenta.getHref()} />}>
            <UserCircleIcon data-icon="inline-start" />
            Mi cuenta
          </DropdownMenuItem>
          {/* S.8.AYU.1: después de Mi cuenta, para todo usuario con sesión. */}
          <DropdownMenuItem render={<Link to={paths.app.ayuda.getHref()} />}>
            <LifebuoyIcon data-icon="inline-start" />
            Ayuda
          </DropdownMenuItem>
          {perfiles.length > 1 && (
            <DropdownMenuItem onClick={() => setPerfilOpen(true)}>
              <ArrowsLeftRightIcon data-icon="inline-start" />
              Cambiar de perfil
            </DropdownMenuItem>
          )}
          <MenuApariencia />
          <DropdownMenuItem onClick={() => setPrepareOpen(true)}>
            <CloudOffIcon data-icon="inline-start" />
            Preparar para usar sin conexión
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link to={paths.app.sincronizar.getHref()} />}>
            <CloudSyncIcon data-icon="inline-start" />
            Sincronizar ahora
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link to={paths.app.misDispositivos.getHref()} />}>
            <DevicesIcon data-icon="inline-start" />
            Mis dispositivos
          </DropdownMenuItem>
          {personal && (
            <DropdownMenuItem onClick={() => setWipeOpen(true)}>
              <TrashIcon data-icon="inline-start" />
              Borrar los datos de este equipo…
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={logoutMutation.isPending} onClick={() => setConfirmarSalirOpen(true)}>
            <SignOutIcon data-icon="inline-start" />
            Cerrar sesión
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
      <PrepareOfflineDialog open={prepareOpen} onOpenChange={setPrepareOpen} />
      <DialogCambiarPerfil
        open={perfilOpen}
        onOpenChange={setPerfilOpen}
        email={user.email}
        perfiles={perfiles}
        perfilActual={perfilActual}
        perfilesCuenta={cuenta.data?.perfiles}
      />
      <AlertDialog open={confirmarSalirOpen} onOpenChange={setConfirmarSalirOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cerrar sesión?</AlertDialogTitle>
            <AlertDialogDescription>
              Se cerrará la sesión en este equipo. Lo que no haya guardado se perderá. Sus sesiones en otros equipos
              siguen abiertas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline" color="neutral">
              <XIcon data-icon="inline-start" />
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              color="primary"
              onClick={() => {
                setConfirmarSalirOpen(false)
                cerrarSesion()
              }}
            >
              <SignOutIcon data-icon="inline-start" />
              Cerrar sesión
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <LogoutPendingDialog
        open={logoutPendingOpen}
        onOpenChange={setLogoutPendingOpen}
        onLogout={() => {
          setLogoutPendingOpen(false)
          logoutMutation.mutate(undefined)
        }}
      />
      <LogoutDeviceDialog
        open={logoutDeviceOpen}
        onOpenChange={setLogoutDeviceOpen}
        onLogout={() => {
          setLogoutDeviceOpen(false)
          logoutMutation.mutate({ keepDeviceData: true })
        }}
        onWipe={() => {
          setLogoutDeviceOpen(false)
          setWipeOpen(true)
        }}
      />
      <WipeDeviceDataDialog
        open={wipeOpen}
        onOpenChange={setWipeOpen}
        onWiped={() => {
          setWipeOpen(false)
          logoutMutation.mutate({ keepDeviceData: false })
        }}
      />
    </DropdownMenu>
  )
}