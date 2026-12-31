export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')

  const { days, refreshAfterMs } = await getXmasReleaseState()
  if (refreshAfterMs !== null) {
    setResponseHeader(event, 'X-Xmas-Refresh-After-Ms', String(refreshAfterMs))
  }
  return days.map(toPublicXmasDay)
})
