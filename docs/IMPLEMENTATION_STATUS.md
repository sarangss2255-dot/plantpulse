# Implementation Status

## Summary

| Area | Status |
|---|---|
| Completed | Milestone 0 audit (empty repository) |
| In-progress | Milestone 1 — Foundation |
| Pending | Milestones 2+ (apps, packages, features) |
| Known issues | None |
| Test results | `web` Vitest 2/2 passing; web typecheck, lint, and production build pass |
| Next milestone | Milestone 1 — Foundation |

## Details

- **Milestone 0 — Audit:** Complete. Verified the repository baseline before foundation work began.
- **Milestone 1 — Foundation:** In progress. Repository bootstrap, shared packages, backend, and frontend scaffolding are being added task by task.

### Task 9 — Mantine integration + single-reset gate (2026-12-02)

Visual single-reset check on `/demo` (`pnpm --filter web dev`, served at `http://localhost:3001` — port 3000 is held by an unrelated local process):

- ✅ **Default paragraph margins appear once (not doubled):** computed `margin-block: 0px`, applied by Tailwind preflight alone. Body line-height is 24px (1.5 — Tailwind) rather than Mantine baseline's 1.55, and body text color is `rgb(9, 9, 11)` (token foreground) rather than Mantine baseline's `#000`.
- ✅ **Mantine reset disabled:** `@mantine/core/styles/baseline.css` is deliberately not imported (`apps/web/app/mantine.css` imports every other Mantine component stylesheet). The served CSS contains neither the baseline `body, :host` rule nor its `color-scheme: var(--mantine-color-scheme)` marker. Note: Mantine v9 has no `cssReset` prop — its reset is a static stylesheet, so "disabled" means "not imported".
- ✅ **Button/input vertical rhythm matches:** the shadcn Save button and the Mantine `DatePickerInput` sit on one row with their bottoms aligned (both 232.8px); label spacing and `gap-4` rhythm are consistent, with no doubled spacing.
- ✅ **No unstyled flash:** server-rendered HTML already includes the stylesheet link, Mantine CSS variables, and the date input markup; no console errors during load.

Theme mapping verified in the browser: `--mantine-font-family` = token sans stack, `--mantine-radius-default` = `0.5rem` (token `radius.md`), `--mantine-color-pp-6` = `#2563eb` (token `color.primary`), and the shadcn primary button renders `rgb(37, 99, 235)`.
