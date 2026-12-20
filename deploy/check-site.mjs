import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const root = 'dist'
const html = readFileSync(join(root, 'index.html'), 'utf8')
assert(html.includes('JAI SCUDDER LTD'), 'Missing site heading')
assert(
  html.includes('mailto:mail@jaiscudderplumbing.co.uk'),
  'Missing email link'
)
assert(
  html.includes('href="https://jaiscudderplumbing.co.uk/"'),
  'Wrong canonical URL'
)
assert(html.includes('<astro-island'), 'Interactive gallery was not built')
const notFound = readFileSync(join(root, '404.html'), 'utf8')
assert(notFound.includes('Page not found'), 'Missing page-not-found page')
assert(notFound.includes('noindex'), 'Page-not-found page is indexable')

// Use the directory entry's type rather than stat-then-read on the same path.
function inspect(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) inspect(path)
    else if (/\.(html|css|js)$/.test(path)) {
      const content = readFileSync(path, 'utf8')
      for (const [, asset] of content.matchAll(
        /\/(\_astro\/[A-Za-z0-9_.-]+)/g
      )) {
        assert(statSync(join(root, asset)).isFile(), `Missing asset: ${asset}`)
      }
    }
  }
}
inspect(root)
console.log(
  'Built page, page-not-found page, canonical URL, contact links, gallery and asset references verified.'
)
