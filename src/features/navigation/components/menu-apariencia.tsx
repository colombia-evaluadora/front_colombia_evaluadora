import { useTheme } from "next-themes"

import { useColorTheme } from "@/components/theme-provider"
import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu"
import { MoonIcon, PaletteIcon, SunIcon } from "@/components/ui/icons"

/** Tema y paleta dentro del menú de la cuenta (antes, dos botones del encabezado). */
export function MenuApariencia() {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const { palette, setPalette } = useColorTheme()

  return (
    <>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          {resolvedTheme === "dark" ? <MoonIcon data-icon="inline-start" /> : <SunIcon data-icon="inline-start" />}
          Tema
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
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
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <PaletteIcon data-icon="inline-start" />
          Paleta de color
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          <DropdownMenuRadioGroup value={palette} onValueChange={setPalette}>
            <DropdownMenuRadioItem value="default" closeOnClick>
              Default
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="red" closeOnClick>
              Red
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    </>
  )
}
