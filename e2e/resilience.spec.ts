import {
  expect,
  expectHeadingUncovered,
  test,
  waitForGallery
} from './fixtures'

test('the site stays usable when Google Fonts cannot be reached', async ({
  page
}) => {
  let blockedFontRequests = 0
  await page.route('https://fonts.googleapis.com/**', (route) => {
    blockedFontRequests += 1
    return route.abort()
  })

  await page.goto('/')
  // The page really asked Google Fonts for its font and was refused.
  expect(blockedFontRequests).toBeGreaterThan(0)
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'JAI SCUDDER LTD'
  )
  await expect(
    page.locator('#contact').getByRole('link', { name: '07581 398859' })
  ).toHaveAttribute('href', 'tel:07581398859')

  await waitForGallery(page)
  await page.getByRole('button', { name: 'Open the Kitchens gallery' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Kitchens gallery' })
  ).toBeVisible()
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('contact details and section links still work', async ({ page }) => {
    await page.goto('/')

    await expect(
      page.locator('#contact').getByRole('link', {
        name: 'mail@jaiscudderplumbing.co.uk'
      })
    ).toHaveAttribute('href', 'mailto:mail@jaiscudderplumbing.co.uk')

    await page
      .locator('footer')
      .getByRole('link', { name: 'Contact Us', exact: true })
      .click()
    await expect(page).toHaveURL(/#contact$/)
    await expectHeadingUncovered(
      page.getByRole('heading', { level: 2, name: 'Contact Us', exact: true })
    )
  })
})
