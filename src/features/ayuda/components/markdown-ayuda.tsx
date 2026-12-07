import type { ReactNode } from "react"
import { Link } from "@tanstack/react-router"

import { cn } from "@/lib/utils"
import { slugify } from "@/features/ayuda/lib/manuales"

/**
 * Pinta el markdown de los manuales con elementos de React (nunca HTML crudo): títulos `###`, párrafos, listas
 * `-` y `1.`, notas `>`, **negrita** y enlaces. Es el subconjunto que usan los manuales; lo demás sale como texto.
 */
export function MarkdownAyuda({ texto, className }: { texto: string; className?: string }) {
  return <div className={cn("flex flex-col gap-3 text-sm leading-relaxed", className)}>{bloques(texto)}</div>
}

function bloques(texto: string): ReactNode[] {
  const out: ReactNode[] = []
  const grupos = texto.split(/\n\s*\n/)
  grupos.forEach((g, i) => {
    const lineas = g.split("\n").filter((l) => l.trim())
    if (!lineas.length) return
    const primera = lineas[0]
    if (primera.startsWith("### ")) {
      const titulo = primera.slice(4).trim()
      out.push(
        <h3 key={i} id={slugify(titulo)} className="mt-2 scroll-mt-4 text-base font-semibold text-foreground">
          {titulo}
        </h3>,
      )
      if (lineas.length > 1) out.push(...bloques(lineas.slice(1).join("\n")).map((n, j) => <div key={`${i}-${j}`}>{n}</div>))
      return
    }
    if (lineas.every((l) => /^\s*-\s+/.test(l))) {
      out.push(
        <ul key={i} className="ml-5 flex list-disc flex-col gap-1">
          {lineas.map((l, j) => (
            <li key={j}>{enLinea(l.replace(/^\s*-\s+/, ""))}</li>
          ))}
        </ul>,
      )
      return
    }
    if (lineas.every((l) => /^\s*\d+\.\s+/.test(l))) {
      out.push(
        <ol key={i} className="ml-5 flex list-decimal flex-col gap-1">
          {lineas.map((l, j) => (
            <li key={j}>{enLinea(l.replace(/^\s*\d+\.\s+/, ""))}</li>
          ))}
        </ol>,
      )
      return
    }
    if (lineas.every((l) => l.startsWith(">"))) {
      out.push(
        <div key={i} className="rounded-lg border border-blue-stroke bg-blue-22 px-4 py-3">
          {enLinea(lineas.map((l) => l.replace(/^>\s?/, "")).join(" "))}
        </div>,
      )
      return
    }
    out.push(<p key={i}>{enLinea(lineas.join(" "))}</p>)
  })
  return out
}

/** **negrita** y [texto](url); los enlaces de la app abren con el router. */
function enLinea(texto: string): ReactNode[] {
  const partes = texto.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g)
  return partes.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {p.slice(2, -2)}
        </strong>
      )
    }
    const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(p)
    if (m) {
      return m[2].startsWith("/") ? (
        <Link key={i} to={m[2]} className="text-primary underline-offset-2 hover:underline">
          {m[1]}
        </Link>
      ) : (
        <a key={i} href={m[2]} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-2 hover:underline">
          {m[1]}
        </a>
      )
    }
    return p
  })
}
