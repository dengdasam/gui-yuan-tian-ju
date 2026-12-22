<script setup lang="ts">
/**
 * 游戏内场景横幅底图：四季淡彩水墨插画（与标题页 B 版封面同一视觉语言）
 * 每季一张完整画面，天气与时段以色调叠层覆盖，主题自动适配。
 */
import { computed } from 'vue'
import type { Season, Weather, TimeOfDay } from '../types'
import springImg from '../assets/scenes/scene-spring.jpg'
import summerImg from '../assets/scenes/scene-summer.jpg'
import autumnImg from '../assets/scenes/scene-autumn.jpg'
import winterImg from '../assets/scenes/scene-winter.jpg'

const props = defineProps<{
  season: Season
  weather: Weather
  timeOfDay: TimeOfDay
}>()

const IMAGES: Record<Season, string> = {
  春: springImg,
  夏: summerImg,
  秋: autumnImg,
  冬: winterImg
}

const sceneImg = computed(() => IMAGES[props.season] ?? springImg)
const isNight = computed(() => props.timeOfDay === '深夜')
/** 天气去饱和放在外层，避免覆盖主题在 .scene-photo 上的滤镜 */
const sceneStyle = computed(() => ({
  filter: WEATHER_TINT[props.weather].desaturate
    ? `saturate(${1 - WEATHER_TINT[props.weather].desaturate!})`
    : undefined
}))

const WEATHER_TINT: Record<Weather, { color: string; opacity: number; desaturate?: number }> = {
  晴: { color: 'transparent', opacity: 0 },
  阴: { color: '#8d9591', opacity: 0.22, desaturate: 0.28 },
  小雨: { color: '#748b96', opacity: 0.26, desaturate: 0.20 },
  大雨: { color: '#526875', opacity: 0.42, desaturate: 0.32 },
  雪: { color: '#eef3f5', opacity: 0.18 }
}

const TIME_TINT: Partial<Record<TimeOfDay, { color: string; opacity: number }>> = {
  清晨: { color: '#f4d69c', opacity: 0.16 },
  傍晚: { color: '#d98a62', opacity: 0.24 },
  深夜: { color: '#18243e', opacity: 0.58 }
}

const weatherTint = computed(() => WEATHER_TINT[props.weather])
const timeTint = computed(() => TIME_TINT[props.timeOfDay] ?? { color: 'transparent', opacity: 0 })
</script>

<template>
  <div class="ink-scene" :class="{ 'is-night': isNight }" :style="sceneStyle">
    <div class="scene-photo" :style="{ backgroundImage: `url(${sceneImg})` }"></div>
    <div class="scene-tint" :style="{ background: weatherTint.color, opacity: weatherTint.opacity }"></div>
    <div class="scene-tint" :style="{ background: timeTint.color, opacity: timeTint.opacity }"></div>
  </div>
</template>

<style scoped>
.ink-scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.scene-photo {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  transition: background-image 0.8s ease, filter 0.8s ease;
}
.scene-tint {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transition: background 0.8s ease, opacity 0.8s ease;
}
:root[data-theme="night"] .scene-photo {
  filter: brightness(0.42) sepia(0.28) contrast(1.08);
}
:root[data-theme="bamboo"] .scene-photo {
  filter: hue-rotate(-8deg) saturate(0.88);
}
:root[data-theme="suji"] .scene-photo {
  filter: sepia(0.12) saturate(0.94);
}
</style>
