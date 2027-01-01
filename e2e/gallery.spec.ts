import type { Locator, Page } from '@playwright/test'
import { checkpoint, expect, test, waitForGallery } from './fixtures'

const galleries = [
  { name: 'Bathrooms', photos: 32 },
  { name: 'Kitchens', photos: 23 }
]

// Photos are built to /_astro/PicN.<hash>.jpg.
const photo = (n: number) => new RegExp(`/Pic${n}\\.[^/]*\\.jpg$`)

const galleryCard = (page: Page, name: string) =>
  page.getByRole('button', { name: `Open the ${name} gallery` })
const galleryDialog = (page: Page, name: string) =>
  page.getByRole('dialog', { name: `${name} gallery` })
const thumbnails = (dialog: Locator) =>
  dialog.getByRole('navigation', { name: 'Thumbnail Navigation' })

// The photo the visitor is looking at: the carousel slide that sits exactly
// in the frame and has finished loading. The carousel loops, so it also
// renders off-screen clones of slides, and it ignores clicks while a slide
// is still moving, as it does for a visitor. Waiting for a settled, loaded
// photo covers both.
const shownPhoto = (page: Page) =>
  page.evaluate(() => {
    const frame = document
      .querySelector('.image-gallery-slides')
      ?.getBoundingClientRect()
    if (!frame) return null
    for (const image of document.querySelectorAll<HTMLImageElement>(
      '.image-gallery-slide img'
    )) {
      const box = image.closest('.image-gallery-slide')!.getBoundingClientRect()
      if (Math.abs(box.left - frame.left) < 1) {
        return image.complete && image.naturalWidth > 0
          ? image.getAttribute('src')
          : `${image.getAttribute('src')} (not loaded)`
      }
    }
    return null
  })

async function expectCurrentPhoto(page: Page, n: number) {
  await expect.poll(() => shownPhoto(page)).toMatch(photo(n))
}

// react-image-gallery ignores slide clicks for about half a second after a
// slide starts (its slide duration plus a margin). A click sent as soon as the
// photo looks settled can be dropped, which made this spec flaky on mobile.
// Each slide click waits that window out before the next step.
const SLIDE_SETTLE_MS = 1000

async function clickSlideControl(locator: Locator) {
  await locator.click()
  await locator.page().waitForTimeout(SLIDE_SETTLE_MS)
}

async function openGallery(page: Page, name: string) {
  await page.goto('/')
  await waitForGallery(page)
  const card = galleryCard(page, name)
  await card.scrollIntoViewIfNeeded()
  await card.click()
  const dialog = galleryDialog(page, name)
  await expect(dialog).toBeVisible()
  return dialog
}

for (const { name, photos } of galleries) {
  test(`visitors can browse the ${name} photos and close the gallery`, async ({
    page
  }) => {
    const dialog = await openGallery(page, name)

    await expectCurrentPhoto(page, 1)
    await expect(thumbnails(dialog).getByRole('button')).toHaveCount(photos)

    await clickSlideControl(dialog.getByRole('button', { name: 'Next Slide' }))
    await expectCurrentPhoto(page, 2)
    await clickSlideControl(
      dialog.getByRole('button', { name: 'Previous Slide' })
    )
    await expectCurrentPhoto(page, 1)
    // The photos loop: back from the first is the last, and on again from
    // the last is the first.
    await clickSlideControl(
      dialog.getByRole('button', { name: 'Previous Slide' })
    )
    await expectCurrentPhoto(page, photos)
    await clickSlideControl(dialog.getByRole('button', { name: 'Next Slide' }))
    await expectCurrentPhoto(page, 1)

    await clickSlideControl(
      thumbnails(dialog).getByRole('button', {
        name: 'Go to Slide 3',
        exact: true
      })
    )
    await expectCurrentPhoto(page, 3)
    await checkpoint(page, 'third-photo-selected')

    await dialog.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(dialog).toBeHidden()
    await expect(galleryCard(page, name)).toBeVisible()
  })
}

test('opening another gallery starts from its first photo', async ({
  page
}) => {
  const bathrooms = await openGallery(page, 'Bathrooms')
  await bathrooms.getByRole('button', { name: 'Next Slide' }).click()
  await expectCurrentPhoto(page, 2)
  await bathrooms.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(bathrooms).toBeHidden()

  await galleryCard(page, 'Kitchens').click()
  const kitchens = galleryDialog(page, 'Kitchens')
  await expect(kitchens).toBeVisible()
  await expectCurrentPhoto(page, 1)
  await expect(thumbnails(kitchens).getByRole('button')).toHaveCount(23)
})

test('keyboard users can open, browse and close a gallery @desktop', async ({
  page
}) => {
  await page.goto('/')
  await waitForGallery(page)

  // Start from the Gallery heading so Tab follows the page's real tab order.
  await page.getByRole('heading', { level: 2, name: 'Gallery' }).click()
  await page.keyboard.press('Tab')
  const card = galleryCard(page, 'Bathrooms')
  await expect(card).toBeFocused()

  await page.keyboard.press('Enter')
  const dialog = galleryDialog(page, 'Bathrooms')
  await expect(dialog).toBeVisible()
  await expect(
    dialog.getByRole('button', { name: 'Close', exact: true })
  ).toBeFocused()

  await page.keyboard.press('ArrowRight')
  await expectCurrentPhoto(page, 2)
  await checkpoint(page, 'opened-and-browsed-with-keyboard')

  // Focus stays inside the open gallery.
  for (const key of ['Shift+Tab', 'Tab', 'Tab']) {
    await page.keyboard.press(key)
    expect(
      await dialog.evaluate((element) =>
        element.contains(document.activeElement)
      )
    ).toBe(true)
  }

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(card).toBeFocused()
})
