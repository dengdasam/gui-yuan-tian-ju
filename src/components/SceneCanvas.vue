<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '../stores/game'
import type { Season, Weather, TimeOfDay } from '../types'

const store = useGameStore()

interface ScenePreset {
  sky: string
  ground: string
  hill: string
  elements: string[]
  mood: string
  particle: 'none' | 'petal' | 'leaf' | 'rain' | 'heavy_rain' | 'snow' | 'firefly'
}

const presets: Record<string, ScenePreset> = {
  '春-晴': { sky: 'linear-gradient(180deg, #7ec8e8 0%, #bce5f2 42%, #d9ecbf 100%)', ground: '#7cb342', hill: '#9ec27a', elements: ['blossom', 'herb', 'butterfly', 'tree', 'blossom'], mood: '春风拂面，桃花盛开', particle: 'petal' },
  '春-阴': { sky: 'linear-gradient(180deg, #a8b9c2 0%, #cbd5d9 58%, #c8d6a0 100%)', ground: '#689f38', hill: '#93ab83', elements: ['herb', 'cloud', 'sprout', 'tree'], mood: '云影浮动，春雨欲来', particle: 'petal' },
  '春-小雨': { sky: 'linear-gradient(180deg, #8a9ea8 0%, #b0bec5 50%, #a8c878 100%)', ground: '#558b2f', hill: '#7f9c73', elements: ['rain', 'sprout', 'herb', 'umbrella'], mood: '细雨润物，生机盎然', particle: 'rain' },
  '春-大雨': { sky: 'linear-gradient(180deg, #627782 0%, #8b9ca5 55%, #8ba870 100%)', ground: '#4b7a29', hill: '#6b8664', elements: ['storm', 'rain', 'umbrella', 'wave'], mood: '急雨敲瓦，溪水渐涨', particle: 'heavy_rain' },

  '夏-晴': { sky: 'linear-gradient(180deg, #46b8f0 0%, #82d6fa 42%, #b6dc83 100%)', ground: '#8bc34a', hill: '#8ebc66', elements: ['grain', 'sunflower', 'bird', 'tree', 'sun'], mood: '蝉鸣如织，烈日当空', particle: 'none' },
  '夏-阴': { sky: 'linear-gradient(180deg, #6f8592 0%, #95a7b0 60%, #9ccc65 100%)', ground: '#7cb342', hill: '#7d9d6a', elements: ['grain', 'herb', 'tree', 'partly-cloudy'], mood: '闷热的午后，云层厚重', particle: 'none' },
  '夏-小雨': { sky: 'linear-gradient(180deg, #5c7684 0%, #8fa4ae 50%, #8bc34a 100%)', ground: '#689f38', hill: '#739466', elements: ['rain', 'grain', 'frog', 'herb'], mood: '夏雨忽至，稻田欢歌', particle: 'rain' },
  '夏-大雨': { sky: 'linear-gradient(180deg, #3f5866 0%, #6d838e 55%, #799e56 100%)', ground: '#557f2f', hill: '#5d7e56', elements: ['storm', 'rain', 'wave', 'umbrella'], mood: '雷雨倾盆，山色空蒙', particle: 'heavy_rain' },

  '秋-晴': { sky: 'linear-gradient(180deg, #f6b56b 0%, #ffdfb0 42%, #d9b37e 100%)', ground: '#c8a96e', hill: '#c09a63', elements: ['autumn-leaf', 'grain', 'autumn-leaf', 'pumpkin', 'autumn-leaf'], mood: '金风送爽，硕果累累', particle: 'leaf' },
  '秋-阴': { sky: 'linear-gradient(180deg, #a99992 0%, #d2c6bd 60%, #bfa075 100%)', ground: '#b8956a', hill: '#a68c6d', elements: ['autumn-leaf', 'grain', 'autumn-leaf', 'wind'], mood: '秋风萧瑟，落叶纷飞', particle: 'leaf' },
  '秋-小雨': { sky: 'linear-gradient(180deg, #8d7b73 0%, #b6a8a0 50%, #b8956a 100%)', ground: '#a0784c', hill: '#8f7a61', elements: ['rain', 'autumn-leaf', 'umbrella', 'autumn-leaf'], mood: '秋雨绵绵，添衣御寒', particle: 'rain' },
  '秋-大雨': { sky: 'linear-gradient(180deg, #6b5e58 0%, #948780 55%, #a0835e 100%)', ground: '#8b6640', hill: '#7c6853', elements: ['storm', 'autumn-leaf', 'rain', 'wave'], mood: '冷雨连朝，禾场暂歇', particle: 'heavy_rain' },

  '冬-晴': { sky: 'linear-gradient(180deg, #a9dcf6 0%, #e2f4fc 42%, #f5f7f8 100%)', ground: '#eceff1', hill: '#d3dce0', elements: ['snow', 'mountain', 'snowman', 'pine', 'snow'], mood: '白雪皑皑，银装素裹', particle: 'snow' },
  '冬-阴': { sky: 'linear-gradient(180deg, #879aa5 0%, #b3c1c8 60%, #e0e4e6 100%)', ground: '#cfd8dc', hill: '#b5c2c8', elements: ['pine', 'snow', 'wind', 'mountain'], mood: '朔风凛冽，大雪将至', particle: 'snow' },
  '冬-小雨': { sky: 'linear-gradient(180deg, #7a8b94 0%, #a4b2b8 55%, #d8dfe2 100%)', ground: '#c2cdd2', hill: '#a7b4ba', elements: ['rain', 'pine', 'snow'], mood: '冻雨霏霏，寒气侵衣', particle: 'rain' },
  '冬-雪': { sky: 'linear-gradient(180deg, #6e8491 0%, #a9bcc5 40%, #f2f5f6 100%)', ground: '#eceff1', hill: '#ccd6da', elements: ['snow', 'snow', 'snowman', 'pine', 'snow', 'snow'], mood: '瑞雪纷飞，兆丰年', particle: 'snow' }
}

const timeOverlays: Record<TimeOfDay, string> = {
  清晨: 'linear-gradient(180deg, rgba(255,226,168,0.20) 0%, rgba(255,240,205,0.10) 100%)',
  上午: 'rgba(255,255,255,0)',
  午后: 'rgba(255,255,255,0)',
  傍晚: 'linear-gradient(180deg, rgba(226,116,72,0.24) 0%, rgba(245,174,110,0.14) 100%)',
  深夜: 'linear-gradient(180deg, rgba(22,34,68,0.58) 0%, rgba(32,44,78,0.42) 100%)'
}

const scene = computed<ScenePreset>(() => {
  const key = `${store.date.season}-${store.date.weather}`
  return presets[key] || presets['春-晴']
})

const isNight = computed(() => store.date.timeOfDay === '深夜')
const isDusk = computed(() => store.date.timeOfDay === '傍晚')
const isDawn = computed(() => store.date.timeOfDay === '清晨')
const hasFog = computed(() => store.date.weather === '阴' || store.date.weather === '大雨' || isDawn.value)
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

const sceneClass = computed(() => [
  `p-${scene.value.particle}`,
  { 'is-night': isNight.value, 'is-dusk': isDusk.value }
])
</script>

<template>
  <div class="scene-canvas" :class="sceneClass" :style="{ background: scene.sky }">
    <!-- 天体：太阳 / 月亮 -->
    <div class="celestial" :class="{ moon: isNight, sun: !isNight }">
      <Icon v-if="isNight" name="moon" :size="36" tone="scene" />
      <Icon v-else name="sun" :size="36" tone="scene" />
    </div>

    <!-- 星空 -->
    <div v-if="isNight" class="stars">
      <span v-for="i in 18" :key="'st'+i" class="star"
        :style="{ left: ((i * 29 + 7) % 96) + '%', top: ((i * 13 + 5) % 45) + '%', animationDelay: ((i % 6) * 0.4) + 's' }"><Icon name="star" :size="12" tone="scene" /></span>
    </div>

    <!-- 远山 -->
    <div class="mountains" :style="{ background: scene.hill }"></div>

    <!-- 云层 -->
    <div class="clouds">
      <div class="cloud cloud-1"><Icon name="cloud" :size="48" tone="scene" /></div>
      <div class="cloud cloud-2"><Icon name="cloud" :size="40" tone="scene" /></div>
      <div class="cloud cloud-3"><Icon name="partly-cloudy" :size="44" tone="scene" /></div>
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

    <!-- 地面 -->
    <div class="ground" :style="{ background: scene.ground }">
      <div class="ground-texture"></div>
    </div>

    <!-- 田地示意（随天气变色） -->
    <div class="farm-rows">
      <div class="farm-row" v-for="i in 3" :key="i" :style="{ animationDelay: i * 0.2 + 's' }"></div>
    </div>

    <!-- 草庐 -->
    <div class="house">
      <div class="house-roof"></div>
      <div class="house-body">
        <div class="house-door"></div>
        <div class="house-window" :class="{ lit: isNight || isDusk }"></div>
      </div>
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
      ></span>
    </div>

    <!-- 时段光照叠层 -->
    <div class="time-overlay" :style="{ background: timeOverlays[store.date.timeOfDay] }"></div>

    <!-- 左上天气角标 -->
    <div class="scene-hud">
      <span class="hud-badge"><Icon :name="weatherIcon" :size="13" /> {{ store.date.weather }} · {{ store.date.timeOfDay }}</span>
    </div>

    <!-- 场景氛围文字 -->
    <div class="scene-mood">{{ scene.mood }}</div>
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
  transition: background 1s ease;
}

.celestial {
  position: absolute;
  top: 12px;
  right: 12%;
  font-size: 30px;
  z-index: 2;
  filter: drop-shadow(0 0 8px rgba(255, 230, 150, 0.7));
  transition: all 0.8s ease;
}
.celestial.moon { filter: drop-shadow(0 0 10px rgba(200, 220, 255, 0.6)); }
.celestial.sun { animation: sun-pulse 5s ease-in-out infinite; }
@keyframes sun-pulse {
  0%, 100% { transform: scale(1); opacity: 0.95; }
  50% { transform: scale(1.08); opacity: 1; }
}

.stars { position: absolute; inset: 0 0 45% 0; pointer-events: none; }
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

.mountains {
  position: absolute;
  bottom: 32%;
  left: -5%;
  right: -5%;
  height: 65px;
  opacity: 0.55;
  clip-path: polygon(0 100%, 12% 42%, 26% 78%, 42% 22%, 60% 75%, 76% 35%, 90% 68%, 100% 45%, 100% 100%);
  transition: background 1s ease;
}

.clouds { position: absolute; top: 0; left: 0; right: 0; height: 60px; z-index: 2; }
.cloud {
  position: absolute;
  font-size: 30px;
  opacity: 0.7;
  animation: drift 26s linear infinite;
}
.cloud-1 { top: 5px; left: -10%; animation-duration: 25s; font-size: 36px; }
.cloud-2 { top: 20px; left: 30%; animation-duration: 32s; font-size: 28px; }
.cloud-3 { top: 8px; left: 60%; animation-duration: 22s; font-size: 24px; }
@keyframes drift {
  from { transform: translateX(-100px); }
  to { transform: translateX(calc(100vw + 200px)); }
}

.mist-layer {
  position: absolute;
  inset: 30% 0 25% 0;
  background: linear-gradient(180deg, transparent, rgba(255,255,255,0.32), transparent);
  animation: mist-flow 9s ease-in-out infinite alternate;
  pointer-events: none;
  z-index: 3;
}
@keyframes mist-flow {
  from { transform: translateX(-4%); opacity: 0.5; }
  to { transform: translateX(4%); opacity: 0.9; }
}

.scene-elements { position: absolute; inset: 0; z-index: 4; }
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

.ground {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 40%;
  transition: background 1s ease;
}
.ground-texture {
  width: 100%;
  height: 100%;
  background: repeating-linear-gradient(0deg, transparent, transparent 8px, rgba(255,255,255,0.03) 8px, rgba(255,255,255,0.03) 10px);
}

.farm-rows {
  position: absolute;
  bottom: 25%;
  left: 10%;
  right: 50%;
  display: flex;
  flex-direction: column;
  gap: 8px;
  z-index: 4;
}
.farm-row {
  height: 8px;
  background: rgba(139, 195, 74, 0.5);
  border-radius: 2px;
  animation: grow-row 2.4s ease-in-out infinite alternate;
}
.farm-row:nth-child(1) { width: 80%; }
.farm-row:nth-child(2) { width: 90%; }
.farm-row:nth-child(3) { width: 70%; }
@keyframes grow-row {
  from { transform: scaleX(0.9); opacity: 0.5; }
  to { transform: scaleX(1); opacity: 0.75; }
}

.house {
  position: absolute;
  bottom: 25%;
  right: 15%;
  width: 60px;
  z-index: 4;
}
.house-roof {
  width: 0; height: 0;
  border-left: 35px solid transparent;
  border-right: 35px solid transparent;
  border-bottom: 25px solid #8D6E63;
  margin-left: -5px;
}
.house-body {
  background: #D7CCC8;
  border-radius: 2px;
  padding: 6px 8px;
  height: 32px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}
.house-door {
  width: 12px; height: 18px;
  background: #5D4037;
  border-radius: 2px 2px 0 0;
}
.house-window {
  width: 10px; height: 10px;
  background: #81D4FA;
  border: 1px solid #5D4037;
  border-radius: 1px;
  transition: background 0.8s ease, box-shadow 0.8s ease;
}
.house-window.lit {
  background: #ffd97a;
  box-shadow: 0 0 10px rgba(255, 217, 122, 0.9);
}

.weather-particles { position: absolute; inset: 0; pointer-events: none; z-index: 5; }
.particle { position: absolute; top: -24px; opacity: 0.85; }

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
.p-snow .particle::after { content: 'snow'; }
@keyframes snow-fall {
  from { transform: translateY(-20px) translateX(0) rotate(0deg); }
  to { transform: translateY(225px) translateX(28px) rotate(360deg); }
}

.p-petal .particle {
  color: #ffb7c5;
  animation-name: petal-drift;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}
.p-petal .particle::after { content: 'blossom'; }
.p-leaf .particle {
  color: #d98b3c;
  animation-name: petal-drift;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}
.p-leaf .particle::after { content: 'autumn-leaf'; }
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
.p-firefly .particle::after { content: 'star'; }
@keyframes firefly {
  0%, 100% { transform: translate(0, 0); opacity: 0.2; }
  50% { transform: translate(24px, -18px); opacity: 1; }
}

.time-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 6;
  transition: background 1s ease;
}

.scene-hud {
  position: absolute;
  top: 8px;
  left: 10px;
  z-index: 7;
}
.hud-badge {
  display: inline-block;
  padding: 3px 9px;
  font-size: 11px;
  color: var(--text-primary);
  background: var(--bg-panel);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  letter-spacing: 0.5px;
}

.scene-mood {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 7;
  font-size: 12px;
  color: rgba(255,255,255,0.95);
  text-shadow: 0 1px 4px rgba(0,0,0,0.5);
  font-style: italic;
  letter-spacing: 2px;
  white-space: nowrap;
}
</style>
