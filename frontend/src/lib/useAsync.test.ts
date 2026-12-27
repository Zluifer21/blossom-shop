import { act, renderHook, waitFor } from '@testing-library/react'
import { useAsync } from './useAsync'

describe('useAsync', () => {
  it('keeps the previous data while a new key loads', async () => {
    const { result, rerender } = renderHook(({ key }) => useAsync(async () => `result ${key}`, key), {
      initialProps: { key: 'a' },
    })
    await waitFor(() => expect(result.current.data).toBe('result a'))

    rerender({ key: 'b' })
    expect(result.current.loading).toBe(true)
    expect(result.current.data).toBe('result a')

    await waitFor(() => expect(result.current.data).toBe('result b'))
    expect(result.current.loading).toBe(false)
  })

  it('clears the error while retrying', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue('ok')
    const { result } = renderHook(() => useAsync<string>(load, 'key'))
    await waitFor(() => expect(result.current.error).toBe('offline'))

    act(() => result.current.reload())
    expect(result.current.error).toBeNull()
    expect(result.current.loading).toBe(true)

    await waitFor(() => expect(result.current.data).toBe('ok'))
  })
})
