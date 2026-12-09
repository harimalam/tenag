# Contributing to tenAG

Thanks for helping! tenAG is MIT licensed and open to contributions of every size: bug reports, docs, tests and features. By contributing you agree your work is released under the MIT license. Please read the [Code of Conduct](CODE_OF_CONDUCT.md).

## Workflow

1. Open an issue first for anything bigger than a small fix, so we can agree on the approach.
2. Fork, create a branch (`feat/set-filter-search`), make the change with tests.
3. Run the checks below, then open a pull request using the template.

## Setup

Development needs Node 22 or newer and pnpm 12 (the published package itself runs on Node 20+).

```bash
pnpm install
pnpm typecheck   # tsc --noEmit
pnpm test        # vitest (jsdom, includes axe accessibility checks)
pnpm build       # tsup + sass -> dist/
```

- Source lives in `src/grid` (component, hooks, pure helpers), `src/query` (TanStack Query hooks), `src/theme` and `src/styles`.
- Keep pure logic (filters, spans, pivot, range, flex, xlsx) in plain `.ts` files with unit tests in `tests/`.
- New user-visible strings go in `src/grid/locale.ts`; new styling uses `--tenag-*` variables inside `@layer tenag`.
- Update `README.md`, `llms-full.txt` and `AGENTS.md` when you add or change a prop.
- Commit messages follow Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).

Maintainers: see [RELEASING.md](RELEASING.md) for how releases are published.
