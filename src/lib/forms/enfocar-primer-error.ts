/**
 * Guardar con errores (Guía UX 4.4, patrón P.2): lleva el foco al primer campo inválido. Espera un cuadro para que
 * los campos ya pinten `aria-invalid`; busca primero dentro del diálogo abierto (si lo hay) y, si no, en la página.
 * `abrirSeccion` deja que el formulario despliegue el acordeón que contiene el campo antes de enfocarlo.
 */
export function enfocarPrimerError(opciones: { id?: string; abrirSeccion?: (id: string) => void } = {}) {
  requestAnimationFrame(() => {
    const raiz: ParentNode = document.querySelector("[role=dialog][data-open], [role=alertdialog][data-open]") ?? document
    const campo = opciones.id
      ? document.getElementById(opciones.id)
      : raiz.querySelector<HTMLElement>("[aria-invalid=true]")
    if (!campo) return
    if (campo.id) opciones.abrirSeccion?.(campo.id)
    requestAnimationFrame(() => {
      campo.scrollIntoView({ block: "center" })
      campo.focus()
    })
  })
}
