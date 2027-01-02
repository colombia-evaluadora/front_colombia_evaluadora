import { useLayoutEffect, useMemo, useRef, useState } from "react"
import { CaretDownIcon, CheckIcon, MagnifyingGlassIcon, XIcon } from "@/components/ui/icons"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input, inputTriggerVariants, inputVariants, useInputVariant } from "@/components/ui/input"
import {
  Pagination as UIPagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"

const COLUMNS = 3
const ROWS = 6
const PAGE_SIZE = COLUMNS * ROWS

// Para buscar sin distinguir mayúsculas ni tildes.
function sinTildes(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
}

function buildPageRange(current: number, total: number): (number | "ellipsis")[] {
  const window = new Set<number>([1, total, current - 1, current, current + 1])
  const items: (number | "ellipsis")[] = []
  let last = 0
  for (const p of [...window].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b)) {
    if (last && p - last > 1) items.push("ellipsis")
    items.push(p)
    last = p
  }
  return items
}

export interface SelectDialogItem {
  id: number
  label: string
}

function chunkRows(items: SelectDialogItem[]): SelectDialogItem[][] {
  const grid: SelectDialogItem[][] = []
  for (let i = 0; i < items.length; i += COLUMNS) {
    grid.push(items.slice(i, i + COLUMNS))
  }
  return grid
}

const CHIP_GAP_PX = 4
const MIN_CHIP_WIDTH_PX = 40

function useAdaptiveVisibleChips(names: string[]) {
  const containerRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const [visibleCount, setVisibleCount] = useState(names.length)
  const [truncatedLast, setTruncatedLast] = useState(false)
  const namesKey = names.join(" ")

  useLayoutEffect(() => {
    const container = containerRef.current
    const measure = measureRef.current
    if (!container || !measure) {
      setVisibleCount(names.length)
      setTruncatedLast(false)
      return
    }

    function recalc() {
      if (!container || !measure) return
      const available = container.clientWidth
      const chipEls = Array.from(measure.querySelectorAll<HTMLElement>("[data-measure-chip]"))
      const extraEl = measure.querySelector<HTMLElement>("[data-measure-extra]")
      const extraWidth = extraEl?.offsetWidth ?? 0

      let used = 0
      let count = 0
      let lastTruncated = false
      for (let i = 0; i < chipEls.length; i++) {
        const gapBefore = i > 0 ? CHIP_GAP_PX : 0
        const remaining = chipEls.length - (i + 1)
        const extraSpace = remaining > 0 ? extraWidth + CHIP_GAP_PX : 0
        const budget = available - used - gapBefore - extraSpace
        const fullWidth = chipEls[i].offsetWidth

        if (budget < MIN_CHIP_WIDTH_PX) break

        used += gapBefore + Math.min(fullWidth, budget)
        count++
        if (fullWidth > budget) {
          lastTruncated = true
          break
        }
      }
      setVisibleCount(names.length > 0 ? Math.max(count, 1) : 0)
      setTruncatedLast(lastTruncated)
    }

    recalc()
    const ro = new ResizeObserver(recalc)
    ro.observe(container)
    return () => ro.disconnect()
  }, [namesKey])

  return { containerRef, measureRef, visibleCount, truncatedLast }
}

interface SelectItemsDialogProps {
  items: SelectDialogItem[]
  value: number[]
  onChange: (ids: number[]) => void
  id?: string
  invalid?: boolean
  /** Label flotante sobre el borde, como los demás campos del formulario (recuadro `outlined`). */
  label?: string
  required?: boolean
  placeholder?: string
  /** Título del modal, ej. "Seleccionar áreas o dimensiones". */
  dialogTitle: string
  /** Placeholder del buscador, ej. "Buscar área...". */
  searchPlaceholder: string
  /** Ej. "No se encontraron áreas." */
  emptyMessage: string
  /** Ej. `(n) => n === 1 ? "1 área seleccionada" : \`${n} áreas seleccionadas\`` */
  selectedCountLabel: (count: number) => string
}

/**
 * Modal de selección múltiple con búsqueda y grilla paginada — la misma UI
 * que ya usa el selector de "área/dimensiones" de Referente curricular,
 * generalizada para cualquier catálogo `{id, label}` en vez de estar atada al
 * catálogo general de áreas MEN. Cada llamador trae sus propios `items`: no
 * asume de dónde vienen ni qué representan sus ids.
 */
export function SelectItemsDialog({
  items,
  value,
  onChange,
  id,
  invalid,
  label,
  required,
  placeholder = "Seleccionar",
  dialogTitle,
  searchPlaceholder,
  emptyMessage,
  selectedCountLabel,
}: SelectItemsDialogProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [pageIndex, setPageIndex] = useState(0)
  const [draft, setDraft] = useState<number[]>(value)

  const variantContexto = useInputVariant()
  const resolvedVariant = label ? "outlined" : variantContexto

  const itemById = new Map(items.map((item) => [item.id, item]))

  const filtered = useMemo(() => {
    const query = sinTildes(search.trim())
    if (!query) return items
    return items.filter((item) => sinTildes(item.label).includes(query))
  }, [items, search])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const page = Math.min(pageIndex, pageCount - 1)
  const pageItems = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)
  const grid = chunkRows(pageItems)

  function handleSearch(next: string) {
    setSearch(next)
    setPageIndex(0)
  }

  function toggle(itemId: number) {
    setDraft((prev) => (prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]))
  }

  function handleAccept() {
    onChange(draft)
    setOpen(false)
  }

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (next) {
      // Arranca cada apertura sincronizado con lo ya guardado.
      setDraft(value)
    } else {
      setSearch("")
      setPageIndex(0)
    }
  }

  const selectedNames = value.map((itemId) => itemById.get(itemId)?.label).filter(Boolean) as string[]
  const { containerRef, measureRef, visibleCount, truncatedLast } = useAdaptiveVisibleChips(selectedNames)
  const visibleChips = selectedNames.slice(0, visibleCount)
  const extra = selectedNames.length - visibleChips.length

  function removeSelected(itemId: number) {
    onChange(value.filter((id) => id !== itemId))
  }

  const dialogo = (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <div
        className={cn(
          inputVariants({ variant: resolvedVariant }),
          inputTriggerVariants({ variant: resolvedVariant }),
          "relative flex h-auto min-h-10 items-center gap-1.5 text-left",
          resolvedVariant === "outlined" && "bg-background",
        )}
      >
        <DialogTrigger
          render={
            <button
              type="button"
              id={id}
              aria-invalid={invalid}
              className="absolute inset-0 z-0 cursor-pointer bg-transparent outline-none"
            />
          }
        />
        <div
          ref={containerRef}
          className="pointer-events-none relative z-10 flex min-w-0 flex-1 items-center gap-1 overflow-hidden"
        >
          {selectedNames.length === 0 ? (
            <span className="text-muted-foreground">{placeholder}</span>
          ) : (
            <>
              {visibleChips.map((name, i) => {
                const isLastVisible = i === visibleChips.length - 1
                const canTruncate = isLastVisible && truncatedLast
                const itemId = value.find((id) => itemById.get(id)?.label === name)
                return (
                  <Badge
                    key={name}
                    variant="soft"
                    color="muted"
                    className={cn(
                      "text-xs normal-case tracking-normal",
                      canTruncate ? "min-w-0 shrink justify-start" : "shrink-0",
                    )}
                    title={name}
                  >
                    {canTruncate ? <span className="block truncate">{name}</span> : name}
                    {itemId != null && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          removeSelected(itemId)
                        }}
                        aria-label={`Quitar ${name}`}
                        data-icon="inline-end"
                        className="pointer-events-auto inline-flex cursor-pointer items-center hover:text-foreground"
                      >
                        <XIcon className="size-3" />
                      </button>
                    )}
                  </Badge>
                )
              })}
              {extra > 0 && (
                <Badge
                  variant="soft"
                  color="muted"
                  className="shrink-0 text-xs normal-case tracking-normal"
                >
                  <span data-sin-punto>+{extra}</span>
                </Badge>
              )}
            </>
          )}
        </div>
        <div
          ref={measureRef}
          aria-hidden
          className="pointer-events-none invisible absolute flex items-center gap-1 whitespace-nowrap"
          style={{ top: -9999, left: -9999 }}
        >
          {selectedNames.map((name) => (
            <Badge
              key={name}
              data-measure-chip
              variant="soft"
              color="muted"
              className="text-xs normal-case tracking-normal"
            >
              {name}
              {/* Mismo botón "X" que el chip real: si no se mide acá, el
                  cálculo de cuántos chips caben queda corto y el visible
                  termina recortado a una sola letra para hacerle lugar. */}
              <button
                type="button"
                tabIndex={-1}
                data-icon="inline-end"
                className="pointer-events-none inline-flex items-center"
              >
                <XIcon className="size-3" />
              </button>
            </Badge>
          ))}
          <Badge
            data-measure-extra
            variant="soft"
            color="muted"
            className="text-xs normal-case tracking-normal"
          >
            <span data-sin-punto>+{selectedNames.length}</span>
          </Badge>
        </div>
        <CaretDownIcon className="pointer-events-none relative z-10 size-5 shrink-0 text-muted-foreground" />
      </div>
      <DialogPortal>
        <DialogOverlay forceRender className="bg-black/30" />
      </DialogPortal>
      <DialogContent
        className="flex max-h-[85vh] flex-col overflow-hidden sm:max-w-4xl"
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>{dialogTitle}</DialogTitle>
        </DialogHeader>
 
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-col gap-4">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                variant="outlined"
                autoFocus
                placeholder={searchPlaceholder}
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-8"
              />
            </div>

            {draft.length > 0 && (
              <p className="text-muted-foreground text-sm">{selectedCountLabel(draft.length)}</p>
            )}

            <div className="min-w-0">
              <Table className="table-fixed">
                <TableBody>
                  {grid.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={COLUMNS} className="h-24 text-center text-muted-foreground">
                        {emptyMessage}
                      </TableCell>
                    </TableRow>
                  ) : (
                    grid.map((rowItems, r) => (
                      <TableRow key={r} className="hover:bg-transparent">
                        {Array.from({ length: COLUMNS }).map((_, c) => {
                          const item = rowItems[c]
                          if (!item) {
                            return <TableCell key={c} className="border-r p-0 last:border-r-0" />
                          }
                          const selected = draft.includes(item.id)
                          return (
                            <TableCell key={c} className="border-r p-0 last:border-r-0">
                              <button
                                type="button"
                                title={item.label}
                                onClick={() => toggle(item.id)}
                                className={cn(
                                  "flex w-full min-w-0 items-center gap-2 px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted/50",
                                  selected && "bg-muted font-medium text-primary hover:bg-muted",
                                )}
                              >
                                <Checkbox checked={selected} className="pointer-events-none shrink-0" />
                                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                              </button>
                            </TableCell>
                          )
                        })}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-center gap-2">
          <UIPagination className="mx-0 w-auto justify-center">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href={page > 0 ? "#" : undefined}
                  text=""
                  aria-label="Página anterior"
                  className={page === 0 ? "pointer-events-none opacity-50" : ""}
                  onClick={(e) => {
                    e.preventDefault()
                    if (page > 0) setPageIndex(page - 1)
                  }}
                />
              </PaginationItem>

              {buildPageRange(page + 1, pageCount).map((item, i) =>
                item === "ellipsis" ? (
                  <PaginationItem key={`e-${i}`}>
                    <PaginationEllipsis />
                  </PaginationItem>
                ) : (
                  <PaginationItem key={item}>
                    <PaginationLink
                      href="#"
                      isActive={item === page + 1}
                      className={cn(
                        item === page + 1 &&
                          "data-[active=true]:bg-primary data-[active=true]:text-primary-foreground data-[active=true]:border-primary",
                      )}
                      onClick={(e) => {
                        e.preventDefault()
                        setPageIndex(item - 1)
                      }}
                    >
                      {item}
                    </PaginationLink>
                  </PaginationItem>
                ),
              )}

              <PaginationItem>
                <PaginationNext
                  href={page < pageCount - 1 ? "#" : undefined}
                  text=""
                  aria-label="Página siguiente"
                  className={page >= pageCount - 1 ? "pointer-events-none opacity-50" : ""}
                  onClick={(e) => {
                    e.preventDefault()
                    if (page < pageCount - 1) setPageIndex(page + 1)
                  }}
                />
              </PaginationItem>
            </PaginationContent>
          </UIPagination>
        </div>

        <DialogFooter className="shrink-0">
          <DialogClose render={<Button variant="outline" color="neutral" size="sm" type="button" />}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </DialogClose>
          <Button size="sm" type="button" color="primary" onClick={handleAccept}>
            <CheckIcon data-icon="inline-start" />
            Aceptar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
  if (!label) return dialogo
  return (
    <Field variant="outlined" data-invalid={invalid || undefined}>
      <FieldLabel htmlFor={id}>
        {label}
        {required && "*"}
      </FieldLabel>
      {dialogo}
    </Field>
  )
}
