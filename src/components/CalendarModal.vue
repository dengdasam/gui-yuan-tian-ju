<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '../stores/game'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
const store = useGameStore()

const seasons = [
  { name: '春', months: [1, 2, 3], icon: 'blossom' },
  { name: '夏', months: [4, 5, 6], icon: 'sun' },
  { name: '秋', months: [7, 8, 9], icon: 'autumn-leaf' },
  { name: '冬', months: [10, 11, 12], icon: 'snow' }
] as const

const seasonTip = computed(() => ({
  春: '宜翻土播种，春雨润田，注意留种。',
  夏: '作物生长快，记得勤查看田地与天气。',
  秋: '秋收在即，可提前备好加工与出售。',
  冬: '田间大多休耕，宜会友、读书、经营商路。'
}[store.date.season]))

const weatherTip = computed(() => ({
  晴: '天光正好，适合下田与赶集。',
  阴: '云气平和，劳作不耗精神。',
  小雨: '细雨绵绵，利于作物，出行稍缓。',
  大雨: '大雨倾盆，宜在屋内处理账目与加工。',
  雪: '雪落村静，宜围炉闲话。'
}[store.date.weather]))

const timeTip = computed(() => ({
  清晨: '晨露未晞，一天刚开始。',
  上午: '日头渐高，正是忙农事的时候。',
  午后: '日影偏西，可安排集市与走访。',
  傍晚: '暮色将近，记得查看体力。',
  深夜: '夜深露重，久留户外恐伤身，宜早歇。'
}[store.date.timeOfDay]))
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="ui-modal-overlay" @click.self="emit('close')">
      <div class="ui-modal calendar-modal">
        <div class="ui-modal-title">
          <span>▦ 时历</span>
          <button class="ui-modal-close" @click="emit('close')"><Icon name="close" /></button>
        </div>

        <div class="calendar-hero">
          <div class="calendar-year">永安 {{ store.date.year }} 年</div>
          <div class="calendar-date">
            <span>{{ store.date.season }} · {{ store.date.month }} 月 {{ store.date.day }} 日</span>
          </div>
          <div class="calendar-sub">
            {{ store.date.timeOfDay }} · {{ store.date.weather }} · 已历 {{ store.totalDays }} 日
          </div>
        </div>

        <div class="season-grid">
          <div
            v-for="s in seasons"
            :key="s.name"
            class="season-block"
            :class="{ active: s.name === store.date.season }"
          >
            <div class="season-block-title"><Icon :name="s.icon" /> {{ s.name }}</div>
            <div class="season-months">
              <span
                v-for="m in s.months"
                :key="m"
                :class="{ current: m === store.date.month }"
              >{{ m }}月</span>
            </div>
          </div>
        </div>

        <div class="calendar-tips">
          <p>· {{ seasonTip }}</p>
          <p>· {{ weatherTip }}</p>
          <p>· {{ timeTip }}</p>
        </div>

        <div class="ui-modal-actions">
          <button class="btn btn-primary" @click="emit('close')">合上</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.calendar-modal { max-width: 400px; }
.calendar-hero {
  text-align: center;
  padding: 14px 0 16px;
  border-bottom: 1px dashed color-mix(in srgb, var(--gold) 30%, transparent);
  margin-bottom: 14px;
}
.calendar-year { font-size: 11px; color: var(--text-muted); letter-spacing: 2px; font-family: var(--font-game); }
.calendar-date {
  font-size: 14px;
  font-weight: 600;
  color: var(--gold);
  font-family: var(--font-game);
  margin: 6px 0;
}
.calendar-sub { font-size: 12px; color: var(--text-secondary); }

.season-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 14px;
}
.season-block {
  padding: 8px 10px;
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  border-radius: 2px;
  background: var(--bg-primary);
  opacity: 0.7;
}
.season-block.active {
  opacity: 1;
  border-color: var(--gold);
  background: var(--bg-elevated);
}
.season-block-title { font-size: 12px; color: var(--ink); margin-bottom: 5px; font-family: var(--font-game); }
.season-months { display: flex; gap: 4px; }
.season-months span {
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 2px;
  color: var(--text-muted);
  font-family: var(--font-game);
}
.season-months span.current {
  background: var(--gold);
  color: #1a1917;
  font-weight: 600;
}
.calendar-tips {
  font-size: 12px;
  line-height: 1.8;
  color: var(--text-secondary);
}
.calendar-tips p { margin: 2px 0; }
</style>
