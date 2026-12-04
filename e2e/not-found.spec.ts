import { checkpoint, expect, expectHeadingUncovered, test } from './fixtures'

for (const path of ['/e2e-missing-page', '/gallery', '/services/plumbing']) {
  test(`${path} shows the page-not-found page with a 404 status`, async ({
    page
  }) => {
    const response = await page.goto(path)

    expect(response?.status()).toBe(404)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Page not found' })
    ).toBeVisible()
    await expect(page).toHaveTitle(/Page not found/)
    await checkpoint(page, 'page-not-found')

    await page.getByRole('link', { name: 'Back to the home page' }).click()
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'JAI SCUDDER LTD'
    )
  })
}

test('a missing script or stylesheet returns 404, not the home page', async ({
  page
}) => {
  for (const path of ['/_astro/e2e-missing.js', '/_astro/e2e-missing.css']) {
    const response = await page.request.get(path)
    expect(response.status(), path).toBe(404)
    const body = await response.text()
    expect(body, path).toContain('Page not found')
    expect(body, path).not.toContain('id="gallery"')
  }
})

test('the navigation on the page-not-found page leads back to the site @desktop', async ({
  page
}) => {
  await page.goto('/e2e-missing-page')

  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Contact', exact: true })
    .click()

  await expect(page).toHaveURL('/#contact')
  await expectHeadingUncovered(
    page.getByRole('heading', { level: 2, name: 'Contact Us', exact: true })
  )
})

test('the page-not-found page offers the phone numbers @mobile', async ({
  page
}) => {
  await page.goto('/e2e-missing-page')

  await expect(
    page.getByRole('main').getByRole('link', { name: '07581 398859' })
  ).toHaveAttribute('href', 'tel:07581398859')
})
