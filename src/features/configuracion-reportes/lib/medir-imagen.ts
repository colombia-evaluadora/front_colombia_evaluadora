/** Ancho y alto de una imagen elegida; null si el navegador no la puede leer. */
export function medirImagen(archivo: File): Promise<{ ancho: number; alto: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(archivo)
    const imagen = new Image()
    const terminar = (medida: { ancho: number; alto: number } | null) => {
      URL.revokeObjectURL(url)
      resolve(medida)
    }
    imagen.onload = () => terminar({ ancho: imagen.naturalWidth, alto: imagen.naturalHeight })
    imagen.onerror = () => terminar(null)
    imagen.src = url
  })
}
