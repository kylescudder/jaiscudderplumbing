import { execFileSync } from 'node:child_process'
import { defineConfig } from '@playwright/test'

// E2E_BASE_URL points the suite at an already running server, such as the
// production image in CI. Otherwise the suite builds the site and serves it
// with e2e/serve-dist.ts on a free loopback port. The port is chosen once in
// the runner process; workers inherit it through the environment.
const externalBaseURL = process.env.E2E_BASE_URL
if (!externalBaseURL && !process.env.E2E_PORT) {
  process.env.E2E_PORT = execFileSync(
    process.execPath,
    [
      '-e',
      "const s=require('node:net').createServer();s.listen(0,'127.0.0.1',()=>{process.stdout.write(String(s.address().port));s.close()})"
    ],
    { encoding: 'utf8' }
  ).trim()
}
const baseURL = externalBaseURL ?? `http://127.0.0.1:${process.env.E2E_PORT}`

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  retries: 0,
  fullyParallel: true,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['json', { outputFile: 'artifacts/e2e/results.json' }]
  ],
  use: {
    baseURL,
    screenshot: 'on',
    video: process.env.E2E_EVIDENCE === '1' ? 'on' : 'off',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure'
  },
  // Tests tagged @desktop or @mobile only exist in that project, so no test
  // is created and then skipped.
  projects: [
    {
      name: 'desktop',
      grepInvert: /@mobile/,
      use: { viewport: { width: 1440, height: 900 } }
    },
    {
      name: 'mobile',
      grepInvert: /@desktop/,
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true
      }
    }
  ],
  webServer: externalBaseURL
    ? undefined
    : {
        command: 'bun run build && bun e2e/serve-dist.ts',
        env: { PORT: process.env.E2E_PORT! },
        url: baseURL,
        reuseExistingServer: false,
        timeout: 120000
      }
})
