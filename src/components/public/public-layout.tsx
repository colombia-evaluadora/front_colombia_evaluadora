import { useState } from "react"
import { Link, Outlet } from "@tanstack/react-router"

import logo from "@/assets/logo.svg"
import { ModeToggle } from "@/components/mode-toggle"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { ListIcon, SignInIcon, XIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { cn } from "@/lib/utils"

/** Nombre del sitio público (Guía UX §17: identidad provisional). */
export const PUBLIC_SITE_NAME = "Colombia Evaluadora"

const NAV_LINKS = [
  { to: paths.publico.inscribir.getHref(), label: "Inscribir" },
  { to: paths.publico.consultarInscripcion.getHref(), label: "Consultar inscripción" },
  { to: paths.publico.verificar.getHref(), label: "Verificar documento" },
] as const

/**
 * Marco de las páginas públicas (Guía UX §22, U.1.INI.1): cabecera del sitio,
 * sin menú lateral ni cabecera de la app, y el pie con la Ley 1581.
 */
export function PublicLayout() {
  return (
    <div className="bg-background flex min-h-svh flex-col">
      <PublicHeader />
      <main className="flex flex-1 flex-col">
        <div className="bg-background sticky top-16 z-30 mx-auto w-full max-w-7xl px-4 sm:px-8 has-[>*:not(:empty)]:py-3 print:hidden">
          <NoticeOutlet />
        </div>
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  )
}

export function PublicHeader() {
  const [open, setOpen] = useState(false)

  return (
    <header className="bg-background/80 supports-[backdrop-filter]:bg-background/70 sticky top-0 z-40 border-b border-border/60 backdrop-blur-xl print:hidden">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-8">
        <Link to={paths.home.getHref()} className="flex items-center gap-2 font-extrabold">
          <img src={logo} alt={PUBLIC_SITE_NAME} width={1500} height={413} className="h-10 w-auto object-contain object-left" />
        </Link>

        <nav aria-label="Sitio público" className="ml-auto hidden shrink-0 items-center gap-4 whitespace-nowrap md:flex lg:gap-8">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-foreground/80 hover:text-foreground text-sm transition-colors"
              activeProps={{ className: "text-foreground! font-semibold" }}
            >
              {link.label}
            </Link>
          ))}
          <LoginButton />
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <ModeToggle appearance="ghost" />
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-expanded={open}
            aria-controls="menu-publico"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <XIcon /> : <ListIcon />}
          </Button>
        </div>
      </div>

      {open && (
        <nav id="menu-publico" aria-label="Sitio público" className="flex flex-col gap-1 px-4 pb-4 md:hidden">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setOpen(false)}
              className="hover:bg-muted rounded-md px-2 py-2 text-sm"
              activeProps={{ className: "font-semibold bg-muted" }}
            >
              {link.label}
            </Link>
          ))}
          <LoginButton className="mt-2 self-start" />
        </nav>
      )}
    </header>
  )
}

function LoginButton({ className }: { className?: string }) {
  return (
    <Link
      to={paths.auth.login.getHref()}
      className={cn(
        "bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 items-center gap-2 rounded-full px-4 whitespace-nowrap text-sm font-medium transition-colors",
        className,
      )}
    >
      <SignInIcon className="size-5" aria-hidden="true" />
      Iniciar sesión
    </Link>
  )
}

export function PublicFooter() {
  return (
    <footer className="bg-card text-muted-foreground border-t print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="flex flex-wrap gap-x-5 gap-y-1">
          <span>Tratamos sus datos conforme a la Ley 1581 de 2012.</span>
          <Link to={paths.publico.politicaDatos.path} className="text-primary hover:underline">
            Política de tratamiento de datos
          </Link>
          <Link to={paths.publico.ayuda.path} className="text-primary hover:underline">
            Ayuda
          </Link>
        </p>
        <p>Plataforma {PUBLIC_SITE_NAME} · Solinces</p>
      </div>
    </footer>
  )
}
