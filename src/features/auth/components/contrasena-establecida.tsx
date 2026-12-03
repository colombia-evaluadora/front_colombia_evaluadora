import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowRightIcon, CheckCircleIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"

/**
 * U.6.ESC.3 · Establecer contraseña — contraseña establecida: confirmación con su propia pantalla (antes era un aviso
 * flotante y la vuelta inmediata al login, que pasaba desapercibido). La usan recuperar la contraseña y activar la cuenta.
 */
export function ContrasenaEstablecida({ descripcion }: { descripcion: string }) {
  return (
    <>
      <CardHeader className="text-center">
        <div className="bg-green-22 mx-auto flex size-14 items-center justify-center rounded-full">
          <CheckCircleIcon className="text-green size-7" aria-hidden="true" />
        </div>
        <CardTitle role="status">Contraseña establecida</CardTitle>
        <CardDescription>{descripcion}</CardDescription>
      </CardHeader>
      <CardFooter>
        <Button render={<Link to={paths.auth.login.path} />} nativeButton={false} color="primary" className="w-full">
          Iniciar sesión
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      </CardFooter>
    </>
  )
}
