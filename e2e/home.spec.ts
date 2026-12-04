import { expect, scrollToBottom, test } from './fixtures'

test('the home page introduces the business and every section', async ({
  page
}) => {
  await page.goto('/')

  await expect(page).toHaveTitle(
    'Jai Scudder - Plumbing and Property Maintenance'
  )
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    /JAI SCUDDER LTD\s*PLUMBING AND PROPERTY MAINTENANCE/
  )
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://jaiscudderplumbing.co.uk/'
  )
  for (const name of ['Services', 'Gallery', 'Testimonials', 'Contact Us']) {
    await expect(
      page.getByRole('heading', { level: 2, name, exact: true })
    ).toBeVisible()
  }
})

test('every image on the home page loads', async ({ page }) => {
  await page.goto('/')
  await scrollToBottom(page)

  await expect
    .poll(() =>
      page.evaluate(() => [
        document.images.length,
        ...[...document.images]
          .filter((image) => !(image.complete && image.naturalWidth > 0))
          .map((image) => image.currentSrc || image.src)
      ])
    )
    // Logo, van, six service photos and two gallery covers, none broken.
    .toEqual([10])
})

test('the home page fits the screen without sideways scrolling', async ({
  page
}) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    )
  ).toBe(true)
})
