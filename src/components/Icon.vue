<script setup lang="ts">
import { computed } from 'vue'
import { ICON_PATHS, SCENE_TONES, iconOf } from '../data/icons'

const props = withDefaults(defineProps<{
  name: string
  size?: number | string
  strokeWidth?: number
  tone?: 'auto' | 'scene'
}>(), {
  size: '1em',
  strokeWidth: 1.6,
  tone: 'auto'
})

const key = computed(() => iconOf(props.name))
const paths = computed(() => ICON_PATHS[key.value] ?? ICON_PATHS.dot!)
const sceneColor = computed(() =>
  props.tone === 'scene' ? (SCENE_TONES[key.value] || 'currentColor') : null
)
const isSolid = computed(() => key.value === 'stone-black' || key.value === 'circle-fill')
const SCENE_WASH = new Set([
  'blossom', 'grape', 'berry', 'snowman', 'autumn-leaf', 'pumpkin', 'leaf', 'tree'
])
const hasSceneWash = computed(() => props.tone === 'scene' && SCENE_WASH.has(key.value))
</script>

<template>
  <svg
    class="ui-icon"
    :class="[`icon-${key}`, { 'is-scene': tone === 'scene' }]"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    :stroke="sceneColor || 'currentColor'"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path
      v-for="(d, i) in paths"
      :key="i"
      :d="d"
      :fill="isSolid ? (sceneColor || 'currentColor') : (hasSceneWash ? 'currentColor' : 'none')"
      :fill-opacity="hasSceneWash ? 0.18 : undefined"
    />
  </svg>
</template>

<style scoped>
.ui-icon {
  display: inline-block;
  vertical-align: -0.16em;
  flex-shrink: 0;
  transition: color 0.2s ease;
}
.ui-icon.is-scene {
  vertical-align: middle;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.14));
}
</style>
