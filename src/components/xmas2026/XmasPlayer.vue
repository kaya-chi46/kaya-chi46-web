<template>
  <div class="xmas-player">
    <span v-if="!loaded" role="status" aria-label="動画を読み込み中">
      <FontAwesome icon="spinner" spin aria-hidden="true" />
    </span>
    <iframe
      :class="{ 'is-loaded': loaded }"
      :src="`https://www.youtube.com/embed/${encodeURIComponent(videoId)}?playsinline=1`"
      :title="`${title}のYouTube Shorts`"
      allow="
        accelerometer;
        autoplay;
        clipboard-write;
        encrypted-media;
        gyroscope;
        picture-in-picture;
        web-share;
      "
      referrerpolicy="strict-origin-when-cross-origin"
      allowfullscreen
      @load="loaded = true"
    />
  </div>
</template>

<script setup lang="ts">
defineProps<{ videoId: string; title: string }>()
const loaded = ref(false)
</script>

<style scoped lang="scss">
.xmas-player {
  position: relative;
  display: grid;
  place-items: center;
  justify-self: center;
  width: min(100%, max(200px, 40.5dvh));
  aspect-ratio: 9 / 16;
  background-color: #360c16;

  span {
    font-size: 3.2rem;
    line-height: 1;
    color: var(--cream);
  }

  iframe {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    visibility: hidden;
    border: 0;
    opacity: 0;

    &.is-loaded {
      visibility: visible;
      opacity: 1;
    }

    @media (prefers-reduced-motion: no-preference) {
      transition: opacity 150ms ease-out;
    }
  }
}
</style>
