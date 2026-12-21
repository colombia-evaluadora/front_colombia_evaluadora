import { Fragment } from "react"

/** «**12 inscripciones** y **1 período académico abierto**»: cada cantidad en negrita. */
export function ProcesosEnCurso({ partes }: { partes: string[] }) {
  return partes.map((parte, i) => (
    <Fragment key={parte}>
      {i === 0 ? null : i === partes.length - 1 ? " y " : ", "}
      <strong>{parte}</strong>
    </Fragment>
  ))
}
