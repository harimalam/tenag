# Releasing

Releases are published to npm by GitHub Actions when a version tag is pushed. Nobody needs an npm login or a stored token.

## One-time setup (maintainer)

1. On npmjs.com open the package: **tenag-grid → Settings → Trusted Publisher → GitHub Actions**.
2. Enter:
   - Organization or user: `harimalam`
   - Repository: `tenag`
   - Workflow filename: `release.yml`
   - Environment: leave empty
3. Save. (Optionally, in the same settings page choose "Require two-factor authentication and disallow tokens".)

## Publish a release

```bash
git checkout main && git pull
npm version patch            # or minor / major / 1.0.0-beta.1; commits and creates the tag vX.Y.Z
git push origin main --follow-tags
```

The `Release` workflow then:

1. checks the tag is on `main` and equals the `package.json` version,
2. installs with the frozen lockfile, runs typecheck, tests and the build,
3. publishes to npm with provenance (`latest`, or `next` for prerelease versions such as `1.0.0-beta.1`),
4. creates a GitHub release with generated notes.

Follow the run in the repository's **Actions** tab. Pull requests and pushes to `main` are checked by the `CI` workflow.

## Rules

- Never reuse a version: npm refuses to publish the same version twice.
- Do not move or delete a published tag.
- Breaking changes need a major version once the package is 1.0 or later (minor while it is 0.x).
