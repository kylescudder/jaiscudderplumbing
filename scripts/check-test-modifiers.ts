import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Rejects committed focused, skipped or placeholder tests in every suite the
// repository runs: Playwright (e2e/), node:test (deploy/**/*.test.mjs) and
// unittest (deploy/test_*.py). Fix or delete a test rather than skipping it.
const javascript = /\.(only|skip|todo|fixme|skipIf|todoIf)\s*\(/
const python =
  /unittest\.skip|\.skipTest\s*\(|expectedFailure|pytest\.mark\.(skip|xfail)/

const files = [
  ...readdirSync('e2e', { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.[cm]?[jt]s$/.test(name))
    .map((name) => join('e2e', name)),
  ...readdirSync('deploy', { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.test\.[cm]?js$|(^|\/)test_[^/]*\.py$/.test(name))
    .map((name) => join('deploy', name))
]

const findings: string[] = []
for (const file of files) {
  const pattern = file.endsWith('.py') ? python : javascript
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, index) => {
      if (pattern.test(line))
        findings.push(`${file}:${index + 1}: ${line.trim()}`)
    })
}

if (findings.length > 0) {
  console.error('Focused, skipped or placeholder tests are not allowed:')
  for (const finding of findings) console.error(`  ${finding}`)
  process.exit(1)
}
console.log(`No focused or skipped tests in ${files.length} test files.`)
