import type { XmasDay, XmasSong } from '../../types/xmas2026'

interface CalendarSong extends Omit<XmasSong, 'images'> {
  publishAt?: string
  images: { fileName: string; alt: string }[]
}

interface Calendar {
  defaultPublishTime: string
  days: { date: string; songs: CalendarSong[] }[]
}

export function useXmasAssets() {
  return useStorage('assets:server:xmas2026')
}

export async function getXmasReleaseState(now = Date.now()) {
  const calendar = await useXmasAssets().getItem<Calendar>('calendar.json')
  if (!calendar) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Calendar data unavailable',
    })
  }

  const days: XmasDay<CalendarSong>[] = []
  let nextReleaseAt = Infinity
  for (const { date, songs } of calendar.days) {
    // The site's default release time is in Japan Standard Time.
    const defaultPublishAt = `${date}T${calendar.defaultPublishTime}:00+09:00`
    const releasedSongs = songs.map((song) => {
      const releaseAt = Date.parse(song.publishAt ?? defaultPublishAt)
      if (releaseAt > now && releaseAt < nextReleaseAt) {
        nextReleaseAt = releaseAt
      }
      return releaseAt <= now ? song : null
    })
    days.push({ date, songs: releasedSongs })
  }

  return {
    days,
    refreshAfterMs: Number.isFinite(nextReleaseAt) ? nextReleaseAt - now : null,
  }
}

export function toPublicXmasDay({
  date,
  songs,
}: XmasDay<CalendarSong>): XmasDay {
  return {
    date,
    songs: songs.map((song) =>
      song
        ? {
            title: song.title,
            credits: song.credits.trim(),
            comment: song.comment.trim(),
            youtubeVideoId: song.youtubeVideoId.trim(),
            images: song.images.map(({ fileName, alt }) => ({
              src: `/api/xmas2026/images/${encodeURIComponent(fileName)}`,
              alt,
            })),
          }
        : null,
    ),
  }
}
