export interface SeccionPolitica {
  titulo: string
  html: string
}

export interface PoliticaPartida {
  introduccion: string
  secciones: SeccionPolitica[]
}

const TITULO_H2 = /<h2[^>]*>([\s\S]*?)<\/h2>/i

/** Parte el HTML ya sanitizado en secciones, una por cada <h2>; lo que precede al primero es la introducción. */
export function partirPorTitulos(html: string): PoliticaPartida {
  const partes = html.split(new RegExp(TITULO_H2.source, "gi"))
  const secciones: SeccionPolitica[] = []
  for (let i = 1; i < partes.length; i += 2) {
    secciones.push({ titulo: partes[i].replace(/<[^>]*>/g, "").trim(), html: partes[i + 1] ?? "" })
  }
  return { introduccion: partes[0].trim(), secciones }
}

const escapar = (texto: string) => texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

const TEXTO_INDICATIVO: [string, string][] = [
  [
    "Responsable del tratamiento",
    "Colombia Evaluadora trata los datos personales para gestionar la inscripción, la matrícula, el seguimiento académico y la comunicación entre los establecimientos educativos y las familias. El establecimiento educativo y la entidad territorial son responsables de los datos de las personas que atienden; la plataforma los trata siguiendo sus instrucciones.",
  ],
  [
    "Datos que se recogen",
    "Datos de identificación y contacto del aspirante, del estudiante, del acudiente y de los funcionarios; datos académicos y de asistencia; y, cuando la norma lo exige, datos sensibles —como los de salud o discapacidad—, que solo ven los roles autorizados y nunca son de recolección obligatoria.",
  ],
  [
    "Para qué se usan",
    "Inscribir y ubicar estudiantes, matricular, registrar la evolución académica y de convivencia, expedir certificados y documentos, notificar y reportar a las autoridades educativas. Los datos no se usan para publicidad ni se venden.",
  ],
  [
    "Sus derechos",
    "Conocer, actualizar y rectificar sus datos; pedir prueba de la autorización; ser informado del uso que se les da; presentar quejas ante la Superintendencia de Industria y Comercio; revocar la autorización y pedir la supresión cuando no exista un deber legal de conservarlos; y acceder gratis a sus datos.",
  ],
  [
    "Cómo ejercer sus derechos",
    "Con una consulta o reclamo ante el establecimiento educativo donde está registrado, o ante la entidad territorial. La consulta se responde en un máximo de diez días hábiles y el reclamo en un máximo de quince días hábiles.",
  ],
  [
    "Cuánto tiempo se conservan",
    "Los datos se conservan por los plazos que fija la política de conservación de la plataforma y las normas de archivo académico; vencido el plazo, se anonimizan o se archivan.",
  ],
  [
    "Seguridad",
    "Acceso por rol y por sede, verificación en dos pasos para los perfiles de mayor alcance, bitácora de auditoría de lo que se consulta y se cambia, y comunicaciones cifradas.",
  ],
]

export const SECCIONES_INDICATIVAS: SeccionPolitica[] = TEXTO_INDICATIVO.map(([titulo, texto]) => ({
  titulo,
  html: `<p>${escapar(texto)}</p>`,
}))
