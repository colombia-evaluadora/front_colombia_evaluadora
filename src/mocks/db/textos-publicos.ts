import type { TextoPublico } from "@/features/administration/textos-publicos/api/types"

/** Una versión guardada. El estado (Vigente, Anterior, Programada) se calcula al leer, con la fecha de hoy. */
export interface VersionRecord {
  pkVersion: number
  texto: TextoPublico
  version: number
  publicada: boolean
  resumen: string
  contenido: string
  vigenteDesde: string | null
  requiereAceptacion: boolean | null
  modificadoPor: string
}

// Texto indicativo: el oficial lo entrega el cliente, con su asesoría jurídica (Sección 13.7).
const POLITICA = `<h2>Responsable del tratamiento</h2>
<p>Colombia Evaluadora trata los datos personales para gestionar la inscripción, la matrícula y el seguimiento académico de los estudiantes, bajo la responsabilidad del establecimiento y de la entidad territorial.</p>
<h2>Datos que se recogen</h2>
<ul><li><p>Datos de identificación del estudiante y de su acudiente.</p></li><li><p>Datos de contacto, como correo y teléfono.</p></li><li><p>Datos sensibles, solo con autorización expresa.</p></li></ul>
<h2>Sus derechos</h2>
<p>Puede conocer, actualizar y rectificar sus datos, y pedir su supresión, desde <strong>Mi cuenta</strong>.</p>`

const AYUDA = `<h2>Inscribir a un estudiante</h2>
<p>Use <strong>Inscribir</strong> en la página de inicio y siga los pasos. Al terminar recibirá un código para consultar la inscripción.</p>
<h2>Consultar una inscripción</h2>
<p>Use <strong>Consultar inscripción</strong> con el código y el documento del estudiante.</p>
<h2>Verificar un documento</h2>
<p>Escriba el código impreso en el documento en <strong>Verificar documento</strong>.</p>`

/** Las filas del prototipo (S.13.TXT.1 y 1a): versión 1 anterior, 2 vigente y 3 en borrador. */
export const versionesDb: VersionRecord[] = (["politica", "ayuda"] as const).flatMap((texto, i) => {
  const base = texto === "politica" ? POLITICA : AYUDA
  return [
    {
      pkVersion: i * 10 + 1,
      texto,
      version: 1,
      publicada: true,
      resumen: "Versión inicial.",
      contenido: base,
      vigenteDesde: "2026-08-15",
      requiereAceptacion: true,
      modificadoPor: "Carlos Peña",
    },
    {
      pkVersion: i * 10 + 2,
      texto,
      version: 2,
      publicada: true,
      resumen: "Se agregan los datos de contacto.",
      contenido: base,
      vigenteDesde: "2026-11-01",
      requiereAceptacion: true,
      modificadoPor: "Marcela Ortiz",
    },
    {
      pkVersion: i * 10 + 3,
      texto,
      version: 3,
      publicada: false,
      resumen: "Se precisa el uso de los datos sensibles.",
      contenido: base,
      vigenteDesde: null,
      requiereAceptacion: null,
      modificadoPor: "Marcela Ortiz",
    },
  ]
})
