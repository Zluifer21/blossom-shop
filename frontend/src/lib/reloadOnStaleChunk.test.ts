import { reloadOnStaleChunk } from './reloadOnStaleChunk'

describe('reloadOnStaleChunk', () => {
  it('reloads once, not in a loop', () => {
    const reload = vi.fn()
    const stop = reloadOnStaleChunk(reload)

    window.dispatchEvent(new Event('vite:preloadError'))
    window.dispatchEvent(new Event('vite:preloadError'))
    stop()

    expect(reload).toHaveBeenCalledTimes(1)
  })
})
