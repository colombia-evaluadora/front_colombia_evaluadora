import { SunIcon, MoonIcon } from "@/components/ui/icons"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

/**
 * `ghost`: sin borde ni fondo, para cabeceras de color (sitio público); hereda
 * el color del texto de la cabecera.
 */
export function ModeToggle({ appearance = "outline" }: { appearance?: "outline" | "ghost" }) {
  const { theme, setTheme } = useTheme()

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              render={
                appearance === "ghost" ? (
                  <Button variant="ghost" size="icon" className={cn("text-current hover:bg-white/10 hover:text-current")} />
                ) : (
                  <Button variant="outline" size="icon" color="muted" className="bg-background" />
                )
              }
            />
          }
        >
          <SunIcon className="size-[1.2rem] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
          <MoonIcon className="absolute size-[1.2rem] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
          <span className="sr-only">Cambiar tema</span>
        </TooltipTrigger>
        <TooltipContent>Cambiar tema</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={theme ?? "system"} onValueChange={setTheme}>
          <DropdownMenuRadioItem value="light" closeOnClick>
            Claro
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark" closeOnClick>
            Oscuro
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system" closeOnClick>
            Sistema
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
