<template>
  <span
    class="material-symbol"
    aria-hidden="true"
    :style="{
      fontVariationSettings: `'FILL' ${Number(fill)}, 'wght' ${weight}, 'GRAD' ${grade}, 'opsz' ${opticalSize}`,
    }"
    >{{ icon }}</span
  >
</template>

<script setup lang="ts">
// Google Fonts requires icon_names in alphabetical order.
const icons = [
  'arrow_back',
  'arrow_forward',
  'close',
  'featured_seasonal_and_gifts',
  'queue_music',
] as const

withDefaults(
  defineProps<{
    icon: (typeof icons)[number]
    fill?: boolean
    weight?: number
    grade?: number
    opticalSize?: number
  }>(),
  {
    fill: false,
    weight: 400,
    grade: 0,
    opticalSize: 24,
  },
)

useHead({
  link: [
    {
      key: 'material-symbols-rounded',
      rel: 'stylesheet',
      href: `https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-25..200&icon_names=${icons.join(',')}&display=block`,
    },
  ],
})
</script>

<style scoped lang="scss">
.material-symbol {
  display: inline-block;
  flex: none;
  width: 1em;
  height: 1em;
  overflow: hidden;
  font-family: 'Material Symbols Rounded', sans-serif;
  font-style: normal;
  font-weight: normal;
  font-feature-settings: 'liga';
  line-height: 1;
  text-transform: none;
  letter-spacing: normal;
  white-space: nowrap;
  vertical-align: middle;
  direction: ltr;
}
</style>
