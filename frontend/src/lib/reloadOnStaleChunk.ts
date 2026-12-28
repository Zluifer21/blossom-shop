/**
 * Each deploy renames the page chunks, so a tab opened before it asks for files that no longer exist.
 * Vite reports that with `vite:preloadError`; reloading picks up the new version.
 */
const KEY = 'shop.reloadedAt'
const MIN_GAP_MS = 10_000

export function reloadOnStaleChunk(reload: () => void = () => window.location.reload()) {
  const handler = () => {
    // At most one reload in a while, so a file that is really missing can't cause a loop.
    if (Date.now() - Number(sessionStorage.getItem(KEY)) < MIN_GAP_MS) return
    sessionStorage.setItem(KEY, String(Date.now()))
    reload()
  }
  window.addEventListener('vite:preloadError', handler)
  return () => window.removeEventListener('vite:preloadError', handler)
}
