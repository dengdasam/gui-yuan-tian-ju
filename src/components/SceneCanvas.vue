<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '../stores/game'
import type { Weather, TimeOfDay } from '../types'
import InkSceneArt from './InkSceneArt.vue'

const store = useGameStore()

interface ScenePreset {
  elements: string[]
  mood: string
  particle: 'none' | 'petal' | 'leaf' | 'rain' | 'heavy_rain' | 'snow' | 'firefly'
}

const presets: Record<string, ScenePreset> = {
  '春-晴': { elements: ['blossom', 'herb', 'butterfly', 'tree', 'blossom'], mood: '春风拂面，桃花盛开', particle: 'petal' },
  '春-阴': { elements: ['herb', 'cloud', 'sprout', 'tree'], mood: '云影浮动，春雨欲来', particle: 'petal' },
  '春-小雨': { elements: ['rain', 'sprout', 'herb', 'umbrella'], mood: '细雨润物，生机盎然', particle: 'rain' },
  '春-大雨': { elements: ['storm', 'rain', 'umbrella', 'wave'], mood: '急雨敲瓦，溪水渐涨', particle: 'heavy_rain' },

  '夏-晴': { elements: ['grain', 'sunflower', 'bird', 'tree', 'sun'], mood: '蝉鸣如织，烈日当空', particle: 'none' },
  '夏-阴': { elements: ['grain', 'herb', 'tree', 'partly-cloudy'], mood: '闷热的午后，云层厚重', particle: 'none' },
  '夏-小雨': { elements: ['rain', 'grain', 'frog', 'herb'], mood: '夏雨忽至，稻田欢歌', particle: 'rain' },
  '夏-大雨': { elements: ['storm', 'rain', 'wave', 'umbrella'], mood: '雷雨倾盆，山色空蒙', particle: 'heavy_rain' },

  '秋-晴': { elements: ['autumn-leaf', 'grain', 'autumn-leaf', 'pumpkin', 'autumn-leaf'], mood: '金风送爽，硕果累累', particle: 'leaf' },
  '秋-阴': { elements: ['autumn-leaf', 'grain', 'autumn-leaf', 'wind'], mood: '秋风萧瑟，落叶纷飞', particle: 'leaf' },
  '秋-小雨': { elements: ['rain', 'autumn-leaf', 'umbrella', 'autumn-leaf'], mood: '秋雨绵绵，添衣御寒', particle: 'rain' },
  '秋-大雨': { elements: ['storm', 'autumn-leaf', 'rain', 'wave'], mood: '冷雨连朝，禾场暂歇', particle: 'heavy_rain' },

  '冬-晴': { elements: ['snow', 'mountain', 'snowman', 'pine', 'snow'], mood: '白雪皑皑，银装素裹', particle: 'snow' },
  '冬-阴': { elements: ['pine', 'snow', 'wind', 'mountain'], mood: '朔风凛冽，大雪将至', particle: 'snow' },
  '冬-小雨': { elements: ['rain', 'pine', 'snow'], mood: '冻雨霏霏，寒气侵衣', particle: 'rain' },
  '冬-雪': { elements: ['snow', 'snow', 'snowman', 'pine', 'snow', 'snow'], mood: '瑞雪纷飞，兆丰年', particle: 'snow' }
}

const scene = computed<ScenePreset>(() => {
  const key = `${store.date.season}-${store.date.weather}`
  return presets[key] || presets['春-晴']!
})

const isNight = computed(() => store.date.timeOfDay === '深夜')
const hasFog = computed(() => store.date.weather === '阴' || store.date.weather === '大雨' || store.date.timeOfDay === '清晨')
const particleCount = computed(() => {
  switch (scene.value.particle) {
    case 'rain': return 18
    case 'heavy_rain': return 34
    case 'snow': return 26
    case 'petal': return 12
    case 'leaf': return 12
    case 'firefly': return 10
    default: return 0
  }
})
const particles = computed(() =>
  Array.from({ length: particleCount.value }, (_, i) => ({
    id: i,
    left: ((i * 37 + 13) % 100),
    delay: -((i * 17) % 40) / 10,
    duration: 5 + ((i * 13) % 20) / 10,
    size: 8 + ((i * 7) % 8)
  }))
)
/** 粒子统一用自绘 SVG 图标，不再用 CSS content 文本 */
const particleIcon = computed(() => {
  switch (scene.value.particle) {
    case 'petal': return 'blossom'
    case 'leaf': return 'autumn-leaf'
    case 'snow': return 'snow'
    case 'firefly': return 'star'
    default: return ''
  }
})

const weatherIcon = computed(() => {
  const icons: Record<Weather, string> = {
    晴: isNight.value ? 'moon' : 'sun',
    阴: 'cloud',
    小雨: 'rain',
    大雨: 'storm',
    雪: 'snow'
  }
  return icons[store.date.weather]
})

const sceneClass = computed(() => [`p-${scene.value.particle}`])

/** 今日天气对农事的简要影响文案 */
const weatherEffectText = computed(() => {
  const e = store.weatherEffect
  if (e.growthMod > 0) return `生长加速`
  if (e.growthMod < 0) return `作物受冻`
  if (e.yieldMod > 5) return `收获 +${e.yieldMod}%`
  if (e.yieldMod < 0) return `收获 ${e.yieldMod}%`
  return ''
})
</script>

<template>
  <div class="scene-canvas" :class="sceneClass">
    <!-- 淡彩水墨山水底图（随季节 / 天气 / 时段变化） -->
    <InkSceneArt
      :season="store.date.season"
      :weather="store.date.weather"
      :time-of-day="store.date.timeOfDay as TimeOfDay"
    />

    <!-- 星空 -->
    <div v-if="isNight" class="stars">
      <span v-for="i in 18" :key="'st'+i" class="star"
        :style="{ left: ((i * 29 + 7) % 96) + '%', top: ((i * 13 + 5) % 45) + '%', animationDelay: ((i % 6) * 0.4) + 's' }"><Icon name="star" :size="12" tone="scene" /></span>
    </div>

    <!-- 飘动云影 -->
    <div class="clouds">
      <div class="cloud cloud-1"><Icon name="cloud" :size="44" tone="scene" /></div>
      <div class="cloud cloud-2"><Icon name="cloud" :size="36" tone="scene" /></div>
      <div class="cloud cloud-3"><Icon name="partly-cloudy" :size="40" tone="scene" /></div>
    </div>

    <!-- 薄雾 -->
    <div v-if="hasFog" class="mist-layer"></div>

    <!-- 季节元素 -->
    <div class="scene-elements">
      <span
        v-for="(el, i) in scene.elements"
        :key="i"
        class="scene-el"
        :style="{
          left: (12 + i * 15 + Math.sin(i * 1.5) * 8) + '%',
          bottom: (18 + Math.cos(i * 0.8) * 10) + '%',
          animationDelay: (i * 0.3) + 's'
        }"
      ><Icon :name="el" tone="scene" :size="20 + ((i * 7 + 3) % 10)" /></span>
    </div>

    <!-- 天气粒子层 -->
    <div class="weather-particles">
      <span
        v-for="p in particles"
        :key="p.id"
        class="particle"
        :style="{
          left: p.left + '%',
          animationDelay: p.delay + 's',
          animationDuration: p.duration + 's',
          fontSize: p.size + 'px'
        }"
      ><Icon v-if="particleIcon" :name="particleIcon" :size="p.size" tone="scene" /></span>
    </div>

    <!-- 左上天气角标 -->
    <div class="scene-hud">
      <span class="hud-badge"><Icon :name="weatherIcon" :size="13" /> {{ store.date.weather }} · {{ store.date.timeOfDay }}</span>
      <span v-if="store.weatherEffect.growthMod !== 0 || store.weatherEffect.yieldMod !== 0" class="hud-effect" :class="{ up: store.weatherEffect.growthMod > 0, down: store.weatherEffect.growthMod < 0 || store.weatherEffect.yieldMod < 0 }">
        <Icon :name="store.weatherEffect.growthMod > 0 ? 'arrow-up' : store.weatherEffect.growthMod < 0 ? 'arrow-down' : store.weatherEffect.yieldMod > 0 ? 'sparkle' : 'arrow-down'" :size="11" />
        {{ weatherEffectText }}
      </span>
    </div>

    <!-- 场景氛围文字 -->
    <div class="scene-mood">{{ scene.mood }} · {{ store.weatherEffect.proverb }}</div>
  </div>
</template>

<style scoped>
.scene-canvas {
  position: relative;
  width: 100%;
  height: 200px;
  border-radius: var(--radius);
  overflow: hidden;
  flex-shrink: 0;
  margin-bottom: 8px;
  border: 1px solid var(--border-light);
}

.stars { position: absolute; inset: 0 0 45% 0; pointer-events: none; z-index: 2; }
.star {
  position: absolute;
  color: #fff6d8;
  font-size: 9px;
  opacity: 0.75;
  animation: twinkle 2.4s ease-in-out infinite;
}
@keyframes twinkle {
  0%, 100% { opacity: 0.25; }
  50% { opacity: 0.95; }
}

.clouds { position: absolute; top: 0; left: 0; right: 0; height: 60px; z-index: 2; pointer-events: none; }
.cloud {
  position: absolute;
  opacity: 0.42;
  animation: drift 26s linear infinite;
}
.cloud-1 { top: 4px; left: -10%; animation-duration: 25s; }
.cloud-2 { top: 18px; left: 30%; animation-duration: 32s; }
.cloud-3 { top: 6px; left: 60%; animation-duration: 22s; }
@keyframes drift {
  from { transform: translateX(-100px); }
  to { transform: translateX(calc(100vw + 200px)); }
}

.mist-layer {
  position: absolute;
  inset: 26% 0 22% 0;
  background: linear-gradient(180deg, transparent, rgba(255,255,255,0.26), transparent);
  animation: mist-flow 9s ease-in-out infinite alternate;
  pointer-events: none;
  z-index: 3;
}
@keyframes mist-flow {
  from { transform: translateX(-4%); opacity: 0.5; }
  to { transform: translateX(4%); opacity: 0.9; }
}

.scene-elements { position: absolute; inset: 0; z-index: 4; opacity: 0.88; }
.scene-el {
  position: absolute;
  animation: float 3s ease-in-out infinite;
}
.scene-el .ui-icon {
  stroke-width: 2;
}
@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}

.weather-particles { position: absolute; inset: 0; pointer-events: none; z-index: 5; }
.particle { position: absolute; top: -24px; opacity: 0.85; }
.particle .ui-icon { vertical-align: middle; }

.p-rain .particle,
.p-heavy_rain .particle {
  width: 1.5px;
  height: 16px;
  background: linear-gradient(180deg, transparent, rgba(220,238,255,0.85));
  animation-name: rain-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}
.p-heavy_rain .particle { height: 22px; background: linear-gradient(180deg, transparent, rgba(200,228,255,0.95)); }
@keyframes rain-fall {
  from { transform: translateY(-24px); opacity: 0; }
  15% { opacity: 1; }
  to { transform: translateY(230px); opacity: 0; }
}

.p-snow .particle {
  color: #fff;
  animation-name: snow-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}
@keyframes snow-fall {
  from { transform: translateY(-20px) translateX(0) rotate(0deg); }
  to { transform: translateY(225px) translateX(28px) rotate(360deg); }
}

.p-petal .particle,
.p-leaf .particle {
  animation-name: petal-drift;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}
.p-petal .particle { color: #d79c9c; }
.p-leaf .particle { color: #c58452; }
@keyframes petal-drift {
  from { transform: translateY(-20px) translateX(0) rotate(0deg); opacity: 0; }
  15% { opacity: 0.85; }
  to { transform: translateY(220px) translateX(-45px) rotate(320deg); opacity: 0; }
}

.p-firefly .particle {
  color: #e8ff8a;
  top: auto;
  bottom: 25%;
  animation-name: firefly;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
}
@keyframes firefly {
  0%, 100% { transform: translate(0, 0); opacity: 0.2; }
  50% { transform: translate(24px, -18px); opacity: 1; }
}

.scene-hud {
  position: absolute;
  top: 8px;
  left: 10px;
  z-index: 7;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
}
.hud-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  font-size: 11px;
  color: var(--text-primary);
  background: var(--bg-panel);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  letter-spacing: 0.5px;
}
.hud-effect {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 8px;
  font-size: 10px;
  border-radius: 10px;
  background: var(--bg-panel);
  border: 1px solid var(--border-color);
  color: var(--text-muted);
  letter-spacing: 0.3px;
}
.hud-effect.up { color: var(--green); border-color: var(--green); }
.hud-effect.down { color: var(--red); border-color: var(--red); }

.scene-mood {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 7;
  padding: 3px 14px;
  font-size: 12px;
  color: var(--text-primary);
  background: var(--bg-panel);
  border: 1px solid var(--border-light);
  border-radius: 12px;
  letter-spacing: 2px;
  white-space: nowrap;
}
</style>
