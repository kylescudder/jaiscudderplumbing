import { expect, test } from './fixtures'

// The business's public phone numbers and email address. A change here must
// be deliberate: these links are how customers reach the business.
const contactLinks = [
  { text: '07581 398859', href: 'tel:07581398859' },
  { text: '01323 899839', href: 'tel:01323899839' },
  {
    text: 'mail@jaiscudderplumbing.co.uk',
    href: 'mailto:mail@jaiscudderplumbing.co.uk'
  }
]

const areas = [
  { name: 'Contact Us section', selector: '#contact' },
  { name: 'footer', selector: 'footer' }
]

for (const area of areas) {
  test(`visitors can call or email the business from the ${area.name}`, async ({
    page
  }) => {
    await page.goto('/')
    const container = page.locator(area.selector)

    for (const { text, href } of contactLinks) {
      const link = container.getByRole('link', { name: text, exact: true })
      await link.scrollIntoViewIfNeeded()
      await expect(link).toBeVisible()
      await expect(link).toHaveAttribute('href', href)
    }
    await expect(container.locator('a[href^="tel:"]')).toHaveCount(2)
    await expect(container.locator('a[href^="mailto:"]')).toHaveCount(1)
  })
}
