import { Link, Outlet, useLocation } from "@tanstack/react-router"

import loginBg from "@/assets/login.png"
import logo from "@/assets/logo.svg"
import { PublicFooter, PublicHeader } from "@/components/public/public-layout"
import { PublicBreadcrumb } from "@/components/public/public-page"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { Card } from "@/components/ui/card"
import { paths } from "@/config/paths"

const RUTAS_CONTRASENA: string[] = [
  paths.auth.forgotPassword.path,
  paths.auth.checkEmail.path,
  paths.auth.restorePassword.path,
  paths.auth.activate.path,
]

export function AuthLayout() {
  const pathname = useLocation({ select: (l) => l.pathname.replace(/\/$/, "") })

  return (
    <div className="flex min-h-svh flex-col">
      <PublicHeader />
      <main className="relative bg-navy/5 flex flex-1 flex-col overflow-hidden p-4">
        <div className="absolute bottom-0 right-0 z-0 h-1/2 w-full overflow-hidden bg-navy">
          <img
            src={loginBg}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover opacity-10"
          />
        </div>
        <PublicBreadcrumb
          items={[RUTAS_CONTRASENA.includes(pathname) ? "Contraseña" : "Iniciar sesión"]}
          className="relative z-10 mx-auto w-full max-w-7xl sm:px-4 xl:px-8"
        />
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-8 px-4 py-6">
          <Link to={paths.home.getHref()}>
            <img
              src={logo}
              alt="Colombia Evaluadora"
              width={1500}
              height={413}
              className="h-15 w-auto sm:h-20"
            />
          </Link>

          <NoticeOutlet className="w-full max-w-lg" />

          <Card className="w-full max-w-lg gap-4">
            <Outlet />
          </Card>

          <p className="text-navy-foreground text-center">
            Versión 4.2.1 <span aria-hidden="true">|</span> © 2024 Colombia Evaluadora ETC{" "}
            <span aria-hidden="true">|</span> Todos los derechos reservados.
          </p>
        </div>
      </main>
      <PublicFooter />
    </div>
  )
}
