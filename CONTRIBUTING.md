# Development checks

Use Bun 1.4.4 and install the committed dependencies with
`bun install --frozen-lockfile`. This also installs the shared Husky hook.

Before committing, stage the changes you intend to include. The pre-commit
hook checks only staged files with Prettier; it does not rewrite files. Other
work in the same file stays unstaged. Unsupported file types and paths excluded
by `.prettierignore` are skipped.

Run `bun run format` to format the repository, or
`bunx --no-install prettier --write path/to/file` to format one file, then stage
it again. `bun run format:check` checks the full repository.

CI remains the authority for full formatting, type checks, builds and existing
automated tests. React apps also run `bun run lint`; static Astro sites use
`bun run typecheck`. These broader checks do not run in the pre-commit hook.

Container builds disable hook installation with `HUSKY=0` (or skip lifecycle
scripts). Dependencies are installed explicitly after pulling changes; there
is no automatic post-merge install.

# Tests

`bun run check:tests` rejects committed `.only`, `.skip`, `.todo` and
`.fixme` tests (and skipped Python tests). Fix or delete a test instead.

`bun run test:e2e` runs the Playwright suite in `e2e/` from a clean checkout:
run `bunx --no-install playwright install chromium` once, then the script
builds the site and serves it on a free port with `e2e/serve-dist.ts`, which
answers like the production Caddyfile. After Playwright passes,
`e2e/verify-results.ts` fails the run if any test failed, was skipped or was
flaky, or if fewer than `MINIMUM_TESTS` passed. Raise that number when you
add tests.

CI runs the same suite against the production image:

```sh
docker build -t jaiscudderplumbing:e2e .
bun run test:e2e:image jaiscudderplumbing:e2e
```

Tests only reach the local site. `e2e/fixtures.ts` stubs Google Fonts and
fails a test on any other outbound request, page error or failed request.
Reports are written to `playwright-report/`, `test-results/` and
`artifacts/e2e/`.
