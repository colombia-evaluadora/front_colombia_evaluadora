import { useEffect, useState } from "react"

const MODALES = ["dialog", "alert-dialog", "sheet"].map((m) => `[data-slot="${m}-content"][data-open]`).join(",")

/** Detrás del velo el banner no se ve: con un modal abierto, el aviso va dentro de él, bajo su título. */
export function useAnfitrionEnModal(noticeId: number | undefined): HTMLElement | null {
  const [anfitrion, setAnfitrion] = useState<HTMLElement | null>(null)

  useEffect(() => {
    const modal = noticeId == null ? undefined : [...document.querySelectorAll<HTMLElement>(MODALES)].at(-1)
    if (!modal) return
    const el = document.createElement("div")
    const titulo = modal.querySelector('[data-slot$="-header"]')
    if (titulo) titulo.after(el)
    else modal.prepend(el)
    setAnfitrion(el)
    const alCerrar = new MutationObserver(() => {
      if (!modal.hasAttribute("data-open")) setAnfitrion(null)
    })
    alCerrar.observe(modal, { attributes: true, attributeFilter: ["data-open"] })
    return () => {
      alCerrar.disconnect()
      el.remove()
      setAnfitrion(null)
    }
  }, [noticeId])

  return anfitrion
}
