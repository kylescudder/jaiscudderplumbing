import { useEffect, useRef, useState } from 'react'
import ImageGallery from 'react-image-gallery'
import type { GalleryItem } from '../data/galleries'
import 'react-image-gallery/styles/image-gallery.css'

const focusableSelector =
  'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'

const Gallery = ({ galleries }: { galleries: GalleryItem[] }) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([])
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const lastOpenedRef = useRef<number | null>(null)
  const selectedGallery =
    selectedIndex === null ? null : galleries[selectedIndex]

  const formatImagesForGallery = (images: any[]) => {
    return images.map((img) => ({
      original: img.src,
      thumbnail: img.src,
      originalAlt: img.alt || '',
      thumbnailAlt: img.alt || ''
    }))
  }

  // Move focus into the gallery when it opens, and back to the card that
  // opened it when it closes.
  useEffect(() => {
    if (selectedIndex !== null) {
      lastOpenedRef.current = selectedIndex
      closeRef.current?.focus()
    } else if (lastOpenedRef.current !== null) {
      cardRefs.current[lastOpenedRef.current]?.focus()
      lastOpenedRef.current = null
    }
  }, [selectedIndex])

  // Escape closes the gallery; Tab stays inside it while it is open.
  useEffect(() => {
    if (selectedIndex === null) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedIndex(null)
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const focusable = [
        ...dialogRef.current.querySelectorAll<HTMLElement>(focusableSelector)
      ].filter((element) => element.offsetParent !== null)
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (!first || !last) return
      const active = document.activeElement
      if (
        event.shiftKey &&
        (active === first || !dialogRef.current.contains(active))
      ) {
        event.preventDefault()
        last.focus()
      } else if (
        !event.shiftKey &&
        (active === last || !dialogRef.current.contains(active))
      ) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [selectedIndex])

  return (
    <section className='py-16' id='gallery'>
      <div className='container mx-auto'>
        <div className='mb-12 rounded-lg bg-red-700'>
          <div className='container mx-auto px-4'>
            <h2 className='py-6 text-center text-4xl font-bold text-white'>
              Gallery
            </h2>
          </div>
        </div>
        <div className='grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-2'>
          {galleries.map((gallery, index) => (
            <div
              key={index}
              className='group relative overflow-hidden rounded-lg shadow-lg'
            >
              <button
                type='button'
                ref={(element) => {
                  cardRefs.current[index] = element
                }}
                onClick={() => setSelectedIndex(index)}
                aria-label={`Open the ${gallery.name} gallery`}
                className='aspect-w-16 aspect-h-9 block w-full cursor-pointer focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-red-700'
              >
                <img
                  src={gallery.images[0].src}
                  alt={gallery.name}
                  className='h-full w-full object-cover transition-transform duration-300 ease-in-out group-hover:scale-110'
                />
              </button>
              <div className='pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 to-transparent opacity-0 transition-opacity duration-300 group-focus-within:opacity-100 group-hover:opacity-100'>
                <div className='absolute right-0 bottom-0 left-0 p-4 text-white'>
                  <h3 className='mb-2 text-xl font-bold'>{gallery.name}</h3>
                </div>
              </div>
            </div>
          ))}
        </div>

        {selectedGallery && (
          <div
            ref={dialogRef}
            role='dialog'
            aria-modal='true'
            aria-label={`${selectedGallery.name} gallery`}
            className='bg-opacity-90 fixed inset-0 z-50 flex items-center justify-center bg-black'
          >
            <button
              ref={closeRef}
              type='button'
              onClick={() => setSelectedIndex(null)}
              className='absolute top-4 right-4 z-50 p-4 text-white transition-colors hover:text-gray-300'
            >
              Close
            </button>
            <div className='w-full max-w-5xl'>
              <ImageGallery
                items={formatImagesForGallery(selectedGallery.images)}
                showPlayButton={false}
                showFullscreenButton={true}
                showNav={true}
                showThumbnails={true}
                useBrowserFullscreen={true}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export default Gallery
