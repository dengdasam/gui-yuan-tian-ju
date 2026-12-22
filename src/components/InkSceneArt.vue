<script setup lang="ts">
/**
 * 游戏内场景横幅底图：淡彩水墨山水（与标题页封面同一视觉语言）
 * 随季节 / 天气 / 时段切换色板，保留远山、云气、田垄、拱桥、草庐、季节花木。
 */
import { computed } from 'vue'
import type { Season, Weather, TimeOfDay } from '../types'

const props = defineProps<{
  season: Season
  weather: Weather
  timeOfDay: TimeOfDay
}>()

interface Palette {
  skyTop: string
  skyMid: string
  skyBottom: string
  far: string
  mid: string
  ground: string
  ink: string
  accent: string
  water: string
}

const SEASONS: Record<Season, Palette> = {
  春: {
    skyTop: '#d0e1da', skyMid: '#e6ece0', skyBottom: '#f4eee0',
    far: '#a9bdae', mid: '#8eae8d', ground: '#95b37f',
    ink: '#455445', accent: '#d49393', water: '#8fb2bc'
  },
  夏: {
    skyTop: '#cbe0da', skyMid: '#e0e9dc', skyBottom: '#f2eedc',
    far: '#96b2a2', mid: '#79a086', ground: '#81a478',
    ink: '#384f41', accent: '#6da087', water: '#83aab6'
  },
  秋: {
    skyTop: '#e5d6bc', skyMid: '#f0e3ca', skyBottom: '#f7eedb',
    far: '#bda483', mid: '#b09166', ground: '#b89a6b',
    ink: '#634e38', accent: '#c07b48', water: '#9fab9f'
  },
  冬: {
    skyTop: '#d7e1e6', skyMid: '#e6ecee', skyBottom: '#f4f3ef',
    far: '#b9c7cd', mid: '#a4b6be', ground: '#ccd8db',
    ink: '#485861', accent: '#8ea9b8', water: '#a5bcc5'
  }
}

const WEATHER_TINT: Record<Weather, { color: string; opacity: number }> = {
  晴: { color: '#f6efe0', opacity: 0 },
  阴: { color: '#9aa3a0', opacity: 0.20 },
  小雨: { color: '#7d8f99', opacity: 0.24 },
  大雨: { color: '#5f737f', opacity: 0.38 },
  雪: { color: '#f4f7f8', opacity: 0.30 }
}

const TIME_TINT: Partial<Record<TimeOfDay, { color: string; opacity: number }>> = {
  清晨: { color: '#f4d69c', opacity: 0.18 },
  傍晚: { color: '#d98a62', opacity: 0.22 },
  深夜: { color: '#1d2a44', opacity: 0.56 }
}

const palette = computed(() => SEASONS[props.season])
const weatherTint = computed(() => WEATHER_TINT[props.weather])
const timeTint = computed(() => TIME_TINT[props.timeOfDay] ?? { color: 'transparent', opacity: 0 })
const isNight = computed(() => props.timeOfDay === '深夜')
const isSnow = computed(() => props.season === '冬' || props.weather === '雪')
const isRainy = computed(() => props.weather === '小雨' || props.weather === '大雨')

const cssVars = computed(() => {
  const p = palette.value
  return {
    '--s-sky-top': p.skyTop,
    '--s-sky-mid': p.skyMid,
    '--s-sky-bottom': p.skyBottom,
    '--s-far': p.far,
    '--s-mid': p.mid,
    '--s-ground': p.ground,
    '--s-ink': p.ink,
    '--s-accent': p.accent,
    '--s-water': p.water
  }
})
</script>

<template>
  <svg
    class="ink-scene"
    :class="{ 'is-night': isNight, 'is-rainy': isRainy, 'is-snow': isSnow }"
    :style="cssVars"
    viewBox="0 0 1600 400"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient id="is-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--s-sky-top)" />
        <stop offset="55%" stop-color="var(--s-sky-mid)" />
        <stop offset="100%" stop-color="var(--s-sky-bottom)" />
      </linearGradient>
      <linearGradient id="is-far-fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--s-far)" stop-opacity="0.75" />
        <stop offset="100%" stop-color="var(--s-far)" stop-opacity="0.12" />
      </linearGradient>
      <linearGradient id="is-mid-fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--s-mid)" stop-opacity="0.82" />
        <stop offset="100%" stop-color="var(--s-mid)" stop-opacity="0.28" />
      </linearGradient>
      <linearGradient id="is-near-fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--s-ground)" stop-opacity="0.86" />
        <stop offset="100%" stop-color="var(--s-ground)" stop-opacity="0.62" />
      </linearGradient>
      <linearGradient id="is-mist" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--s-sky-bottom)" stop-opacity="0" />
        <stop offset="50%" stop-color="var(--s-sky-bottom)" stop-opacity="0.78" />
        <stop offset="100%" stop-color="var(--s-sky-bottom)" stop-opacity="0" />
      </linearGradient>
    </defs>

    <!-- 宣纸天空 -->
    <rect width="1600" height="400" fill="url(#is-sky)" />

    <!-- 日轮 / 月轮 -->
    <g v-if="isNight">
      <circle cx="1320" cy="74" r="26" fill="#f3e6c6" fill-opacity="0.82" stroke="var(--s-ink)" stroke-opacity="0.24" stroke-width="1.2" />
      <circle cx="1320" cy="74" r="38" fill="none" stroke="#e8d5a3" stroke-opacity="0.20" stroke-width="1" />
    </g>
    <g v-else>
      <circle cx="1320" cy="74" r="26" fill="var(--s-accent)" fill-opacity="0.24" stroke="var(--s-accent)" stroke-opacity="0.48" stroke-width="1.4" />
      <circle cx="1320" cy="74" r="38" fill="none" stroke="var(--s-accent)" stroke-opacity="0.16" stroke-width="1" />
    </g>

    <!-- 飞鸟 -->
    <g v-if="!isNight && !isRainy" fill="none" stroke="var(--s-ink)" stroke-opacity="0.42" stroke-width="1.6" stroke-linecap="round">
      <path d="M600 82 Q 610 73 620 82 Q 630 73 640 82" />
      <path d="M655 64 Q 662 57 670 64 Q 678 57 686 64" />
      <path d="M950 98 Q 958 91 966 98 Q 974 91 982 98" />
    </g>

    <g fill="none" stroke="var(--s-ink)" stroke-linecap="round" stroke-linejoin="round">
      <!-- 远山：左右对望，中间留白 -->
      <path
        d="M-30 236 C 60 200 110 140 170 144 C 226 148 250 196 300 200 C 352 204 384 158 432 168 C 480 178 510 222 566 238 L 566 340 L -30 340 Z"
        fill="url(#is-far-fill)" stroke="none"
      />
      <path
        d="M1020 236 C 1080 204 1116 148 1178 144 C 1234 140 1266 190 1316 184 C 1368 178 1398 126 1452 134 C 1504 142 1540 200 1630 226 L 1630 340 L 1020 340 Z"
        fill="url(#is-far-fill)" stroke="none"
      />
      <g stroke-opacity="0.42" stroke-width="1.7">
        <path d="M-30 236 C 60 200 110 140 170 144 C 226 148 250 196 300 200 C 352 204 384 158 432 168 C 480 178 510 222 566 238" />
        <path d="M1020 236 C 1080 204 1116 148 1178 144 C 1234 140 1266 190 1316 184 C 1368 178 1398 126 1452 134 C 1504 142 1540 200 1630 226" />
      </g>
      <!-- 远山皴线 -->
      <g stroke-opacity="0.18" stroke-width="1.1">
        <path d="M166 154 Q 150 186 128 214 M178 156 Q 194 188 218 216 M428 176 Q 414 206 396 230" />
        <path d="M1174 154 Q 1158 186 1136 214 M1186 154 Q 1202 188 1226 214 M1448 144 Q 1430 182 1406 214" />
      </g>

      <!-- 山间雾带 -->
      <rect x="0" y="188" width="1600" height="90" fill="url(#is-mist)" stroke="none" />
      <g stroke-opacity="0.28" stroke-width="1.3">
        <path d="M120 224 C 220 212 280 230 390 218 C 460 210 510 224 580 220" />
        <path d="M1020 222 C 1120 210 1200 228 1300 216 C 1390 206 1460 222 1530 216" />
      </g>

      <!-- 次远山 -->
      <path
        d="M-30 306 C 50 286 106 236 176 242 C 236 248 272 292 330 284 C 388 276 424 232 488 246 C 540 258 576 296 636 310 L 636 410 L -30 410 Z"
        fill="url(#is-mid-fill)" stroke="none"
      />
      <path
        d="M1010 304 C 1076 280 1112 236 1178 244 C 1238 252 1266 294 1326 284 C 1384 274 1424 216 1486 226 C 1540 236 1584 286 1630 300 L 1630 410 L 1010 410 Z"
        fill="url(#is-mid-fill)" stroke="none"
      />
      <g stroke-opacity="0.48" stroke-width="1.8">
        <path d="M-30 306 C 50 286 106 236 176 242 C 236 248 272 292 330 284 C 388 276 424 232 488 246 C 540 258 576 296 636 310" />
        <path d="M1010 304 C 1076 280 1112 236 1178 244 C 1238 252 1266 294 1326 284 C 1384 274 1424 216 1486 226 C 1540 236 1584 286 1630 300" />
      </g>

      <!-- 近景坡岸 -->
      <path
        d="M-30 338 C 80 316 180 326 280 344 C 380 362 470 372 560 404 L -30 404 Z"
        fill="url(#is-near-fill)" stroke="none"
      />
      <path
        d="M980 404 C 1060 358 1160 336 1280 330 C 1400 324 1520 302 1630 280 L 1630 404 Z"
        fill="url(#is-near-fill)" stroke="none"
      />
      <g stroke-opacity="0.50" stroke-width="1.7">
        <path d="M-30 338 C 80 316 180 326 280 344 C 380 362 470 372 560 404" />
        <path d="M980 404 C 1060 358 1160 336 1280 330 C 1400 324 1520 302 1630 280" />
      </g>

      <!-- 田垄等高线（左下） -->
      <g stroke="var(--s-ink)" stroke-opacity="0.26" stroke-width="1.2">
        <path d="M-20 358 C 80 338 162 346 240 362 C 310 376 370 388 420 404" />
        <path d="M-20 382 C 70 364 146 370 216 384 C 268 394 310 400 350 408" />
      </g>

      <!-- 溪流与拱桥（中央） -->
      <path
        d="M700 310 C 740 328 762 350 748 374 L 738 404 L 900 404 C 870 380 850 360 858 340 C 864 324 840 312 812 304 Z"
        fill="var(--s-water)" fill-opacity="0.30" stroke="none"
      />
      <g stroke="var(--s-water)" stroke-opacity="0.46" stroke-width="1.2">
        <path d="M730 340 C 764 348 796 348 826 338" />
        <path d="M724 370 C 758 378 800 378 840 368" />
        <path d="M730 394 C 768 400 806 400 846 392" />
      </g>
      <g stroke-opacity="0.50" stroke-width="1.5">
        <path d="M688 344 Q 780 306 872 344" />
        <path d="M688 354 Q 780 318 872 354" />
        <path d="M710 338 L 710 350 M740 326 L 740 338 M778 318 L 778 330 M816 322 L 816 334 M848 336 L 848 348" />
      </g>

      <!-- 茅舍（右下） -->
      <g transform="translate(1140, 264)" stroke-opacity="0.58" stroke-width="1.6">
        <path d="M0 44 L 48 12 L 96 44 Z" fill="var(--s-ink)" fill-opacity="0.10" />
        <path d="M8 44 L 8 86 L 88 86 L 88 44" fill="var(--s-sky-bottom)" fill-opacity="0.72" />
        <path d="M36 86 L 36 62 L 56 62 L 56 86" />
        <path d="M68 86 L 68 68 L 80 68 L 80 86" stroke-opacity="0.36" stroke-width="1.2" />
        <path d="M-16 88 L 112 88" stroke-opacity="0.26" stroke-width="1.1" />
      </g>

      <!-- 季节花木（春桃 / 夏竹荷 / 秋枫 / 冬松） -->
      <template v-if="season === '春'">
        <g stroke-opacity="0.48" stroke-width="1.5">
          <path d="M540 352 C 536 328 542 308 552 292 M544 318 C 528 306 516 296 506 288 M548 304 C 562 292 574 284 584 280" />
          <path d="M960 350 C 964 326 958 306 948 290 M956 316 C 972 304 984 294 994 286 M952 302 C 938 290 926 282 916 278" />
        </g>
        <g fill="var(--s-accent)" fill-opacity="0.42" stroke="var(--s-accent)" stroke-opacity="0.50" stroke-width="0.8">
          <circle cx="504" cy="284" r="3.5" /><circle cx="516" cy="276" r="2.8" /><circle cx="530" cy="296" r="3" />
          <circle cx="550" cy="286" r="3.6" /><circle cx="562" cy="274" r="2.6" /><circle cx="582" cy="278" r="3.2" />
          <circle cx="994" cy="282" r="3.5" /><circle cx="982" cy="274" r="2.8" /><circle cx="968" cy="294" r="3" />
          <circle cx="946" cy="284" r="3.6" /><circle cx="934" cy="272" r="2.6" /><circle cx="914" cy="276" r="3.2" />
        </g>
      </template>

      <template v-else-if="season === '夏'">
        <g stroke="var(--s-ink)" stroke-opacity="0.34" stroke-width="1.3">
          <path d="M520 360 Q 540 340 560 360 M512 366 Q 540 346 568 366" />
          <path d="M930 358 Q 950 338 970 358 M922 364 Q 950 344 978 364" />
          <path d="M540 360 L 540 338 M950 358 L 950 336" />
        </g>
        <g fill="var(--s-accent)" fill-opacity="0.36" stroke="var(--s-accent)" stroke-opacity="0.48" stroke-width="1">
          <path d="M534 338 Q 540 320 546 338 Z" />
          <path d="M944 336 Q 950 318 956 336 Z" />
        </g>
      </template>

      <template v-else-if="season === '秋'">
        <g stroke-opacity="0.48" stroke-width="1.5">
          <path d="M540 352 C 536 328 542 308 552 292 M544 318 C 528 306 516 296 506 288 M548 304 C 562 292 574 284 584 280" />
          <path d="M960 350 C 964 326 958 306 948 290 M956 316 C 972 304 984 294 994 286 M952 302 C 938 290 926 282 916 278" />
        </g>
        <g fill="var(--s-accent)" fill-opacity="0.42" stroke="var(--s-accent)" stroke-opacity="0.52" stroke-width="0.8">
          <ellipse cx="506" cy="286" rx="4" ry="2.6" transform="rotate(-20 506 286)" />
          <ellipse cx="528" cy="294" rx="3.6" ry="2.4" transform="rotate(18 528 294)" />
          <ellipse cx="550" cy="284" rx="4.2" ry="2.6" transform="rotate(-12 550 284)" />
          <ellipse cx="580" cy="278" rx="3.8" ry="2.4" transform="rotate(24 580 278)" />
          <ellipse cx="994" cy="284" rx="4" ry="2.6" transform="rotate(20 994 284)" />
          <ellipse cx="968" cy="292" rx="3.6" ry="2.4" transform="rotate(-18 968 292)" />
          <ellipse cx="946" cy="282" rx="4.2" ry="2.6" transform="rotate(12 946 282)" />
          <ellipse cx="916" cy="276" rx="3.8" ry="2.4" transform="rotate(-24 916 276)" />
        </g>
      </template>

      <template v-else>
        <g stroke-opacity="0.52" stroke-width="1.5">
          <path d="M540 352 L 540 284 M540 302 L 518 288 M540 302 L 562 288 M540 322 L 512 306 M540 322 L 568 306" />
          <path d="M960 350 L 960 282 M960 300 L 938 286 M960 300 L 982 286 M960 320 L 932 304 M960 320 L 988 304" />
        </g>
      </template>

      <!-- 左右竹枝点景 -->
      <g stroke="var(--s-ink)" stroke-opacity="0.42" stroke-width="1.5">
        <path d="M56 404 C 64 330 72 260 82 186" />
        <path d="M82 186 Q 62 168 38 176 M82 186 Q 102 164 126 170" />
        <path d="M76 256 Q 54 238 30 248 M76 256 Q 98 236 122 242" />
        <path d="M1544 404 C 1536 330 1528 260 1518 186" />
        <path d="M1518 186 Q 1538 168 1562 176 M1518 186 Q 1498 164 1474 170" />
        <path d="M1524 256 Q 1546 238 1570 248 M1524 256 Q 1502 236 1478 242" />
      </g>
    </g>

    <!-- 天气与时段色调叠层 -->
    <rect width="1600" height="400" :fill="weatherTint.color" :fill-opacity="weatherTint.opacity" />
    <rect width="1600" height="400" :fill="timeTint.color" :fill-opacity="timeTint.opacity" />
  </svg>
</template>

<style scoped>
.ink-scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
:root[data-theme="night"] .ink-scene {
  filter: brightness(0.62) sepia(0.18) saturate(0.82);
}
:root[data-theme="bamboo"] .ink-scene {
  filter: hue-rotate(-6deg) saturate(0.92);
}
:root[data-theme="suji"] .ink-scene {
  filter: sepia(0.12) saturate(0.92);
}
</style>
