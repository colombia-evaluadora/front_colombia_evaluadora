import type { Comunicado } from "@/features/comunicaciones/chat/api/types"

export const comunicados: Comunicado[] = [
  {
    conversacionId: 8,
    titulo: "Suspensión de clases por mantenimiento",
    descripcion: "Información importante para toda la comunidad",
    audiencia: ["ESTUDIANTES", "DOCENTES", "PADRES", "DIRECTIVOS"],
    publicarEn: "2026-02-23T13:00:00.000Z",
    publicadoPor: "Rectoría",
    esCreador: false,
    establecimiento: "I.E. Colombia Evaluadora",
    // El usuario del mock lo recibe como acudiente: "Por: {estudiante}" en el detalle.
    paraEstudiantes: ["Sofía Gil Rojas"],
    contenidoHtml:
      "<p>Estimados estudiantes y padres de familia,</p><p></p><p>Les informamos que el día martes 24 de febrero<br>las clases serán suspendidas debido a trabajos<br>de mantenimiento en la infraestructura eléctrica.</p><p></p><p>Las actividades se reanudarán normalmente el miércoles.</p><p></p><p>Agradecemos su comprensión.</p>",
  },
]

// Recibidos de ejemplo del portal del acudiente (prototipo W.16.ACU.1): fechas relativas para que siempre figuren como recientes.
const haceDias = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString()

const recibidoPortal = (
  id: number,
  titulo: string,
  publicadoPor: string,
  dias: number,
  paraEstudiantes: string[],
  cuerpo: string,
): Comunicado => ({
  conversacionId: id,
  titulo,
  descripcion: "",
  audiencia: ["PADRES"],
  publicarEn: haceDias(dias),
  publicadoPor,
  esCreador: false,
  establecimiento: "I.E. Colombia Evaluadora",
  paraEstudiantes,
  contenidoHtml: `<p>${cuerpo}</p>`,
})

comunicados.push(
  recibidoPortal(7101, "Reunión de padres de Sexto", "Carolina Medina", 1, ["Andrés Moreno Silva (6°A)"], "Los esperamos el viernes a las 6:30 p. m. en el aula múltiple."),
  recibidoPortal(7102, "Jornada de vacunación", "Rectoría", 3, ["Andrés Moreno Silva (6°A)", "Camilo Andrés Rueda Pinto (10°T1)"], "La secretaría de salud vacunará en la sede principal."),
  recibidoPortal(7103, "Entrega de boletines del primer periodo", "Coordinación académica", 8, ["Camilo Andrés Rueda Pinto (10°T1)"], "Los boletines se entregan en la dirección de grupo."),
  { ...recibidoPortal(7104, "Cambio de horario del restaurante escolar", "Rectoría", 20, ["Andrés Moreno Silva (6°A)"], "Desde el lunes el almuerzo es a las 12:00 m."), visibleHasta: "2000-01-01" },
  { ...recibidoPortal(7105, "Comunicado retirado", "Rectoría", 5, ["Andrés Moreno Silva (6°A)"], "Contenido anulado."), estado: "ANULADO" },
)
