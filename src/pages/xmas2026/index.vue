<template>
  <div
    class="xmas-page"
    :class="{ 'has-details': selectedSong }"
    @keydown.esc="closeDetails"
  >
    <div class="xmas-content">
      <Transition :css="false" @enter="showDetails" @leave="hideDetails">
        <div
          v-if="selectedSong"
          id="xmas-details"
          ref="details"
          class="xmas-details"
        >
          <p class="xmas-details-header">
            <button
              ref="closeButton"
              class="xmas-action"
              type="button"
              lang="en"
              @click="closeDetails"
            >
              <MaterialSymbol icon="close" />
              Close
            </button>
          </p>

          <div ref="detailBody" class="xmas-details-body" tabindex="0">
            <Transition
              :name="songSlide"
              mode="out-in"
              @before-enter="scrollDetailsToTop"
            >
              <div :key="selectedSlot?.key" class="xmas-track">
                <article aria-labelledby="xmas-details-title">
                  <h2 id="xmas-details-title" aria-live="polite">
                    {{ selectedSong.title }}
                  </h2>

                  <p v-if="selectedSong.credits" class="xmas-song-artist">
                    {{ selectedSong.credits }}
                  </p>

                  <div class="xmas-song">
                    <p v-if="selectedSong.comment" class="xmas-song-text">
                      {{ selectedSong.comment }}
                    </p>
                    <XmasPlayer
                      v-if="selectedSong.youtubeVideoId"
                      :key="selectedSong.youtubeVideoId"
                      :video-id="selectedSong.youtubeVideoId"
                      :title="selectedSong.title"
                    />
                    <p v-else>動画リンク準備中</p>
                  </div>
                </article>
              </div>
            </Transition>
          </div>

          <div class="xmas-song-navigation" :class="songSlide">
            <nav aria-label="曲の移動">
              <button
                v-for="(target, index) in [previousSong, nextSong]"
                :key="index"
                class="xmas-action"
                type="button"
                :disabled="!target"
                @click="navigateSong(target)"
              >
                <Transition name="nav-fill">
                  <span
                    :key="selectedSlot?.key"
                    class="xmas-song-fill"
                    :class="target && days[target.dayNumber - 1].gift.color"
                    aria-hidden="true"
                  />
                </Transition>
                <MaterialSymbol
                  :icon="index === 0 ? 'arrow_back' : 'arrow_forward'"
                />
                <span class="xmas-action-label">{{
                  index === 0 ? '前の曲' : '次の曲'
                }}</span>
              </button>
            </nav>
          </div>
        </div>
      </Transition>

      <div ref="calendarPanel" class="xmas-calendar-panel">
        <div ref="calendarContent" class="xmas-calendar-content">
          <div ref="hero" class="xmas-hero" :inert="!!selectedSong">
            <header>
              <h1 lang="en">
                <span>Christmas 2026</span>
                <span>Advent Calendar</span>
              </h1>
            </header>
            <div class="xmas-hero-actions">
              <p>
                <button
                  class="xmas-action"
                  type="button"
                  :disabled="!hasReleasedSongs || closingBoxes"
                  :aria-busy="closingBoxes"
                  @click="toggleReleasedDays"
                >
                  <MaterialSymbol
                    class="xmas-gift-icon"
                    icon="featured_seasonal_and_gifts"
                  />
                  <span class="xmas-action-label"
                    ><span v-if="hasOpenedSongs">もう一回<wbr />閉じる？</span>
                    <span v-else>まとめて<wbr />開けちゃう！</span></span
                  >
                </button>
              </p>
              <p>
                <a
                  class="xmas-action"
                  href="https://www.youtube.com/playlist?list=PLaPcc3SU41_0"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MaterialSymbol icon="queue_music" />
                  <span class="xmas-action-label">再生リストを見る</span></a
                >
              </p>
            </div>
            <figure class="xmas-hero-character">
              <img
                src="~/assets/images/xmas2026/kaya_xmas2026.png"
                alt="サンタ衣装の千城かや"
                width="1020"
                height="1813"
              />
            </figure>
          </div>

          <div
            ref="calendar"
            class="xmas-calendar"
            :style="{ '--calendar-rows': calendarRowCount }"
          >
            <main>
              <ol aria-label="12月のアドベントカレンダー" role="list">
                <li
                  v-for="day in days"
                  :key="day.number"
                  class="xmas-calendar-day"
                  :class="{
                    'has-pair': day.hasPair,
                    'is-split': day.split,
                    'is-framed': day.framed,
                    'is-opened': day.opened,
                  }"
                >
                  <div
                    v-for="slot in day.visibleSlots"
                    :key="slot.key"
                    class="xmas-calendar-tile"
                  >
                    <button
                      class="xmas-calendar-card"
                      :class="[
                        !slot.images.length && [day.gift.shape, day.gift.color],
                        {
                          'can-open':
                            openedSongsRestored &&
                            slot.song &&
                            !slot.opened &&
                            !slot.opening,
                          'is-compressing': slot.opening && !slot.opening.burst,
                          'is-releasing': slot.opening?.burst,
                        },
                      ]"
                      :style="
                        slot.opening && {
                          '--opening-delay': `${slot.opening.delay}ms`,
                        }
                      "
                      type="button"
                      :disabled="!slot.song"
                      :aria-expanded="
                        slot.song ? selectedSlot?.key === slot.key : undefined
                      "
                      :aria-controls="
                        slot.song && selectedSong ? 'xmas-details' : undefined
                      "
                      :aria-label="boxLabel(day, slot)"
                      @click="openDay(day, slot, $event)"
                      @animationend.self="releaseGift(slot.key)"
                    >
                      <span v-if="slot.images.length" class="xmas-card-images">
                        <img
                          v-for="(image, index) in slot.images"
                          :key="index"
                          :src="image.src"
                          :alt="image.alt"
                          loading="lazy"
                        />
                      </span>
                      <time v-else :datetime="day.date">
                        <span
                          class="xmas-card-number"
                          :class="{
                            'has-leading-one': day.label.startsWith('1'),
                            'has-trailing-one': day.label.endsWith('1'),
                          }"
                          >{{ day.label }}</span
                        >
                      </time>
                    </button>
                  </div>
                  <template
                    v-for="slot in day.slots"
                    :key="`burst-${slot.key}`"
                  >
                    <div
                      v-if="slot.opening?.burst"
                      class="xmas-burst"
                      aria-hidden="true"
                      :style="{ left: slot.opening.x, top: slot.opening.y }"
                      @animationend.self="openings.delete(slot.key)"
                    >
                      <span
                        v-for="(particle, index) in burstParticles"
                        :key="index"
                        class="xmas-burst-particle"
                        :class="{ 'is-ribbon': particle.ribbon }"
                        :style="{
                          '--flight-x': `${particle.x}rem`,
                          '--flight-y': `${particle.y}rem`,
                          '--spin': `${particle.spin}deg`,
                        }"
                        >{{ particle.ribbon ? '' : '★' }}</span
                      >
                    </div>
                  </template>
                </li>
              </ol>
            </main>
          </div>
        </div>

        <div ref="footer" class="xmas-footer">
          <footer>
            <p><NuxtLink to="/">千城かや Webサイト</NuxtLink></p>
            <small>© Chishiro Kaya 2026</small>
          </footer>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useXmasReleases } from '~/composables/xmas2026/useXmasReleases'
import {
  useXmasCalendar,
  boxLabel,
  type CalendarDay,
  type GiftSlot,
  type GiftOrigin,
} from '~/composables/xmas2026/useXmasCalendar'
import {
  cancelAnimations,
  prefersReducedMotion,
} from '~/composables/xmas2026/motion'

interface SongPosition {
  dayNumber: number
  songIndex: number
}

definePageMeta({ layout: false })
const title = '千城かや クリスマスアドベントカレンダー2026'
const description =
  'クリスマス2026アドベントカレンダー企画！12月01日から25日まで鍵盤打楽器演奏Shortsを毎日投稿！'
const shareImage = 'https://kaya.chi46.com/img/ogp_xmas2026.png'
const imageAlt =
  '雪の結晶を背景に敬礼するサンタコスチュームを着た笑顔の千城かやと「Kaya Chishiro Presents Christmas 2026 Advent Calendar」のタイトル'

useSeoMeta({
  title,
  description,
  ogUrl: 'https://kaya.chi46.com/xmas2026/',
  ogTitle: title,
  ogDescription: description,
  ogImage: shareImage,
  ogImageType: 'image/png',
  ogImageWidth: 1600,
  ogImageHeight: 900,
  ogImageAlt: imageAlt,
  twitterTitle: title,
  twitterDescription: description,
  twitterImage: shareImage,
  twitterImageAlt: imageAlt,
})

useHead({
  link: [
    {
      rel: 'stylesheet',
      href: '//fonts.googleapis.com/css2?family=Bowlby+One&display=swap',
    },
    {
      rel: 'stylesheet',
      href: '//fonts.googleapis.com/css2?family=Cookie&display=swap',
    },
  ],
})

if (import.meta.server) {
  useResponseHeader('Cache-Control').value = 'no-store'
}

const { data: releaseState, error } = await useXmasReleases()
if (error.value) {
  throw error.value
}

const calendar = ref<HTMLDivElement | null>(null)
const {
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
} = useXmasCalendar(() => releaseState.value?.days, calendar)
const details = ref<HTMLElement | null>(null)
const calendarContent = ref<HTMLElement | null>(null)
const hero = ref<HTMLElement | null>(null)
const footer = ref<HTMLElement | null>(null)
const calendarPanel = ref<HTMLElement | null>(null)
const detailBody = ref<HTMLElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)
const songSlide = ref('song-next')
let returnTo:
  | {
      button: HTMLButtonElement
      pageLeft: number
      pageTop: number
      calendarTop: number
    }
  | undefined

const burstParticles = [
  { x: -8, y: -7, spin: -125, ribbon: false },
  { x: -4, y: -11, spin: -180, ribbon: true },
  { x: 1, y: -13, spin: 150, ribbon: false },
  { x: 6, y: -9, spin: 200, ribbon: true },
  { x: 10, y: -5, spin: 110, ribbon: false },
  { x: 9, y: 2, spin: 250, ribbon: true },
  { x: 5, y: 6, spin: 90, ribbon: false },
  { x: -6, y: 5, spin: -210, ribbon: true },
  { x: -10, y: 0, spin: -140, ribbon: false },
]
const selection = ref<SongPosition>()
const selectedDay = computed(
  () => days.value[(selection.value?.dayNumber ?? 0) - 1],
)
const selectedSlot = computed(
  () => selectedDay.value?.slots[selection.value?.songIndex ?? 0],
)
const selectedSong = computed(() => selectedSlot.value?.song)
const previousSong = computed(() => adjacentSong(-1))
const nextSong = computed(() => adjacentSong(1))

watch(
  () => selection.value?.dayNumber,
  (dayNumber) => {
    const list = calendar.value
    if (dayNumber && list && getComputedStyle(list).overflowY === 'auto') {
      list.querySelectorAll('li')[dayNumber - 1]?.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      })
    }
  },
  { flush: 'post' },
)

function adjacentSong(direction: -1 | 1): SongPosition | undefined {
  const current = selection.value
  if (!current || !selectedDay.value) {
    return
  }

  const songIndex = current.songIndex + direction
  if (selectedDay.value.slots[songIndex]?.song) {
    return { dayNumber: current.dayNumber, songIndex }
  }

  const dayNumber = current.dayNumber + direction
  const slots = days.value[dayNumber - 1]?.slots.filter((slot) => slot.song)
  const nextSlot = direction === -1 ? slots?.at(-1) : slots?.[0]
  if (nextSlot) {
    return { dayNumber, songIndex: nextSlot.index }
  }
}

async function openDay(day: CalendarDay, slot: GiftSlot, event: MouseEvent) {
  if (!slot.song || closingBoxes.value) {
    return
  }

  const button = event.currentTarget as HTMLButtonElement
  const dayElement = button.closest('.xmas-calendar-day')
  const box = dayElement?.getBoundingClientRect()
  const origin =
    event.detail > 0 && box?.width && box.height
      ? {
          x: `${((event.clientX - box.left) / box.width) * 100}%`,
          y: `${((event.clientY - box.top) / box.height) * 100}%`,
        }
      : undefined
  const position = { dayNumber: day.number, songIndex: slot.index }
  if (selection.value) {
    navigateSong(position, origin)
    return
  }

  openDayGifts(day, slot, origin)
  const before = measureCalendar()
  returnTo = {
    button,
    pageLeft: window.scrollX,
    pageTop: window.scrollY,
    calendarTop: calendar.value?.scrollTop ?? 0,
  }
  calendarPanel.value?.style.setProperty(
    '--calendar-offset',
    `${-returnTo.pageTop}px`,
  )
  selection.value = position
  await nextTick()
  window.scrollTo(0, 0)
  animateCalendar(before, box, dayElement?.getBoundingClientRect())
  closeButton.value?.focus({ preventScroll: true })
}

const panelTiming = { duration: 250, easing: 'ease-in-out' }
const hiddenDetails = { transform: 'translateX(-100%)' }
const visibleDetails = { transform: 'translateX(0)' }

function showDetails(element: Element) {
  if (!prefersReducedMotion()) {
    element.animate([hiddenDetails, visibleDetails], panelTiming)
  }
}

function hideDetails(element: Element, done: () => void) {
  if (prefersReducedMotion() || !(element instanceof HTMLElement)) {
    done()
    return
  }

  const { transform } = getComputedStyle(element)
  const scrollLeft = element.closest('.xmas-page')?.scrollLeft ?? 0
  cancelAnimations(element)
  element.inert = true
  element.style.position = 'fixed'
  element.style.inset = `0 auto 0 ${-scrollLeft}px`
  element.style.zIndex = '2'
  const leave = element.animate([{ transform }, hiddenDetails], panelTiming)
  leave.finished.then(done, done)
}

function measureCalendar() {
  return {
    list: calendar.value?.getBoundingClientRect(),
    hero: hero.value?.getBoundingClientRect(),
    footer: footer.value?.getBoundingClientRect(),
  }
}

function animateCalendar(
  previous: ReturnType<typeof measureCalendar>,
  oldDay?: DOMRect,
  newDay?: DOMRect,
) {
  const before = previous.list
  const pane = calendarPanel.value
  const list = calendar.value
  if (!pane || !list || !before?.width || prefersReducedMotion()) {
    return
  }
  cancelAnimations(pane)
  cancelAnimations(list)
  const content = calendarContent.value
  cancelAnimations(content)
  const after = list.getBoundingClientRect()
  const offset = before.left - after.left
  const scale = before.width / after.width
  const banner = hero.value
  const splitView =
    content &&
    banner &&
    getComputedStyle(content).getPropertyValue('--split-view').trim() === '1'
  const anchor = newDay?.top ?? after.top
  const dy = (oldDay?.top ?? before.top) - anchor

  cancelAnimations(banner)
  if (splitView) {
    const opening = !!selection.value
    const rect = banner.getBoundingClientRect()
    const original = previous.hero
    // The detail layout already narrowed the list. Fit the hero to the same
    // scale once, then animate their shared parent around the selected row.
    let transform = 'none'
    if (opening && original) {
      const x = after.left + (original.left - before.left) / scale - rect.left
      const y = anchor + (original.top - anchor - dy) / scale - rect.top
      transform = `translate(${x}px, ${y}px) scale(${original.width / rect.width / scale})`
    }
    const visible = { visibility: 'visible', transform, transformOrigin: '0 0' }
    const frames = [
      { ...visible, opacity: 1 },
      { ...visible, opacity: 0 },
    ]
    banner.animate(frames, {
      ...panelTiming,
      direction: opening ? 'normal' : 'reverse',
    })

    const bottom = footer.value
    if (bottom && previous.footer) {
      cancelAnimations(bottom)
      const rect = bottom.getBoundingClientRect()
      const dx =
        previous.footer.left -
        rect.left -
        offset +
        (previous.footer.width - rect.width) / 2
      bottom.animate(
        [{ transform: `translateX(${dx}px)` }, { transform: 'translateX(0)' }],
        panelTiming,
      )
    }
  } else if (banner && !selection.value) {
    banner.animate([{ opacity: 0 }, { opacity: 1 }], panelTiming)
  }

  const target = splitView ? content : list
  const bounds = target.getBoundingClientRect()
  const transformOrigin = `${after.left - bounds.left}px ${anchor - bounds.top}px`

  pane.animate(
    [
      { transform: `translateX(${offset}px)`, visibility: 'visible' },
      { transform: 'translateX(0)', visibility: 'visible' },
    ],
    panelTiming,
  )

  if (scale === 1 && dy === 0) {
    return
  }
  target.animate(
    [
      { transform: `translateY(${dy}px) scale(${scale})`, transformOrigin },
      { transform: 'translateY(0) scale(1)', transformOrigin },
    ],
    panelTiming,
  )
}

async function closeDetails() {
  if (!selection.value) {
    return
  }

  const before = measureCalendar()
  // Capture the panel width before removing the two-column layout.
  if (details.value) {
    details.value.style.width = getComputedStyle(details.value).width
  }
  const dayElement = returnTo?.button.closest('.xmas-calendar-day')
  const oldDay = dayElement?.getBoundingClientRect()
  const savedPosition = returnTo
  selection.value = undefined
  returnTo = undefined
  await nextTick()
  if (savedPosition) {
    window.scrollTo(savedPosition.pageLeft, savedPosition.pageTop)
    if (calendar.value) {
      calendar.value.scrollTop = savedPosition.calendarTop
    }
    savedPosition.button.focus({ preventScroll: true })
  }
  animateCalendar(before, oldDay, dayElement?.getBoundingClientRect())
}

function scrollDetailsToTop() {
  detailBody.value?.scrollTo({ top: 0 })
}

function navigateSong(position: SongPosition | undefined, origin?: GiftOrigin) {
  const current = selection.value
  if (!position || !current) {
    return
  }

  const delta =
    position.dayNumber - current.dayNumber ||
    position.songIndex - current.songIndex
  if (delta) {
    const day = days.value[position.dayNumber - 1]
    const slot = day.slots[position.songIndex]
    if (!slot.opened) {
      openDayGifts(day, slot, origin)
    }
    songSlide.value = delta < 0 ? 'song-previous' : 'song-next'
    selection.value = position
  }
}
</script>

<style lang="scss" scoped>
@mixin five-column-calendar {
  --calendar-columns: 5;

  width: min(100%, var(--calendar-fit-width));
}

@mixin scrollable-calendar {
  align-self: start;
  max-height: 100cqh;
  padding: 0.4rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  scroll-padding-block: 0.4rem;
}

:global(html:has(.xmas-content)) {
  scrollbar-gutter: stable;

  @media #{$device-l}, #{$device-landscape} {
    height: 100dvh;
    min-height: 0;
    scrollbar-gutter: auto;
  }
}

:global(html:has(.xmas-page.has-details)) {
  height: 100dvh;
  min-height: 0;
  overflow: hidden;

  @media #{$device-s} {
    scrollbar-gutter: auto;
  }
}

.xmas {
  &-page {
    --ink: #58211e;
    --cream: #fff5dc;
    --frame-color: #e4be82;
    --disabled-opacity: 0.45;

    display: flex;
    flex-direction: column;
    min-width: $sp-min-width;
    min-height: 100dvh;
    overflow-x: clip;
    color: var(--cream);
    background: #790808 url('~/assets/images/xmas2026/bg_xmas20260.jpg')
      center / cover fixed;

    @media #{$device-l}, #{$device-landscape} {
      height: 100dvh;
    }

    @media #{$device-l} {
      min-width: $pc-min-width;
    }

    &.has-details {
      height: 100dvh;
      overflow: clip;

      @media #{$device-s} {
        min-width: 0;
        overflow: auto hidden;
      }
    }
  }

  &-content {
    --content-padding-inline: clamp(1.6rem, 4vw, 4rem);

    display: grid;
    flex: 1;
    grid-template-columns: minmax(0, 1fr);
    min-height: 0;

    @media #{$device-l} {
      --content-padding-inline: 2vw;
      --calendar-extra: clamp(0px, 18rem - 12vw, 4vw);
      --column-gap: 2vw;
      --content-limit: 168rem;
      --outer-width: min(100vw, var(--content-limit));
      --gutter: calc(2 * var(--content-padding-inline) + var(--column-gap));
      --columns-width: calc(var(--outer-width) - var(--gutter));
      --hero-width: calc(var(--columns-width) * 0.4 - var(--calendar-extra));

      @media #{$device-landscape} {
        --column-gap: 24px;
      }
    }
  }

  &-action {
    --button-border: 1px;

    position: relative;
    display: grid;
    place-items: center;
    padding: 0;
    color: var(--ink);
    background-color: var(--cream);
    border: var(--button-border) solid;

    &-label {
      padding-inline: var(--button-height) 1.2rem;
    }

    .material-symbol {
      position: absolute;
      top: 50%;
      left: calc(-1 * var(--button-border));
      display: grid;
      place-items: center;
      width: auto;
      height: calc(100% + 2 * var(--button-border));
      aspect-ratio: 1;
      font-size: max(1.35em, 1.6rem);
      translate: 0 -50%;
    }

    &:disabled:where(:not([aria-busy='true'])) {
      opacity: var(--disabled-opacity);
    }
  }

  &-hero {
    // Keep the heading below the boot trim at 78% of the portrait height.
    --button-height: clamp(3.6rem, 4.8dvh, 4.2rem);
    --title-gap: 0.8rem;
    --actions-margin: clamp(1rem, 1.6dvh, 1.6rem);
    --actions-gap: 1rem;
    --actions-height: calc(
      2 * var(--button-height) + var(--actions-gap) + var(--actions-margin)
    );
    --title-size: min(19.5cqw, 9.5dvh);
    --title-leading: 0.9;
    --title-height: calc(
      2 * var(--title-size) * var(--title-leading) + var(--title-gap)
    );
    --caption-height: calc(var(--title-height) + var(--actions-height) + 1dvh);

    display: grid;
    grid-area: hero;
    grid-template-rows: minmax(0, 1fr) auto 1dvh;
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    text-align: center;
    text-shadow:
      0 2px 4px #520609,
      0 0 10px #520609;
    isolation: isolate;
    container-type: inline-size;

    @media #{$device-s} {
      --title-size: 11.4cqw;
      --title-gap: 3.2rem;
      --actions-margin: clamp(1.2rem, 2.6dvh, 2.2rem);
      --actions-gap: 1.4rem;

      grid-template-rows: auto auto;
      grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
      column-gap: 1rem;
      align-content: center;

      @media #{$device-landscape} {
        --title-size: 11cqw;
      }

      @media not #{$device-landscape} {
        justify-self: center;
        width: min(100%, 46rem);
      }
    }

    @media #{$device-m} {
      position: sticky;
      inset-block-start: var(--content-padding-block);
      align-self: start;
      height: calc(100dvh - 2 * var(--content-padding-block));
    }

    @media #{$device-landscape} {
      height: 100cqh;
    }

    @media #{$device-l} {
      height: min(100cqh, 82vw, 142rem);

      @media #{$device-landscape} {
        --title-size: min(var(--hero-width) * 0.195, 8.5dvh);
        --art-height: min(
          (100cqh - var(--caption-height)) / 0.8,
          var(--hero-width) * 1813 / 868,
          146rem
        );
        --art-width: calc(var(--art-height) * 868 / 1813);
        --stage-width: max(
          var(--art-width),
          22.4rem,
          var(--title-size) * 5 - 2rem
        );

        flex: none;
        width: var(--hero-width);
        height: calc(var(--art-height) * 0.8 + var(--caption-height));
        margin-inline: calc((var(--stage-width) - var(--hero-width)) / 2);
      }
    }

    header {
      grid-row: 1;
      grid-column: 1;
      align-self: end;
      padding-top: var(--title-gap);
    }

    &-actions {
      display: grid;
      grid-row: 2;
      grid-column: 1;
      gap: var(--actions-gap);
      align-self: start;
      width: min(100%, var(--stage-width, 100%), 32rem);
      margin-top: var(--actions-margin);
      font-size: clamp(1.3rem, min(5.6cqw, 2dvh), 1.6rem);
      line-height: 1.35;
      text-shadow: none;
      text-wrap: balance;

      @media #{$device-s} {
        --button-height: 4.2rem;

        grid-auto-rows: 1fr;
        width: 100%;
        font-size: clamp(1.2rem, 3.65cqw, 1.6rem);
        word-break: keep-all;
      }

      p {
        display: grid;
        min-height: var(--button-height);
      }

      .xmas-action {
        font: inherit;
        text-decoration: none;
        border-radius: calc(var(--button-height) / 2);

        @media #{$device-m}, #{$device-l} {
          box-shadow: 0 0.2rem 0.6rem rgb(54 12 22 / 25%);
        }
      }
    }

    &-character {
      position: relative;
      z-index: -1;
      grid-row: 1 / -1;
      grid-column: 1 / -1;
      align-self: start;
      height: min(98%, (100% - var(--caption-height)) / 0.8);
      pointer-events: none;

      @media #{$device-s} {
        left: 33%;
        align-self: center;
        width: min(90cqw, 40rem);
        height: auto;
        aspect-ratio: 1.55;
        overflow: clip;
        mask-image: linear-gradient(black 80%, transparent);

        @media #{$device-landscape} {
          left: 30%;
          width: 94cqw;
          aspect-ratio: 1020 / 725;
          mask-image: linear-gradient(black 70%, transparent);
        }

        &::after {
          position: absolute;
          inset: 78% 0 0;
          content: '';
          backdrop-filter: blur(5px);
          mask-image: linear-gradient(transparent, black);

          @media #{$device-landscape} {
            top: 65%;
          }
        }
      }

      @media #{$device-m} {
        width: 100%;
      }

      @media #{$device-l} {
        aspect-ratio: 1020 / 1813;
        translate: min(0px, 50cqw + var(--content-padding-inline) - 44%) 0;

        @media #{$device-landscape} {
          height: var(--art-height);

          // Align the visible left edge of the PNG with the 24px gap.
          translate: calc(2.745% + (var(--art-width) - var(--stage-width)) / 2)
            0;
        }
      }

      img {
        position: absolute;
        top: 0;
        left: 50%;
        display: block;
        width: auto;
        max-width: none;
        height: 100%;
        translate: -50% 0;

        @media #{$device-s} {
          top: -0.4rem;
          width: 105%;
          height: auto;
        }
      }
    }

    h1 {
      font-family: Cookie, $ff;
      font-size: var(--title-size);
      font-style: italic;
      font-weight: 400;
      line-height: var(--title-leading);
      color: transparent;
      text-shadow: none;
      background-image: linear-gradient(to bottom, #fffaf2, #f9d991);
      filter: drop-shadow(0 3px 12.5px rgb(54 12 22 / 52%));
      background-clip: text;
    }

    span {
      display: block;
    }
  }

  &-footer {
    padding: 1em 0;
    margin-top: auto;
    font-size: 1.2rem;
    background-color: #6c0000;

    @media #{$device-l}, #{$device-landscape} {
      flex-shrink: 0;
    }

    a {
      color: inherit;

      @media #{$device-l} {
        &:hover {
          text-decoration: none;
        }
      }
    }

    footer {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem 2rem;
      align-items: baseline;
      justify-content: center;
    }
  }

  &-calendar-card,
  &-song-fill {
    &.is-color-green {
      --outline: #587a66;
      --paper: #97b39c;
      --ribbon: #f0deb1;
      --stripe: #85a790;
      --tag: #fff0d3;
    }

    &.is-color-red {
      --outline: #a76a67;
      --paper: #d8a098;
      --ribbon: #f8e9d3;
      --stripe: #ce8e89;
      --tag: #fff2da;
    }

    &.is-color-yellow {
      --outline: #be9f70;
      --paper: #efe0bc;
      --ribbon: #a4b59a;
      --stripe: #e4cca6;
      --tag: #fffae9;
    }
  }

  &-calendar {
    --frame-shadow: #895849;
    --frame-light: #fff0ce;
    --calendar-columns: 2;
    --box-spacing: 1rem;
    --calendar-gap: calc(var(--box-spacing) - 2px);
    --calendar-row-height: calc(
      (100cqh + var(--calendar-gap)) / var(--calendar-rows)
    );
    --calendar-fit-width: calc(
      5 * var(--calendar-row-height) - var(--calendar-gap)
    );

    z-index: 1;
    grid-area: calendar;

    @media #{$device-s} {
      @media #{$device-landscape} {
        @include five-column-calendar;

        justify-self: end;
      }
    }

    @media #{$device-m} {
      @media #{$device-landscape} {
        @include scrollable-calendar;
      }
    }

    @media #{$device-l} {
      @include five-column-calendar;

      justify-self: center;

      @media #{$device-landscape} {
        order: -1;
        max-width: calc(var(--columns-width) - var(--hero-width));
      }
    }

    @media #{$device-l}, #{$device-landscape} {
      --box-spacing: clamp(0.35rem, 1.2dvh, 1rem);
    }

    ol {
      display: grid;
      grid-template-columns: repeat(var(--calendar-columns), minmax(0, 1fr));
      gap: var(--calendar-gap);
      padding: 0;
      margin: 0;
      list-style: none;
    }

    &-panel {
      display: flex;
      flex-direction: column;
      min-height: 0;
    }

    &-content {
      --split-view: 1;
      --content-padding-block: var(--content-padding-inline);

      display: grid;
      grid-template-areas: 'calendar hero';
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: clamp(1.2rem, 3vw, 4rem);
      align-items: start;
      width: 100%;
      padding: var(--content-padding-block) var(--content-padding-inline);
      margin: 0 auto;

      @media #{$device-s} {
        --split-view: 0;

        @media not #{$device-landscape} {
          grid-template-areas:
            'hero'
            'calendar';
          grid-template-columns: minmax(0, 1fr);
          gap: 2.4rem;
          padding-top: 0.6rem;
        }
      }

      @media #{$device-m} {
        grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
      }

      @media #{$device-l}, #{$device-landscape} {
        --content-padding-block: clamp(0.8rem, 2dvh, 2.4rem);

        flex: 1;
        align-items: center;
        min-height: 0;
        container-type: size;
      }

      @media #{$device-l} {
        --content-padding-block: 0.9dvh;

        grid-template-columns: minmax(0, 1fr) var(--hero-width);
        gap: var(--column-gap);
        max-width: var(--content-limit);

        @media #{$device-landscape} {
          display: flex;
          justify-content: center;
        }
      }
    }

    &-tile {
      --corner: 12%;

      display: grid;
      aspect-ratio: 1;

      &::before,
      > button {
        grid-area: 1 / 1;
      }
    }

    &-day {
      position: relative;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--calendar-gap);

      &.has-pair {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-column: span 2;
      }

      &.is-framed {
        gap: 0;

        .xmas-calendar-tile {
          aspect-ratio: auto;

          // Keep the same row height when the gap becomes a shared divider.
          &::before {
            display: block;
            padding-block-start: calc(100% - var(--calendar-gap) / 2);
            content: '';
          }

          &:first-child {
            --frame-right: 0%;
            --image-right: 2.75cqh;
          }

          &:nth-child(2) {
            --frame-left: 0%;
            --image-left: 2.75cqh;
          }
        }
      }

      &.has-pair:not(.is-split) .xmas-calendar-tile {
        --band: 20cqh;
        --band-x: 19cqh;
        --band-y: 5cqh;
        --corner: 10%;
        --diagonal: 15cqh;

        grid-column: span 2;
        aspect-ratio: auto;

        &::before {
          display: block;
          padding-block-start: calc((100% - var(--calendar-gap)) / 2);
          content: '';
        }
      }
    }

    &-card {
      position: relative;
      display: grid;
      place-items: center;
      padding: 0;
      overflow: hidden;
      color: var(--ink);
      background-color: var(--paper);
      border: 1px solid var(--outline);
      container-type: size;

      time {
        display: grid;
        place-items: center;
        font-size: 32cqh;
        line-height: 1;
      }

      &:not(.is-shape-stripes)::before,
      &:not(.is-shape-stripes)::after {
        position: absolute;
        content: '';
        background-color: var(--ribbon);
      }

      &.is-shape-cross-tl,
      &.is-shape-cross-br {
        &::before {
          top: 0;
          width: var(--band, 13cqh);
          height: 100%;
        }

        &::after {
          left: 0;
          width: 100%;
          height: var(--band, 13cqh);
        }
      }

      &.is-shape-cross-tl {
        &::before {
          left: var(--band-x, 7cqh);
        }

        &::after {
          top: var(--band-y, 9cqh);
        }
      }

      &.is-shape-cross-br {
        &::before {
          right: var(--band-x, 7cqh);
        }

        &::after {
          bottom: var(--band-y, 9cqh);
        }
      }

      &.is-shape-ribbon-tr {
        --angle: 45deg;
        --offset: calc(100% - var(--corner));
      }

      &.is-shape-ribbon-tl,
      &.is-shape-ribbon-tr {
        &::before,
        &::after {
          width: 100cqh;
          height: var(--diagonal, 11cqh);
          rotate: var(--angle, -45deg);
        }

        &::before {
          top: var(--offset, var(--corner));
          left: var(--corner);
          translate: -50% -50%;
        }

        &::after {
          right: var(--corner);
          bottom: var(--offset, var(--corner));
          translate: 50% 50%;
        }
      }

      &.is-shape-stripes {
        background-image: repeating-linear-gradient(
          135deg,
          transparent 0 5%,
          var(--stripe) 5% 7%
        );

        time {
          width: 70cqh;
          aspect-ratio: 1;
          background-color: var(--tag);
          border-radius: 50%;
        }
      }

      &:has(.xmas-card-images) {
        background-color: var(--frame-shadow);
        border: 0;

        &::before {
          inset: 1cqh var(--frame-right, 1cqh) 1cqh var(--frame-left, 1cqh);
          background-color: var(--frame-color);
        }

        &::after {
          inset: 4cqh var(--frame-right, 4cqh) 4cqh var(--frame-left, 4cqh);
          background-color: var(--frame-light);
        }
      }

      &.is-compressing {
        animation: xmas-box-compress 90ms ease-in var(--opening-delay) both;
      }

      &.is-releasing {
        animation: xmas-box-release 580ms ease-out both;
      }
    }

    @media (prefers-reduced-motion: no-preference) {
      &-card.can-open {
        animation: xmas-gift-shake 4.8s ease-in-out infinite;
      }

      &-day:nth-child(3n + 2) .can-open {
        animation-delay: -3.2s;
      }

      &-day:nth-child(3n + 3) .can-open {
        animation-delay: -1.6s;
      }
    }
  }

  &-calendar-card:not(:disabled),
  &-action:not(:disabled) {
    cursor: pointer;

    &:focus-visible {
      outline: 2px solid;
      outline-offset: 2px;
    }
  }

  &-page.has-details .xmas {
    &-content {
      grid-template-rows: minmax(0, 1fr);
      grid-template-columns: repeat(2, minmax(0, 1fr));

      @media #{$device-s} {
        grid-template-columns: 100% 100%;
        min-width: $sp-min-width;
        overflow: clip;
      }

      @media #{$device-l} {
        grid-template-columns: var(--hero-width) minmax(0, 1fr);
      }
    }

    &-hero {
      @media #{$device-m}, #{$device-l} {
        visibility: hidden;
      }
    }

    &-calendar-panel {
      @media #{$device-s} {
        position: relative;
        top: var(--calendar-offset);
        pointer-events: none;
        visibility: hidden;
      }
    }

    &-calendar-content {
      @media #{$device-m} {
        flex: 1;
        width: 200%;
        min-height: 0;
        container-type: size;
      }

      @media #{$device-l} {
        display: grid;
        width: var(--outer-width);
        margin-inline-start: calc(
          (100vw - var(--outer-width) + var(--column-gap)) / 2
        );
      }
    }

    &-calendar {
      @media #{$device-m} {
        --box-spacing: clamp(0.2rem, 1vw, 0.8rem);

        width: 50cqw;

        @include scrollable-calendar;
      }
    }

    &-footer {
      @media #{$device-m} {
        flex-shrink: 0;
        padding: clamp(0.3rem, 1.2dvh, 1.2rem);

        footer {
          gap: 0.4rem 1rem;
        }
      }
    }
  }

  &-card {
    &-number {
      font-family: 'Bowlby One', $ff;
      font-weight: 400;
      /* stylelint-disable-next-line property-no-unknown -- Trim the font's vertical space. */
      text-box: trim-both cap alphabetic;

      &.has-leading-one {
        // Balance the trailing letter spacing and the left bearing of 1.
        margin-inline-end: 0.16em;
        letter-spacing: -0.08em;
      }

      &.has-trailing-one {
        margin-inline-start: 0.14em;
      }
    }

    &-images {
      position: absolute;
      inset: 5cqh var(--frame-right, 5cqh) 5cqh var(--frame-left, 5cqh);
      z-index: 1;
      display: grid;
      grid-template-rows: minmax(0, 1fr);
      grid-auto-columns: minmax(0, 1fr);
      grid-auto-flow: column;
      gap: 0.2rem;
      padding-inline: var(--image-left, 0) var(--image-right, 0);
      background-color: var(--frame-color);

      img {
        display: block;
        width: 100%;
        height: 100%;
        min-height: 0;
        object-fit: cover;
      }
    }
  }

  &-details {
    --detail-padding-inline: clamp(0.6rem, 2vw, 2rem);

    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    line-height: 1.5;
    color: var(--ink);
    overflow-wrap: anywhere;
    background-color: var(--cream);
    border: 1px solid;

    &-body {
      min-height: 0;
      overflow: hidden auto;
      overscroll-behavior-y: contain;
    }

    &-header {
      --button-height: 6rem;

      display: grid;
      grid-template: var(--button-height) / var(--button-height);
      justify-content: end;
      padding: 0;

      button {
        --button-border: 0px;

        align-content: center;
        font-size: 1.2rem;
        line-height: 1.2;
      }

      .material-symbol {
        position: static;
        height: 1em;
        font-size: 2.4rem;
        translate: none;
      }
    }
  }

  &-track article {
    display: flex;
    flex-wrap: wrap;
    gap: 1.4rem 1rem;
    align-items: baseline;
    padding: 0.8rem var(--detail-padding-inline);

    h2 {
      font-size: clamp(1.4rem, 2.8vw, 2.4rem);
    }
  }

  &-song {
    display: grid;
    flex-basis: 100%;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.8rem;

    &-artist {
      font-size: 1.4rem;
    }

    &-navigation {
      --button-height: min(6rem, 25dvh);

      nav {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        min-height: var(--button-height);
      }

      &.song-previous {
        --wipe-end: left;
      }

      button {
        --button-border: 0px;

        font-size: clamp(1.6rem, 3vw, 1.8rem);
        line-height: 1.25;
        isolation: isolate;
        outline-offset: -3px;

        &:last-child {
          .xmas-action-label {
            padding-inline: 1.2rem var(--button-height);
          }

          .material-symbol {
            right: 0;
            left: auto;
          }
        }

        @media (prefers-reduced-motion: no-preference) {
          transition: color 0.5s ease;
        }

        &:disabled {
          color: var(--cream);
          opacity: 1;
        }
      }
    }

    &-fill {
      --inactive: color-mix(
        in srgb,
        var(--ink) calc(var(--disabled-opacity) * 100%),
        var(--cream)
      );

      position: absolute;
      inset: 0;
      z-index: -2;
      pointer-events: none;
      background-color: var(--paper, var(--inactive));

      @media (prefers-reduced-motion: no-preference) {
        &.nav-fill-enter-active {
          transition: filter 0.5s ease-in;
        }

        &.nav-fill-enter-from {
          filter: brightness(1.15);
        }

        &.nav-fill-leave-active {
          z-index: -1;
          transition: transform 0.5s ease;
          transform-origin: var(--wipe-end, right);
        }

        &.nav-fill-leave-to {
          transform: scaleX(0);
        }
      }
    }

    &-text {
      white-space: pre-line;
    }
  }

  &-burst {
    position: absolute;
    z-index: 20;
    pointer-events: none;
    animation: xmas-burst-fade 620ms linear both;

    &-particle {
      position: absolute;
      font-size: 1.8rem;
      line-height: 1;
      color: #b87316;
      animation: xmas-burst-flight 620ms ease-out both;

      &.is-ribbon {
        width: 1.4rem;
        height: 0.45rem;
        background: #b64545;
        border-radius: 35% 0;
      }

      &:nth-child(3n).is-ribbon {
        background: #52745e;
      }
    }
  }
}

@media (prefers-reduced-motion: no-preference) {
  .song-next-enter-active,
  .song-previous-enter-active {
    transition:
      transform 220ms ease-out,
      opacity 220ms ease-out;
  }

  .song-next-leave-active,
  .song-previous-leave-active {
    transition:
      transform 120ms ease-in,
      opacity 120ms ease-in;
  }

  .song-next-enter-from,
  .song-previous-leave-to {
    opacity: 0;
    transform: translateX(100%);
  }

  .song-previous-enter-from,
  .song-next-leave-to {
    opacity: 0;
    transform: translateX(-100%);
  }
}

@keyframes xmas-gift-shake {
  0%,
  15%,
  100% {
    transform: rotate(0);
  }

  3%,
  9% {
    transform: rotate(-3deg);
  }

  6%,
  12% {
    transform: rotate(3deg);
  }
}

@keyframes xmas-box-compress {
  from {
    transform: scale(1);
  }

  to {
    transform: scale(0.82);
  }
}

@keyframes xmas-box-release {
  0% {
    transform: scale(0.82);
  }

  24% {
    transform: scale(1.14);
  }

  62% {
    transform: scale(0.98);
  }

  100% {
    transform: scale(1);
  }
}

@keyframes xmas-burst-fade {
  65% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}

@keyframes xmas-burst-flight {
  from {
    transform: translate(-50%, -50%) scale(0.2);
  }

  to {
    transform: translate(var(--flight-x), var(--flight-y)) rotate(var(--spin))
      scale(0.9);
  }
}
</style>
