/**
 * The free hosting puts the API to sleep when idle and takes a minute or two to start it again.
 * This waits for it and tells the UI, so the visitor doesn't think the app is broken.
 */
export const wakeSettings = { intervalMs: 3000, deadlineMs: 150_000 }

let waking = false
let pending: Promise<boolean> | null = null
const listeners = new Set<() => void>()

function setWaking(value: boolean) {
  waking = value
  listeners.forEach((listener) => listener())
}

export const isWaking = () => waking

export function subscribeToWaking(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** Resolves true once the probe succeeds, false after the deadline. Concurrent callers share one wait. */
export function waitForServer(probe: () => Promise<unknown>): Promise<boolean> {
  pending ??= poll(probe).finally(() => {
    pending = null
    setWaking(false)
  })
  return pending
}

async function poll(probe: () => Promise<unknown>): Promise<boolean> {
  setWaking(true)
  const deadline = Date.now() + wakeSettings.deadlineMs
  while (Date.now() < deadline) {
    try {
      await probe()
      return true
    } catch {
      await new Promise((resolve) => setTimeout(resolve, wakeSettings.intervalMs))
    }
  }
  return false
}
