import { test as base, expect, type Locator, type Page } from '@playwright/test'

export { expect }

const productionOrigin = 'https://jaiscudderplumbing.co.uk'

// Every test runs behind this guard. The site under test is served locally;
// the only outside services it uses are Google Fonts (stubbed with an empty
// stylesheet, so real font delivery is not verified) and the favicon, whose
// link points at the production domain. Any other outbound request, any
// uncaught page error, console error or failed same-origin request fails the
// test. A test can register its own route to simulate a service failure.
export const test = base.extend<{ siteGuard: void }>({
  siteGuard: [
    async ({ page, baseURL }, use) => {
      const origin = new URL(baseURL!).origin
      const unexpectedRequests: string[] = []
      const problems: string[] = []

      await page.route('**/*', async (route) => {
        const url = new URL(route.request().url())
        if (url.origin === origin) return route.continue()
        if (url.hostname === 'fonts.googleapis.com') {
          return route.fulfill({ contentType: 'text/css', body: '' })
        }
        if (url.hostname === 'fonts.gstatic.com') return route.abort()
        if (
          url.origin === productionOrigin &&
          url.pathname === '/favicon.ico'
        ) {
          return route.fulfill({ status: 204 })
        }
        unexpectedRequests.push(url.href)
        return route.abort('blockedbyclient')
      })

      page.on('pageerror', (error) => problems.push(`page error: ${error}`))
      page.on('console', (message) => {
        // Failed loads are reported through the response and requestfailed
        // events below, which know whether the failure was expected.
        if (
          message.type() === 'error' &&
          !message.text().startsWith('Failed to load resource')
        ) {
          problems.push(`console error: ${message.text()}`)
        }
      })
      page.on('response', (response) => {
        const request = response.request()
        if (
          response.status() >= 400 &&
          request.resourceType() !== 'document' &&
          new URL(response.url()).origin === origin
        ) {
          problems.push(`${response.status()} for ${response.url()}`)
        }
      })
      page.on('requestfailed', (request) => {
        if (new URL(request.url()).origin === origin) {
          problems.push(
            `request failed (${request.failure()?.errorText}): ${request.url()}`
          )
        }
      })

      await use()

      expect(unexpectedRequests, 'unexpected outbound requests').toEqual([])
      expect(problems, 'page errors and failed requests').toEqual([])
    },
    { auto: true }
  ]
})

// The gallery is a React island. Wait for Astro to hydrate it, otherwise a
// click can land before its handlers are attached.
export async function waitForGallery(page: Page) {
  await expect(
    page.locator('astro-island[component-url*="Gallery"]')
  ).not.toHaveAttribute('ssr')
}

// Waits until the page has stopped scrolling. A smooth scroll can sweep past
// other sections on its way, so position checks must look at where the page
// comes to rest, not at a frame on the way there.
export async function waitForScrollToSettle(page: Page) {
  let previous: number | undefined
  await expect
    .poll(
      async () => {
        const current = await page.evaluate(() => window.scrollY)
        const settled = current === previous
        previous = current
        return settled
      },
      { intervals: [150] }
    )
    .toBe(true)
}

// A section counts as reached when, once scrolling has stopped, its heading
// is on screen and not hidden behind the sticky navigation bar.
export async function expectHeadingUncovered(heading: Locator) {
  await waitForScrollToSettle(heading.page())
  const position = await heading.evaluate((element) => {
    const box = element.getBoundingClientRect()
    const hit = document.elementFromPoint(
      box.left + box.width / 2,
      box.top + Math.min(box.height / 2, 8)
    )
    return {
      onScreen: box.top >= 0 && box.bottom <= window.innerHeight,
      uncovered: hit !== null && (hit === element || element.contains(hit))
    }
  })
  expect(position).toEqual({ onScreen: true, uncovered: true })
}

export async function scrollToBottom(page: Page) {
  await page.evaluate(() =>
    window.scrollTo({ top: document.documentElement.scrollHeight })
  )
}

// Saves a screenshot of a state worth reviewing (the automatic screenshot
// only shows where a test ended) and attaches it to the report.
export async function checkpoint(page: Page, name: string) {
  const info = test.info()
  const path = info.outputPath(`${name}.png`)
  await page.screenshot({ path })
  await info.attach(name, { path, contentType: 'image/png' })
}
