export interface PreguntaAyuda {
  pregunta: string
  respuesta: string
}

export interface TemaAyuda {
  id: string
  titulo: string
  preguntas: PreguntaAyuda[]
}

export const TEMAS_AYUDA: TemaAyuda[] = [
  {
    id: "inscribir",
    titulo: "Inscribir a un aspirante",
    preguntas: [
      {
        pregunta: "¿Quién puede inscribir?",
        respuesta:
          "El acudiente o el propio aspirante, desde Inscribir, mientras haya inscripciones abiertas. Se piden los datos del aspirante, del acudiente, el grado y hasta tres opciones de cupo.",
      },
      {
        pregunta: "¿Cómo sé si quedó inscrito?",
        respuesta:
          "Al terminar se muestra el número de inscripción y llega un correo de confirmación. Guárdelo: lo necesita para consultar.",
      },
    ],
  },
  {
    id: "consultar",
    titulo: "Consultar una inscripción",
    preguntas: [
      {
        pregunta: "¿Qué necesito?",
        respuesta:
          "El número de inscripción, el documento del aspirante y un código de 6 dígitos que llega al correo y vale 15 minutos.",
      },
      {
        pregunta: "¿Puedo cambiar o anular mi inscripción?",
        respuesta:
          "Sí, mientras el sorteo no se haya ejecutado: puede ampliar, quitar y reordenar opciones o anularla desde Consultar inscripción.",
      },
    ],
  },
  {
    id: "verificar",
    titulo: "Verificar un documento",
    preguntas: [
      {
        pregunta: "¿Dónde está el código?",
        respuesta: "Debajo del código QR del documento. También puede escanear el QR con la cámara del celular.",
      },
      {
        pregunta: "¿Qué veo al verificar?",
        respuesta:
          "Si el documento es auténtico, su tipo, la fecha de expedición y el establecimiento. No se muestran datos personales.",
      },
    ],
  },
  {
    id: "sesion",
    titulo: "Iniciar sesión y contraseña",
    preguntas: [
      {
        pregunta: "No recuerdo mi contraseña",
        respuesta:
          "Use ¿Olvidó su contraseña? en Iniciar sesión: llega un enlace de un solo uso al correo registrado, que vale 1 hora.",
      },
      {
        pregunta: "Perdí el celular de la verificación en dos pasos",
        respuesta:
          "Use un código de respaldo o pida un código al correo. Si no puede, pida a su establecimiento que restablezca el segundo factor.",
      },
    ],
  },
]
