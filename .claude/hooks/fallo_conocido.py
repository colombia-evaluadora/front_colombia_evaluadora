"""PostToolUseFailure Bash|PowerShell: traduce un fallo conocido a su causa real.

No bloquea (el comando ya fallo): devuelve la pista como contexto.
"""
from __future__ import annotations

import json
import re
import sys

PISTAS: list[tuple[str, str]] = [
    (r"unexpected EOF while looking for matching|unterminated quoted string|The string is missing the terminator",
     "Comillas del shell rotas (heredoc o -c con comillas anidadas). Escribe el fichero con Edit/Write; "
     "el texto largo (commit, PR) va a un fichero (git commit -F, gh pr create --body-file)."),
    (r"vitest.*not found|\"vitest\" no se reconoce|ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL|Cannot find module .*node_modules",
     "node_modules incompleto (sin .bin). Falta `pnpm install`: pidele permiso al usuario antes de instalar."),
    (r"document is not defined|window is not defined|ReferenceError: (document|window|localStorage)",
     "Los tests unitarios corren en entorno node: pon `// @vitest-environment jsdom` en la primera "
     "linea del test (no cambies el entorno del proyecto)."),
    (r"ROUTE_OWNERS|route-menu-ownership",
     "Ruta nueva de /app sin dueno de menu: anadela a ROUTE_OWNERS en "
     "src/features/navigation/lib/route-menu-ownership.test.ts con el dueno de sus vecinas."),
    (r"TS6133|is declared but its value is never read|TS6196",
     "noUnusedLocals/noUnusedParameters estan activos: una variable o parametro sin usar ROMPE el build. Quitalo."),
    (r"TS1294|erasableSyntaxOnly|TS1286|verbatimModuleSyntax|TS1484",
     "erasableSyntaxOnly/verbatimModuleSyntax: sin enum/namespace/parameter properties, e `import type` para tipos."),
    (r"EADDRINUSE|address already in use.*:(5173|5174|6006)",
     "Ya hay un servidor en ese puerto (probablemente el del usuario en :5173). No lo mates ni levantes otro."),
    (r"MSW|Unhandled request|onUnhandledRequest|No request handler",
     "Handler MSW sin registrar o con el path equivocado: en modo mock el path lo dicta el hook (apiPath); "
     "registra el handler en mocks/handlers/index.ts y las rutas estaticas antes que las :id."),
    (r"does not exist|No such file or directory",
     "Si estas en un subagente o worktree, usa rutas relativas al cwd y comprueba la rama con `git branch --show-current`."),
]


def main() -> int:
    try:
        data = json.load(sys.stdin)
    except ValueError:
        return 0
    texto = f"{data.get('error') or ''}\n{json.dumps(data.get('tool_response') or '', ensure_ascii=False)}"
    for patron, pista in PISTAS:
        if re.search(patron, texto, re.I):
            print(json.dumps({"hookSpecificOutput": {
                "hookEventName": "PostToolUseFailure", "additionalContext": pista}}, ensure_ascii=False))
            break
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception:
        sys.exit(0)
