import { Fragment } from "react"

/** Permite el salto de línea antes de la arroba y de los puntos del usuario: un correo largo sacaba de la vista «Estado». */
export function CorreoPartible({ valor }: { valor: string | null }) {
  return (
    <span>
      {(valor ?? "—").split(/(?=@|\.[^@]*@)/).map((parte, i) => (
        <Fragment key={i}>
          {i > 0 && <wbr />}
          {parte}
        </Fragment>
      ))}
    </span>
  )
}
