<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { useGameStore } from '../stores/game'
import { useArchery } from '../composables/useMiniGames'

const store = useGameStore()
const { state, shoot, setOpponent, getAiScore, reset } = useArchery()
const opponent = computed(() =>
  store.npcs.find(n => n.id === store.miniGameSession.opponentNpcId) || null
)

let timer: ReturnType<typeof setInterval> | null = null
let tick = 0

function startAim() {
  if (timer) clearInterval(timer)
  timer = setInterval(() => {
    if (state.value.status !== 'playing') return
    tick += 0.07
    state.value.aimOffset = Math.sin(tick) * 46
  }, 28)
}

function handleShoot() {
  if (state.value.status !== 'playing') return
  const ring = shoot(state.value.aimOffset, store.player.attributes.craft)
  if (state.value.status !== 'playing') {
    settle()
  } else {
    store.addLog(`射箭第 ${state.value.scores.length} 箭，命中 ${ring} 环。`, 'action')
  }
}

function settle() {
  const npcId = store.miniGameSession.opponentNpcId
  if (state.value.status === 'player_win') {
    store.applyEffect({ type: 'affection', target: npcId || '', value: 6 })
    store.applyEffect({ type: 'gold', value: 25 })
    store.gainExp(20, `与${opponent.value?.name || '对手'}较技射箭获胜`)
    store.addLog(`与${opponent.value?.name || '对手'}射箭较技获胜（${state.value.totalScore} 环）！好感+6，铜钱+25`, 'action')
  } else if (state.value.status === 'ai_win') {
    store.applyEffect({ type: 'affection', target: npcId || '', value: 2 })
    store.gainExp(8, '射箭较技')
  } else {
    store.applyEffect({ type: 'affection', target: npcId || '', value: 3 })
    store.gainExp(10, '射箭平局')
  }
}

function handleRestart() {
  reset()
  tick = 0
}

onMounted(() => {
  reset()
  setOpponent(store.miniGameSession.opponentNpcId || 'laochen')
  startAim()
})
onUnmounted(() => { if (timer) clearInterval(timer) })
</script>

<template>
  <div class="archery-panel">
    <div class="archery-head">
      <div>第 {{ Math.min(state.round, state.maxRounds) }} / {{ state.maxRounds }} 箭</div>
      <div class="archery-total">总环数 <b>{{ state.totalScore }}</b></div>
    </div>

    <div class="target-wrap">
      <div class="target-rings">
        <div class="ring r10">10</div>
        <div class="ring r8">8</div>
        <div class="ring r6">6</div>
        <div class="ring r4">4</div>
        <div class="ring r2">2</div>
      </div>
      <div
        v-if="state.status === 'playing'"
        class="aim-crosshair"
        :style="{ left: `calc(50% + ${state.aimOffset}px)` }"
      >⊕</div>
    </div>

    <div class="archery-scores">
      <span v-for="(s, i) in state.scores" :key="i" class="arrow-chip">{{ s }}环</span>
      <span v-for="i in state.maxRounds - state.scores.length" :key="'e'+i" class="arrow-chip empty">—</span>
    </div>

    <div v-if="state.status === 'playing'" class="archery-controls">
      <button class="btn btn-small shoot-btn" @click="handleShoot"><Icon name="bow" /> 放箭</button>
      <div class="archery-tip">准星左右摆动，越近靶心环数越高；手艺属性可提升稳定性</div>
    </div>

    <div v-else class="mini-result">
      <div class="mini-result-text">
        {{ state.status === 'player_win' ? '百步穿杨，你赢了！' : state.status === 'ai_win' ? `${opponent?.name || '对手'}略胜一筹，再试？` : '环数相当，握手言和。' }}
        <div class="score-compare">你 {{ state.totalScore }} 环 · {{ opponent?.name || '对手' }} {{ getAiScore() }} 环</div>
      </div>
      <button class="btn btn-small" @click="handleRestart">再来一轮</button>
    </div>
  </div>
</template>

<style scoped>
.archery-panel { padding: 6px 4px; }
.archery-head { display: flex; justify-content: space-between; font-size: 12px; color: var(--text-secondary); margin-bottom: 10px; font-family: var(--font-game); }
.archery-total b { color: var(--gold); font-size: 13px; font-family: var(--font-game); }
.target-wrap {
  position: relative;
  width: 180px; height: 180px;
  margin: 0 auto 12px;
}
.target-rings {
  position: relative;
  width: 100%; height: 100%;
  border-radius: 50%;
  border: 2px solid var(--text-muted);
  overflow: hidden;
}
.ring {
  position: absolute;
  border-radius: 50%;
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  display: flex; align-items: flex-start; justify-content: center;
  font-size: 9px; color: rgba(255,255,255,0.8);
  padding-top: 3px;
}
.r10 { width: 20%; height: 20%; background: #c0392b; }
.r8  { width: 40%; height: 40%; background: var(--bg-primary); color: var(--text-muted); }
.r6  { width: 60%; height: 60%; background: #c0392b; }
.r4  { width: 80%; height: 80%; background: var(--bg-primary); color: var(--text-muted); }
.r2  { width: 100%; height: 100%; background: #c0392b; }
.aim-crosshair {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  font-size: 18px;
  color: var(--ink);
  pointer-events: none;
}
.archery-scores { display: flex; justify-content: center; gap: 6px; margin-bottom: 10px; }
.arrow-chip {
  font-size: 10px; padding: 3px 7px;
  background: var(--bg-paper);
  border: 1px solid color-mix(in srgb, var(--gold) 25%, transparent);
  border-radius: 2px;
  color: var(--text-primary);
  font-family: var(--font-game);
}
.arrow-chip.empty { color: var(--text-light); }
.archery-controls { text-align: center; }
.shoot-btn { width: 120px; }
.archery-tip { font-size: 10px; color: var(--text-muted); margin-top: 8px; }
.mini-result { text-align: center; padding: 10px; background: var(--bg-paper); border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent); border-radius: 2px; }
.mini-result-text { font-size: 12px; color: var(--ink); margin-bottom: 8px; font-family: var(--font-game); }
.score-compare { font-size: 11px; color: var(--text-secondary); margin-top: 5px; }
</style>
