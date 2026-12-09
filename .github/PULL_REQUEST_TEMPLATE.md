<!--
One pull request = one bug fix OR one feature. If you found several problems, open one PR for each.
Small PRs are reviewed and merged faster. Please read CONTRIBUTING.md first.
-->

## What does this PR do?

<!-- One or two sentences. Name the single bug or feature this PR covers. -->

Fixes #<!-- issue number. For anything bigger than a small fix, please open an issue first. -->

## Type of change

- [ ] 🐛 Bug fix (no public API change)
- [ ] ✨ New feature (additive, nothing existing changes)
- [ ] 💥 Behaviour or API change that affects existing users
- [ ] 📝 Docs only
- [ ] 🧪 Tests / tooling / CI only
- [ ] ♻️ Refactor (no behaviour change)

## Why is this needed?

<!-- The problem, who runs into it, and how to see it. For a bug: what happens now, and what should happen? -->

## What changed?

<!-- A short list of the changes. Mention the main files or modules touched. -->

-

## How can a reviewer test it?

<!-- Steps, a code snippet, or the test that proves it. For a bug, the new test must fail on `main` and pass on this branch. -->

```tsx

```

## Screenshots or recording (UI changes)

<!-- Before / after. Delete this section if there is no visual change. -->

## Behaviour changes for existing users

<!-- Anything that behaves differently for people already using the package: output formats, defaults, types, prop names.
Write "None" if there are none. Changes listed here go into the changelog. -->

None

## Checklist

- [ ] This PR covers **one** bug or feature only (unrelated fixes are in separate PRs)
- [ ] `pnpm typecheck`, `pnpm test` and `pnpm build` pass locally
- [ ] I added or updated tests; a bug-fix test fails without my change
- [ ] Date, time-zone or number-format changes are tested in at least one non-UTC time zone
- [ ] New UI text is in `src/grid/locale.ts` (nothing hard-coded in English) and new styles use `--tenag-*` variables
- [ ] New or changed props are typed, and documented in `docs/`, `README.md`, `llms-full.txt` and `AGENTS.md`
- [ ] Keyboard use and screen-reader labels still work for any UI I touched
- [ ] Commit messages follow Conventional Commits (`fix:`, `feat:`, `docs:`, `test:`, `refactor:`, `chore:`)

## Notes for the reviewer

<!-- Trade-offs, things you are unsure about, follow-ups you left out on purpose. -->
