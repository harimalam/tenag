# Contributing to tenAG

Thanks for helping! tenAG is MIT licensed and open to contributions of every size: bug reports, docs, tests and features. By contributing you agree your work is released under the MIT license. Please read the [Code of Conduct](CODE_OF_CONDUCT.md).

## The one rule: one change per pull request

A pull request should contain **one bug fix or one feature**, nothing else. If you find a second problem while working, open a separate issue or PR for it.

- ✅ "Fix date filter off by one day east of UTC"
- ✅ "Add `locale.formatNumber`"
- ❌ "Fix several bugs, add a feature and update docs"

Why: small PRs are reviewed faster, are easier to test, can be merged or reverted independently, and keep the changelog and git history readable. A big PR that mixes changes is usually asked to be split before review.

A PR can still touch several files. Tests and docs for the change belong in the same PR. What matters is that it is about one thing.

## Workflow

1. Open an issue first for anything bigger than a small fix, so we can agree on the approach.
2. Fork, create a branch (`feat/set-filter-search`), make the change with tests.
3. Run the checks below, then open a pull request using the template. Describe the single change, why it is needed, and how to test it.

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

## What reviewers look for

- One change, clearly described, linked to an issue.
- A test that fails without the change (bug fixes) or exercises the new behaviour (features).
- No surprise behaviour changes for existing users; if there are any, they are listed in the PR and flagged for the changelog.
- Date, time-zone and number-format code is tested in a non-UTC zone.
- Accessibility kept: keyboard use, ARIA roles and labels; UI text goes through `locale`.
- Docs updated: `docs/`, `README.md`, `llms-full.txt` and `AGENTS.md` for any prop that changed.
