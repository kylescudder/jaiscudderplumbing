import type { Page } from '@playwright/test'
import {
  checkpoint,
  expect,
  expectHeadingUncovered,
  scrollToBottom,
  test
} from './fixtures'

const sections = [
  { link: 'Home', heading: { level: 1, name: /JAI SCUDDER LTD/ } },
  { link: 'Services', heading: { level: 2, name: 'Services' } },
  { link: 'Gallery', heading: { level: 2, name: 'Gallery' } },
  { link: 'Testimonials', heading: { level: 2, name: 'Testimonials' } },
  { link: 'Contact', heading: { level: 2, name: 'Contact Us' } }
]

const sectionHeading = (page: Page, section: (typeof sections)[number]) =>
  page.getByRole('heading', { ...section.heading, exact: true })

const mobileMenu = (page: Page) => page.locator('#mobile-menu')
const menuButton = (page: Page) =>
  page.getByRole('button', { name: 'Toggle mobile menu' })

// The menu slides in from the left; it is fully open once its left edge
// reaches the side of the screen.
const expectMenuFullyOpen = (page: Page) =>
  expect
    .poll(() =>
      mobileMenu(page).evaluate((menu) => menu.getBoundingClientRect().left)
    )
    .toBe(0)

for (const section of sections) {
  test(`the ${section.link} link in the top navigation brings that section into view @desktop`, async ({
    page
  }) => {
    await page.goto('/')
    await scrollToBottom(page)

    await page
      .getByRole('navigation')
      .getByRole('link', { name: section.link, exact: true })
      .click()

    await expectHeadingUncovered(sectionHeading(page, section))
  })

  test(`the mobile menu takes visitors to ${section.link} and closes @mobile`, async ({
    page
  }) => {
    await page.goto('/')
    await scrollToBottom(page)

    await menuButton(page).click()
    const link = mobileMenu(page).getByRole('link', {
      name: section.link,
      exact: true
    })
    await expect(link).toBeInViewport()
    await expectMenuFullyOpen(page)
    await checkpoint(page, 'menu-open')
    await link.click()

    await expect(link).not.toBeInViewport()
    await expectHeadingUncovered(sectionHeading(page, section))
  })
}

const footerLinks = [
  { link: 'Services', heading: 'Services' },
  { link: 'Gallery', heading: 'Gallery' },
  { link: 'Testimonials', heading: 'Testimonials' },
  { link: 'Contact Us', heading: 'Contact Us' }
]

for (const { link, heading } of footerLinks) {
  test(`the ${link} quick link in the footer brings that section into view`, async ({
    page
  }) => {
    await page.goto('/')
    await scrollToBottom(page)

    await page
      .locator('footer')
      .getByRole('link', { name: link, exact: true })
      .click()

    await expectHeadingUncovered(
      page.getByRole('heading', { level: 2, name: heading, exact: true })
    )
  })
}

test('desktop visitors see the navigation links and no menu button @desktop', async ({
  page
}) => {
  await page.goto('/')

  for (const { link } of sections) {
    await expect(
      page
        .getByRole('navigation')
        .getByRole('link', { name: link, exact: true })
    ).toBeVisible()
  }
  await expect(menuButton(page)).toBeHidden()
})

test('the top navigation works from the keyboard @desktop', async ({
  page
}) => {
  await page.goto('/')
  const contact = page
    .getByRole('navigation')
    .getByRole('link', { name: 'Contact', exact: true })

  await contact.focus()
  await expect(contact).toBeFocused()
  await page.keyboard.press('Enter')

  await expectHeadingUncovered(
    page.getByRole('heading', { level: 2, name: 'Contact Us', exact: true })
  )
})

test('phone visitors get a menu button instead of the navigation links @mobile', async ({
  page
}) => {
  await page.goto('/')

  await expect(menuButton(page)).toBeVisible()
  await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false')
  await expect(
    mobileMenu(page).getByRole('link', { name: 'Contact', exact: true })
  ).not.toBeInViewport()
})

test('closing the mobile menu leaves visitors where they were @mobile', async ({
  page
}) => {
  await page.goto('/')
  await page.evaluate(() => window.scrollTo({ top: 1200 }))

  await menuButton(page).click()
  await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true')
  // Read the position once the menu is open: Playwright's click scrolls the
  // sticky menu button into view itself, which a visitor's tap does not.
  const scrollTop = await page.evaluate(() => window.scrollY)
  expect(scrollTop).toBeGreaterThan(0)

  await mobileMenu(page)
    .getByRole('button', { name: 'Close mobile menu' })
    .click()

  await expect(
    mobileMenu(page).getByRole('link', { name: 'Contact', exact: true })
  ).not.toBeInViewport()
  await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false')
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollTop)
})

test('keyboard users only reach the mobile menu when it is open @mobile', async ({
  page
}) => {
  await page.goto('/')
  const isFocusInMenu = () =>
    page.evaluate(
      () => document.activeElement?.closest('#mobile-menu') !== null
    )

  // Closed: Tab moves past the hidden menu.
  await menuButton(page).focus()
  await page.keyboard.press('Tab')
  expect(await isFocusInMenu()).toBe(false)

  // Open: focus moves into the menu, and Escape closes it again.
  await menuButton(page).focus()
  await page.keyboard.press('Enter')
  await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true')
  await expect(
    mobileMenu(page).getByRole('button', { name: 'Close mobile menu' })
  ).toBeFocused()
  await expectMenuFullyOpen(page)
  await checkpoint(page, 'menu-open-with-keyboard')

  await page.keyboard.press('Escape')
  await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false')
  await expect(menuButton(page)).toBeFocused()
  await expect(
    mobileMenu(page).getByRole('link', { name: 'Contact', exact: true })
  ).not.toBeInViewport()
})
