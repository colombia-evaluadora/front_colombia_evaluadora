import { Suspense, type ComponentType } from "react"
import { lazyRouteComponent } from "@tanstack/react-router"

/** Diálogo que se baja al abrirlo. Lleva su propio Suspense para no ocultar la fila o la barra que lo abre. */
export function dialogoDiferido<M extends Record<string, any>, K extends keyof M & string>(
  importar: () => Promise<M>,
  nombre: K,
): M[K] extends ComponentType<infer P> ? ComponentType<P> : never {
  const Dialogo = lazyRouteComponent(importar, nombre) as ComponentType<any>
  function Diferido(props: any) {
    return (
      <Suspense fallback={null}>
        <Dialogo {...props} />
      </Suspense>
    )
  }
  return Diferido as any
}
