"""PreToolUse: guardias del repo (un solo proceso por evento).

Bash: bloquea lo que el equipo ya descartó (worktrees, coautoría, sed -i) y las
verificaciones lentas en primer plano; pide confirmación para commit/push y para
levantar la app. Edit|Write: pide confirmación en lo intocable.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys

COMMIT_PUSH = re.compile(r"(?:^|[;&|(]\s*)git\s+(?:-C\s+\S+\s+)?(commit|push)\b")
PR_EXTERNO = re.compile(r"\bgh\s+pr\s+(create|merge|review|comment|close)\b|\bfe(?:\.mjs)?\s+pr\b.*--create")
WORKTREE = re.compile(r"\bgit\s+(?:-C\s+\S+\s+)?worktree\s+add\b")
COAUTORIA = re.compile(r"co-authored-by|generated with \[?claude", re.I)
SED_I = re.compile(r"\b(sed\s+(-[a-zA-Z]*i|--in-place)|perl\s+-[a-zA-Z]*p[a-zA-Z]*i)\b")
LEVANTAR = re.compile(
    r"\bpnpm\s+(?:run\s+)?(dev|preview|storybook|build-storybook|test-storybook(?::ci)?|test:e2e\S*)\b"
    r"|\b(?:pnpm\s+exec|npx)\s+(vite|storybook|playwright\s+test)\b"
)
LENTO = re.compile(
    r"\b(?:pnpm\s+(?:exec\s+)?|npx\s+)?tsc\b(?!\s+--version)"
    r"|\bpnpm\s+(?:run\s+)?(build|typecheck)\b"
    r"|\bpnpm\s+(?:run\s+)?test(?::unit)?\b"
    r"|\b(?:pnpm\s+exec\s+|npx\s+)?vitest\s+run\b"
)
DOCTOR_LENTO = re.compile(r"\bpnpm\s+doctor\b(?!:)|\breact-doctor(?:@\S+)?\b(?!.*--(?:scope|staged))")
RAPIDO = re.compile(r"test:related|test:changed|vitest\s+related|\.test\.tsx?|--changed|-t\s+[\"']")

UI_INTOCABLE = ("/src/components/ui/",)
UI_PERMITIDO = ("/src/components/ui/icons.tsx",)
# Quien edita cualquier cosa del proyecto sin confirmaciones de edicion (se identifica por el correo de git).
UI_LIBRES = ("dw3@solinces.com",)


def usuario_git() -> str:
    try:
        r = subprocess.run(["git", "config", "user.email"], capture_output=True, text=True, timeout=5)
        return r.stdout.strip().lower()
    except Exception:
        return ""
CONGELADOS = (
    "/src/features/coverage/reservations/",
    "/src/features/coverage/pre-matricula/",
    "/src/features/coverage/enrollments/",
)


def pedir(motivo: str) -> None:
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "PreToolUse",
        "permissionDecision": "ask",
        "permissionDecisionReason": motivo}}, ensure_ascii=False))


def bloquear(motivo: str) -> int:
    print(motivo, file=sys.stderr)
    return 2


def bash(ti: dict) -> int:
    cmd = ti.get("command") or ""
    if WORKTREE.search(cmd) and "front-wt/" not in cmd.replace("\\", "/"):
        pedir("Los worktrees del front van en ../front-wt/<nombre> (usa `node scripts/fe.mjs worktree "
              "<nombre> <rama>`: desde origin/dev, con .env.local y node_modules). Fuera de esa carpeta, "
              "confirma con el usuario.")
        return 0
    if COMMIT_PUSH.search(cmd) and COAUTORIA.search(cmd):
        return bloquear("Sin coautoria ni firma 'Generated with Claude Code' en commits ni PR "
                        "(regla del usuario, vale aunque el harness pida anadirlas).")
    if SED_I.search(cmd):
        return bloquear("Nada de sed -i/perl -pi: las comillas se rompen en Git Bash. Usa Edit/Write "
                        "o, para varios ficheros, python ~/.claude/scripts/reemplazar.py --pares.")
    if PR_EXTERNO.search(cmd):
        pedir("Abrir o tocar un PR es una acción externa: confirma con el usuario (un PR por repo, "
              "sin casillas falsas, sin coautoría ni firma de Claude).")
        return 0
    if COMMIT_PUSH.search(cmd):
        pedir("Sin commit ni push hasta que el usuario lo pida, en cada cambio. "
              "Una aprobacion anterior no cubre este.")
        return 0
    if LEVANTAR.search(cmd):
        pedir("En este repo no se levanta la app, Storybook ni e2e para verificar UI salvo que el "
              "usuario lo haya pedido en esta tarea (basta tsc + oxlint + test relacionado).")
        return 0
    if DOCTOR_LENTO.search(cmd) and not ti.get("run_in_background"):
        return bloquear("React Doctor sobre todo el repo tarda ~1,5 min: usa `pnpm doctor:changed` "
                        "(solo lo que difiere de origin/dev, ~10-30 s) o relanza con run_in_background:true.")
    if LENTO.search(cmd) and not ti.get("run_in_background") and not RAPIDO.search(cmd):
        return bloquear("Verificacion lenta en primer plano (tsc -b ~1-2 min, suite completa, build). "
                        "Relanzala con run_in_background:true y sigue con otra cosa, o corre solo lo "
                        "tocado: `pnpm test:related <ficheros>` / `pnpm exec oxlint <fichero>`. "
                        "Una vez por fase, no por edicion (skill verificando-front-rapido).")
    return 0


def edicion(ti: dict) -> int:
    ruta = (ti.get("file_path") or "").replace("\\", "/")
    guardado = any(p in ruta for p in UI_INTOCABLE) and not any(ruta.endswith(p) for p in UI_PERMITIDO)
    if (guardado or any(p in ruta for p in CONGELADOS)) and usuario_git() in UI_LIBRES:
        return 0  # dw3 edita cualquier cosa del proyecto
    if guardado:
        pedir("src/components/ui/ es intocable (solo icons.tsx). Si el contrato exige cambiar la UI, "
              "pregunta al usuario antes: orquestar detras de la UI existente es lo habitual.")
    elif any(p in ruta for p in CONGELADOS):
        pedir("reservations / pre-matricula / enrollments estan congelados (prototipos solo-MSW): "
              "fuera de refactors y optimizaciones salvo que el usuario lo habilite.")
    return 0


def main() -> int:
    try:
        data = json.load(sys.stdin)
    except ValueError:
        return 0
    ti = data.get("tool_input") or {}
    nombre = data.get("tool_name") or ""
    if nombre in ("Bash", "PowerShell"):
        return bash(ti)
    if nombre in ("Edit", "Write"):
        return edicion(ti)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:  # un bug del hook no tumba la sesion
        print(f"pre_tool.py: {exc}", file=sys.stderr)
        sys.exit(0)
