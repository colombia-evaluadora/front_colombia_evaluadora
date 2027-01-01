import { CaretDownIcon, CaretUpIcon } from "@/components/ui/icons"

/**
 * Flechas para subir y bajar un campo numérico (campo numérico del prototipo): a la derecha del input, visibles al
 * pasar el mouse o con el foco. El contenedor del input lleva `group/numero relative` y el input `pr-8`. Fuera del
 * orden de tabulación: con el teclado, ↑ y ↓ dentro del input (`teclaPaso` de `@/lib/paso-numero`).
 */
export function FlechasNumero({ onPaso }: { onPaso: (delta: number) => void }) {
  const boton = "flex flex-1 cursor-pointer items-center justify-center text-muted-foreground hover:bg-primary-22 hover:text-primary"
  return (
    <div className="absolute inset-y-px right-px flex w-6 flex-col overflow-hidden rounded-r-sm border-l border-input bg-background opacity-0 transition-opacity group-focus-within/numero:opacity-100 group-hover/numero:opacity-100">
      <button type="button" tabIndex={-1} aria-label="Aumentar" className={boton} onMouseDown={(e) => e.preventDefault()} onClick={() => onPaso(1)}>
        <CaretUpIcon className="size-3.5" />
      </button>
      <button
        type="button"
        tabIndex={-1}
        aria-label="Disminuir"
        className={`${boton} border-t border-input`}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onPaso(-1)}
      >
        <CaretDownIcon className="size-3.5" />
      </button>
    </div>
  )
}

