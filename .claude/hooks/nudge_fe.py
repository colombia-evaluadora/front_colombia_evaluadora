"""PostToolUse Bash: una sola vez por sesión, recuerda `pnpm fe` cuando se lee o busca en src/ con sed -n, grep -rn o cat.

En el último mes, el 46 % de las llamadas Bash del front eran lecturas y búsquedas por shell (879 `sed -n`, ~800 `grep`). `fe read/grep/map/find`
devuelven lo acotado y con menos tokens. No bloquea nada; solo da la pista, y una vez (el marcador vive en el directorio temporal).
"""
from __future__ import annotations

import json
import os
import re
import sys
import tempfile

LECTURA = re.compile(
    r"^\s*(?:cd\s+\S+\s*(?:&&|;)\s*)?(?:sed\s+-n\b|grep\s+-[a-zA-Z]*[rn]|git\s+grep\b|cat\s+|head\s+|tail\s+)[^|;&]*\bsrc/",
)
PISTA = (
    "Para leer o buscar en este repo, `pnpm fe` devuelve lo acotado y gasta menos tokens: "
    "`fe read <fichero> --sym Nombre` (o `--lines a-b`), `fe grep \"<regex>\" <feature>`, `fe map <feature>`, "
    "`fe find <nombre>`, `fe use <Componente>`. (`pnpm fe help`; este aviso sale una vez por sesión.)"
)


def main() -> int:
    try:
        data = json.load(sys.stdin)
    except ValueError:
        return 0
    cmd = (data.get("tool_input") or {}).get("command") or ""
    if "fe.mjs" in cmd or "pnpm fe " in cmd or not LECTURA.search(cmd):
        return 0
    sesion = re.sub(r"[^\w-]", "_", str(data.get("session_id") or "sin-sesion"))
    marca = os.path.join(tempfile.gettempdir(), f"fe-nudge-{sesion}")
    if os.path.exists(marca):
        return 0
    try:
        open(marca, "w").close()
    except OSError:
        pass
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PostToolUse", "additionalContext": PISTA}}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception:
        sys.exit(0)
