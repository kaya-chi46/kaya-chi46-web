import type { XmasDay } from '~/types/xmas2026'

async function fetchReleaseState(signal?: AbortSignal) {
  const response = await $fetch.raw<XmasDay[]>('/api/xmas2026', {
    signal,
    retry: 0,
    timeout: 10_000,
  })
  const refreshAfter = Number(response.headers.get('X-Xmas-Refresh-After-Ms'))
  return {
    days: response._data ?? [],
    refreshAfterMs:
      Number.isFinite(refreshAfter) && refreshAfter > 0 ? refreshAfter : null,
  }
}

const maxTimeoutMs = 2_147_483_647
const retryDelayMs = 30 * 60_000

export function useXmasReleases() {
  const request = useAsyncData('xmas2026-releases', () => fetchReleaseState())
  let releaseTimer: number | undefined
  let refreshDueAt: number | null = null
  let refreshRequest: AbortController | undefined

  onMounted(() => {
    document.addEventListener('visibilitychange', checkReleaseTime)
    scheduleReleaseCheck(request.data.value?.refreshAfterMs ?? null)
  })

  onBeforeUnmount(() => {
    window.clearTimeout(releaseTimer)
    document.removeEventListener('visibilitychange', checkReleaseTime)
    refreshRequest?.abort()
  })

  function scheduleReleaseCheck(delay: number | null) {
    refreshDueAt = delay === null ? null : Date.now() + delay
    checkReleaseTime()
  }

  function checkReleaseTime() {
    window.clearTimeout(releaseTimer)
    if (document.hidden || refreshDueAt === null || refreshRequest) {
      return
    }

    const remaining = refreshDueAt - Date.now()
    if (remaining > 0) {
      releaseTimer = window.setTimeout(
        checkReleaseTime,
        Math.min(remaining, maxTimeoutMs),
      )
      return
    }

    refreshReleasedDays()
  }

  async function refreshReleasedDays() {
    const controller = new AbortController()
    refreshRequest = controller
    let delay: number | null = retryDelayMs
    try {
      request.data.value = await fetchReleaseState(controller.signal)
      delay = request.data.value.refreshAfterMs
    } catch {
      // Keep the current calendar visible while waiting to retry.
    } finally {
      refreshRequest = undefined
      if (!controller.signal.aborted) {
        scheduleReleaseCheck(delay)
      }
    }
  }

  return request
}
