"""PostToolUse Write|Edit: avisos baratos sobre lo recien escrito (sin lanzar lint ni tests).

Solo mira el texto que entra por la herramienta; no bloquea. Los avisos van como
contexto para el agente, de uno en uno por fichero.
"""
from __future__ import annotations

import json
import re
import sys

ENUM = re.compile(r"^\s*(?:export\s+)?(?:declare\s+)?(?:const\s+)?(?:enum|namespace)\s+\w", re.M)
PUNTO_Y_COMA = re.compile(r";\s*$", re.M)
MEMO = re.compile(r"\b(useMemo|useCallback)\s*\(")
LINEA_COMENTARIO = re.compile(r"^\s*//")
KEBAB = re.compile(r"^[a-z0-9]+(?:[-.][a-z0-9]+)*$")


def comentarios_largos(texto: str) -> bool:
    racha = 0
    for linea in texto.splitlines():
        racha = racha + 1 if LINEA_COMENTARIO.match(linea) else 0
        if racha >= 4:
            return True
    return any(b.count("\n") >= 5 for b in re.findall(r"/\*.*?\*/", texto, re.S))


def avisos(ruta: str, texto: str, es_write: bool) -> list[str]:
    out: list[str] = []
    if ENUM.search(texto):
        out.append("enum/namespace esta prohibido (erasableSyntaxOnly): usa union de literales u objeto `as const`.")
    if len(PUNTO_Y_COMA.findall(texto)) >= 3:
        out.append("el repo va sin punto y coma (oxfmt).")
    if MEMO.search(texto):
        out.append("React Compiler esta activo: no anadas useMemo/useCallback por reflejo "
                   "(solo si un consumidor depende de la identidad, con un comentario de una linea).")
    if comentarios_largos(texto):
        out.append("comentarios largos: el usuario pidio codigo que no los necesite; deja solo el porque, en una linea.")
    nombre = ruta.rsplit("/", 1)[-1]
    base = re.sub(r"\.(tsx?|css|json|md|png|svg)$", "", nombre)
    if es_write and "/src/" in ruta and not KEBAB.match(base):
        out.append(f"el nombre `{nombre}` no es kebab-case (todo en src/ va en minusculas y guiones).")
    if ruta.endswith(".tsx") and "@tanstack/react-table" in texto and '"use no memo"' not in texto:
        out.append('los ficheros con TanStack Table llevan "use no memo" en la primera linea.')
    return out


def main() -> int:
    try:
        data = json.load(sys.stdin)
    except ValueError:
        return 0
    ti = data.get("tool_input") or {}
    ruta = (ti.get("file_path") or "").replace("\\", "/")
    if "/src/" not in ruta or not ruta.endswith((".ts", ".tsx")):
        return 0
    es_write = data.get("tool_name") == "Write"
    texto = ti.get("content") if es_write else ti.get("new_string")
    lista = avisos(ruta, texto or "", es_write)
    if lista:
        print(json.dumps({"hookSpecificOutput": {
            "hookEventName": "PostToolUse",
            "additionalContext": "Revisa lo que acabas de escribir: " + " ".join(f"({i}) {a}" for i, a in enumerate(lista, 1))}},
            ensure_ascii=False))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(f"post_edit.py: {exc}", file=sys.stderr)
        sys.exit(0)
