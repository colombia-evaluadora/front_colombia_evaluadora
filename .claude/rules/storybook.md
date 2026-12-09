---
paths:
  - ".storybook/**"
  - "src/components/ui/stories/**"
---

# Storybook (antes CLAUDE.md §10)

- Stories solo del design system: `src/components/ui/stories/*.stories.tsx` (+ `badge.mdx`, `button.mdx`). Features sin stories.
- CSF Factories: `import preview from "../../../../.storybook/preview"`, `preview.meta({...})`, `meta.story(...)`. Títulos `Design System/<Categoría>/<Componente>`. Docs en español.
- Toolbar `palette` replica el contrato de tema (`data-theme` + `.dark`). El test-runner (`.storybook/test-runner.ts`) corre axe sobre stories "Design System" y falla solo en impactos critical/serious.
