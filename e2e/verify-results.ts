import { readFileSync } from 'node:fs'

// Runs after `playwright test` passes. Playwright exits 0 when tests are
// skipped or when fewer tests exist than expected, so this check fails the
// run if any test failed, was skipped or flaky, or if tests went missing.
// Raise MINIMUM_TESTS when adding tests; lower it only when removing a test
// on purpose.
const MINIMUM_TESTS = 54

const resultsPath = 'artifacts/e2e/results.json'
const report = JSON.parse(readFileSync(resultsPath, 'utf8')) as {
  stats: {
    expected: number
    unexpected: number
    skipped: number
    flaky: number
  }
  errors: unknown[]
}
const { expected, unexpected, skipped, flaky } = report.stats

const problems = [
  unexpected > 0 && `${unexpected} failed`,
  skipped > 0 && `${skipped} skipped`,
  flaky > 0 && `${flaky} flaky`,
  report.errors.length > 0 && `${report.errors.length} run errors`,
  expected < MINIMUM_TESTS &&
    `only ${expected} passed, expected at least ${MINIMUM_TESTS}`
].filter(Boolean)

if (problems.length > 0) {
  console.error(`E2E results check failed: ${problems.join(', ')}.`)
  process.exit(1)
}
console.log(
  `E2E results check passed: ${expected} passed, 0 failed, 0 skipped, 0 flaky (minimum ${MINIMUM_TESTS}).`
)
