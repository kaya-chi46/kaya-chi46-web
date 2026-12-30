import { cancelAnimations, prefersReducedMotion } from './motion'
import type { XmasDay } from '~/types/xmas2026'

// One shape and one palette per day, in December order.
const giftStyles = [
  { shape: 'is-shape-cross-tl', color: 'is-color-green' },
  { shape: 'is-shape-stripes', color: 'is-color-yellow' },
  { shape: 'is-shape-cross-br', color: 'is-color-red' },
  { shape: 'is-shape-ribbon-tr', color: 'is-color-green' },
  { shape: 'is-shape-stripes', color: 'is-color-yellow' },
  { shape: 'is-shape-ribbon-tl', color: 'is-color-red' },
  { shape: 'is-shape-cross-br', color: 'is-color-green' },
  { shape: 'is-shape-ribbon-tl', color: 'is-color-yellow' },
  { shape: 'is-shape-cross-tl', color: 'is-color-red' },
  { shape: 'is-shape-stripes', color: 'is-color-green' },
  { shape: 'is-shape-ribbon-tr', color: 'is-color-red' },
  { shape: 'is-shape-cross-br', color: 'is-color-yellow' },
  { shape: 'is-shape-stripes', color: 'is-color-green' },
  { shape: 'is-shape-ribbon-tr', color: 'is-color-red' },
  { shape: 'is-shape-ribbon-tl', color: 'is-color-yellow' },
  { shape: 'is-shape-cross-tl', color: 'is-color-green' },
  { shape: 'is-shape-ribbon-tl', color: 'is-color-red' },
  { shape: 'is-shape-cross-tl', color: 'is-color-yellow' },
  { shape: 'is-shape-cross-br', color: 'is-color-green' },
  { shape: 'is-shape-stripes', color: 'is-color-red' },
  { shape: 'is-shape-ribbon-tr', color: 'is-color-yellow' },
  { shape: 'is-shape-ribbon-tl', color: 'is-color-green' },
  { shape: 'is-shape-cross-br', color: 'is-color-red' },
  { shape: 'is-shape-ribbon-tr', color: 'is-color-yellow' },
  { shape: 'is-shape-cross-tl', color: 'is-color-red' },
]

const openedSongsStorageKey = 'xmas2026:opened-songs'

type ReleasedDays = () => XmasDay[] | null | undefined
export type GiftOrigin = { x: string; y: string }
type Opening = GiftOrigin & { delay: number; burst: boolean }

function useCalendarDays(
  releasedDays: ReleasedDays,
  openedSongs: Set<string>,
  openings: Map<string, Opening>,
) {
  const calendarByDate = computed(
    () => new Map(releasedDays()?.map((day) => [day.date, day])),
  )
  return computed(() =>
    giftStyles.map((gift, index) => {
      const number = index + 1
      const label = String(number).padStart(2, '0')
      const date = `2026-12-${label}`
      const songs = calendarByDate.value.get(date)?.songs
      const slots = (songs?.length ? songs : [null]).map((song, index) => {
        const key = `${date}:${index}`
        const opening = openings.get(key)
        const opened =
          !!song && openedSongs.has(key) && (!opening || opening.burst)
        return {
          key,
          index,
          song,
          opening,
          opened,
          images: opened ? song.images : [],
          period: index === 0 ? 'AM' : 'PM',
        }
      })
      const hasPair = slots.length > 1
      const opened = slots.some((slot) => slot.opened)
      const split = hasPair && opened
      const framed = hasPair && slots.every((slot) => slot.images.length)
      const visibleSlots = split
        ? slots
        : [slots.find((slot) => slot.song) ?? slots[0]]
      return {
        number,
        label,
        date,
        gift,
        slots,
        hasPair,
        opened,
        split,
        framed,
        visibleSlots,
      }
    }),
  )
}

export type CalendarDay = ReturnType<typeof useCalendarDays>['value'][number]
export type GiftSlot = CalendarDay['slots'][number]

export function useXmasCalendar(
  releasedDays: ReleasedDays,
  calendar: Ref<HTMLElement | null>,
) {
  const openedSongs = reactive(new Set<string>())
  const openings = reactive(new Map<string, Opening>())
  const openedSongsRestored = ref(false)
  const days = useCalendarDays(releasedDays, openedSongs, openings)
  const releasedSlots = computed(() =>
    days.value.flatMap((day) => day.slots.filter((slot) => slot.song)),
  )
  const hasReleasedSongs = computed(() => releasedSlots.value.length > 0)
  const hasOpenedSongs = computed(() =>
    releasedSlots.value.some(({ key }) => openedSongs.has(key)),
  )
  const calendarRowCount = computed(() => {
    const columns = 5
    let cells = 0
    for (const { hasPair } of days.value) {
      const span = hasPair ? 2 : 1
      const cellsUsed = cells % columns
      if (cellsUsed + span > columns) {
        cells += columns - cellsUsed
      }
      cells += span
    }
    return Math.ceil(cells / columns)
  })

  onMounted(() => {
    try {
      const savedSongs = sessionStorage.getItem(openedSongsStorageKey)
      const saved: unknown = JSON.parse(
        savedSongs ?? sessionStorage.getItem('xmas2026:opened-dates') ?? '[]',
      )
      if (Array.isArray(saved)) {
        for (const key of saved) {
          if (typeof key === 'string') {
            // Date-only history cannot tell whether the second song was open.
            openedSongs.add(savedSongs === null ? `${key}:0` : key)
          }
        }
      }
    } catch {
      // Opening boxes still works in memory if session storage is unavailable.
    }
    openedSongsRestored.value = true
  })

  function saveOpenedSongs(keys = [...openedSongs]) {
    try {
      sessionStorage.setItem(openedSongsStorageKey, JSON.stringify(keys))
    } catch {
      // The open state is still available until the page is reloaded.
    }
  }

  function releaseGift(key: string) {
    const opening = openings.get(key)
    if (opening) {
      opening.burst = true
    }
  }

  const batchInterval = 80
  const closingBoxes = ref(false)

  function toggleReleasedDays(event: MouseEvent) {
    const motion = !prefersReducedMotion()
    if (motion) {
      const button = event.currentTarget as HTMLButtonElement
      const icon = button.querySelector('.xmas-gift-icon')
      const closing = hasOpenedSongs.value
      cancelAnimations(icon)
      icon?.animate(
        {
          transform: (closing ? [1, 1.2, 0.85, 1] : [1, 0.8, 1.25, 1]).map(
            (scale) => `scale(${scale})`,
          ),
          offset: closing ? [0, 0.3, 0.6, 1] : [0, 0.18, 0.46, 1],
        },
        { duration: closing ? 400 : 500, easing: 'ease-in-out' },
      )
    }

    if (hasOpenedSongs.value) {
      closeGiftBoxes(motion)
      return
    }

    let delay = 0
    for (const day of days.value) {
      const count = openGiftBoxes(day, day.slots, motion, undefined, delay)
      delay += count * batchInterval
    }
    saveOpenedSongs()
  }

  async function closeGiftBoxes(motion: boolean) {
    // Cancel queued boxes without briefly revealing them.
    for (const [key, opening] of openings) {
      if (!opening.burst) openedSongs.delete(key)
    }
    openings.clear()
    saveOpenedSongs([])

    const boxes = motion
      ? Array.from(calendar.value?.querySelectorAll('.is-opened') ?? [])
      : []
    if (!boxes.length) {
      openedSongs.clear()
      return
    }

    closingBoxes.value = true
    const animate = (scales: number[], duration: number) =>
      Promise.allSettled(
        boxes.map(
          (box) =>
            box.animate(
              scales.map((scale) => ({
                transform: `scale(${scale})`,
                easing: 'ease-in-out',
              })),
              duration,
            ).finished,
        ),
      )

    await animate([1, 1.04, 0.86], 240)
    openedSongs.clear()
    await animate([0.86, 1], 160)
    closingBoxes.value = false
  }

  function openGiftBoxes(
    day: CalendarDay,
    slots: GiftSlot[],
    motion: boolean,
    origin?: GiftOrigin,
    batchDelay?: number,
  ) {
    const ready = slots.filter(
      (slot) => slot.song && !openedSongs.has(slot.key),
    )
    ready.forEach((slot, index) => {
      openedSongs.add(slot.key)
      if (motion) {
        const x = day.hasPair
          ? slot.index === 0
            ? 'calc(25% - var(--calendar-gap) / 4)'
            : 'calc(75% + var(--calendar-gap) / 4)'
          : '50%'
        const point = index === 0 && origin ? origin : { x, y: '50%' }
        // The second button mounts after the first 90ms compression ends.
        const delay =
          batchDelay === undefined
            ? index * 240
            : index === 0
              ? batchDelay
              : batchInterval - 90
        openings.set(slot.key, { ...point, delay, burst: false })
      }
    })
    return ready.length
  }

  function openDayGifts(day: CalendarDay, slot: GiftSlot, origin?: GiftOrigin) {
    openGiftBoxes(
      day,
      day.split ? [slot] : day.slots,
      !prefersReducedMotion(),
      origin,
    )
    saveOpenedSongs()
  }

  return {
    days,
    calendarRowCount,
    hasReleasedSongs,
    hasOpenedSongs,
    openedSongsRestored,
    closingBoxes,
    toggleReleasedDays,
    releaseGift,
    openings,
    openDayGifts,
  }
}

export function boxLabel(day: CalendarDay, slot: GiftSlot) {
  const date = `12月${day.number}日${day.split ? ` ${slot.period}` : ''}`
  if (!slot.song) {
    return `${date}、公開前`
  }
  return `${date}${slot.opened ? 'の曲詳細を開く' : 'のプレゼントを開ける'}`
}
