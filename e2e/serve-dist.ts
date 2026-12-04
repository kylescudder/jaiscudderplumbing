import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

// Serves the built site the way the production Caddyfile does: the exact file,
// then its index.html, otherwise the site's 404 page with a 404 status.
// Playwright runs it as the web server; CI runs the suite against the real
// Caddy image instead (see .github/workflows/ci.yml).
const root = fileURLToPath(new URL('../dist', import.meta.url))
const port = Number(process.env.PORT)
if (!Number.isInteger(port) || port <= 0) {
  throw new Error('Set PORT to the port the site should be served on')
}

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json'
}

const isFile = async (path: string) =>
  stat(path)
    .then((info) => info.isFile())
    .catch(() => false)

const resolveFile = async (pathname: string) => {
  let decoded: string
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return undefined
  }
  const candidates = [decoded, join(decoded, 'index.html')]
  for (const candidate of candidates) {
    const file = normalize(join(root, candidate))
    if (!file.startsWith(root + sep)) continue
    if (await isFile(file)) return file
  }
  return undefined
}

createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://127.0.0.1')
  const file = await resolveFile(pathname)

  if (!file) {
    const notFoundPage = join(root, '404.html')
    if (await isFile(notFoundPage)) {
      response.writeHead(404, { 'Content-Type': types['.html'] })
      createReadStream(notFoundPage).pipe(response)
    } else {
      response.writeHead(404)
      response.end()
    }
    return
  }

  response.writeHead(200, {
    'Content-Type': types[extname(file)] ?? 'application/octet-stream'
  })
  createReadStream(file).pipe(response)
}).listen(port, '127.0.0.1')
