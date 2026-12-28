const imageTypes = new Map([
  ['avif', 'image/avif'],
  ['gif', 'image/gif'],
  ['jpeg', 'image/jpeg'],
  ['jpg', 'image/jpeg'],
  ['png', 'image/png'],
  ['webp', 'image/webp'],
])

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')

  const fileName = getRouterParam(event, 'fileName', { decode: true }) ?? ''
  const contentType = imageTypes.get(
    fileName.split('.').pop()?.toLowerCase() ?? '',
  )
  if (!contentType || !/^[\w.-]+$/.test(fileName)) {
    return sendNoContent(event, 404)
  }

  const { days } = await getXmasReleaseState()
  const isReleased = days.some(({ songs }) =>
    songs.some((song) =>
      song?.images.some((image) => image.fileName === fileName),
    ),
  )
  if (!isReleased) {
    return sendNoContent(event, 404)
  }

  const image = await useXmasAssets().getItemRaw<Uint8Array>(
    `images:${fileName}`,
  )
  if (!image) {
    return sendNoContent(event, 404)
  }

  setResponseHeader(event, 'Content-Type', contentType)
  return image
})
