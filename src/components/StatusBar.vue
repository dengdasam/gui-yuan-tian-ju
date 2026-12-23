<script setup lang="ts">
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/game'
import CalendarModal from './CalendarModal.vue'

const store = useGameStore()
const emit = defineEmits<{ 'open-save': []; 'open-settings': []; 'request-rest': [] }>()
const showCalendar = ref(false)

const timeOrder = ['清晨', '上午', '午后', '傍晚', '深夜'] as const
const timeIndex = computed(() => Math.max(0, timeOrder.indexOf(store.date.timeOfDay)))
const timePercent = computed(() => Math.round(((4 - timeIndex.value) / 4) * 100))
const isLateNight = computed(() => store.date.timeOfDay === '深夜')
const staminaPercent = computed(() =>
  Math.min(100, Math.round((store.player.stamina / Math.max(1, store.effectiveMaxStamina)) * 100))
)
const isStaminaLow = computed(() => staminaPercent.value <= 20)

const seasonIcon = computed(() => ({
  春: 'blossom', 夏: 'sun', 秋: 'autumn-leaf', 冬: 'snow'
}[store.date.season]))

const weatherIcon = computed(() => ({
  晴: 'sun', 阴: 'cloud', 小雨: 'rain', 大雨: 'storm', 雪: 'snow'
}[store.date.weather]))

const staminaBarClass = computed(() => {
  if (staminaPercent.value <= 20) return 'bar-danger stamina-critical'
  if (staminaPercent.value <= 45) return 'bar-warn'
  return 'bar-ok'
})
const timeBarClass = computed(() => {
  if (timePercent.value <= 0) return 'bar-danger'
  if (timePercent.value <= 25) return 'bar-warn'
  return 'bar-ok'
})
</script>

<template>
  <div class="status-bar">
    <div class="status-left">
      <div class="status-item date-display">
        <span class="season-icon"><Icon :name="seasonIcon" /></span>
        <button class="date-button" title="查看时历" @click="showCalendar = true">
          永安{{ store.date.year }}年 {{ store.date.month }}月{{ store.date.day }}日
          <span class="calendar-mark"><Icon name="calendar" :size="11" /></span>
        </button>
        <span class="weather-icon"><Icon :name="weatherIcon" /></span>
        <span class="weather-text">{{ store.date.weather }}</span>
        <span class="time-text" :class="{ 'is-late': isLateNight }">{{ store.date.timeOfDay }}</span>
      </div>
    </div>

    <div class="status-right">
      <div class="status-item">
        <span class="status-icon"><Icon name="coin" /></span>
        <span class="status-value gold">{{ store.player.gold }} 文</span>
      </div>
      <div class="status-item">
        <span class="status-icon"><Icon name="bolt" /></span>
        <span class="status-value" :class="{ 'low': isStaminaLow, 'stamina-critical': isStaminaLow }">
          {{ store.player.stamina }}/{{ store.effectiveMaxStamina }}
        </span>
        <div class="mini-bar" title="体力">
          <div class="mini-bar-fill" :class="staminaBarClass" :style="{ width: staminaPercent + '%' }"></div>
        </div>
      </div>
      <div class="status-item time-status" title="今日剩余时段">
        <span class="status-icon"><Icon name="candle" /></span>
        <div class="mini-bar">
          <div class="mini-bar-fill" :class="timeBarClass" :style="{ width: timePercent + '%' }"></div>
        </div>
      </div>
      <div class="status-item">
        <span class="status-icon"><Icon name="star" /></span>
        <span class="status-value">{{ store.player.fame }}</span>
      </div>
      <div class="status-item" v-if="store.player.businessReputation > 0">
        <span class="status-icon"><Icon name="briefcase" /></span>
        <span class="status-value business">{{ store.player.businessReputation }}</span>
      </div>
      <div class="status-item desktop-only">
        <span class="status-icon"><Icon name="chart" /></span>
        <span class="status-value share">{{ store.player.marketShare }}%</span>
      </div>

      <button class="btn btn-small icon-btn" title="外观与设置" @click="emit('open-settings')"><Icon name="settings" /></button>
      <button class="btn btn-small btn-save" title="随时保存进度" @click="emit('open-save')"><Icon name="save" /></button>
      <button class="btn btn-small btn-rest" title="歇息并推进一天" @click="emit('request-rest')">歇息 ▸</button>
    </div>
  </div>

  <CalendarModal :open="showCalendar" @close="showCalendar = false" />
</template>

<style scoped>
.status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  padding: 5px 14px;
  background: var(--bg-panel);
  border-bottom: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
  z-index: 10;
  gap: 4px 12px;
}

.status-left, .status-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-secondary);
  font-family: var(--font-game);
}

.status-icon { font-size: 14px; }
.season-icon { font-size: 16px; }

.date-button {
  font-family: var(--font-game);
  font-size: 12px;
  font-weight: 600;
  color: var(--ink);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 2px;
  padding: 2px 6px;
  cursor: pointer;
  transition: all 0.15s;
}
.date-button:hover {
  border-color: var(--gold);
  background: var(--bg-paper);
}
.calendar-mark {
  font-size: 11px;
  color: var(--gold);
  margin-left: 3px;
}

.weather-text { font-size: 12px; color: var(--text-muted); }
.time-text { font-size: 12px; color: var(--ink-light); }
.time-text.is-late { color: var(--red); font-weight: 600; }

.status-value {
  font-weight: 600;
  color: var(--text-primary);
}
.status-value.gold { color: var(--gold); }
.status-value.business { color: var(--blue); }
.status-value.share { color: var(--text-secondary); }
.status-value.low { color: var(--red); }

.mini-bar {
  width: 54px;
  height: 6px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 3px;
  overflow: hidden;
}
.mini-bar-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.35s ease;
}
.bar-ok { background: var(--green); }
.bar-warn { background: var(--gold); }
.bar-danger { background: var(--red); }

.icon-btn { padding: 4px 8px; font-size: 13px; }
.btn-save { background: var(--green); color: var(--text-inverse); border-color: var(--green); }
.btn-save:hover { background: var(--ink-light); border-color: var(--ink-light); color: var(--text-inverse); }
.btn-rest { background: var(--ink); color: var(--text-inverse); border-color: var(--ink); }
.btn-rest:hover { background: var(--ink-light); border-color: var(--ink-light); color: var(--text-inverse); }

@media (max-width: 900px) {
  .desktop-only { display: none; }
  .status-left, .status-right { gap: 8px; }
}
</style>
