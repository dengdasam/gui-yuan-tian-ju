<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useGameStore } from '../stores/game'
import { useRps } from '../composables/useMiniGames'
import type { RpsHand } from '../types'

const store = useGameStore()
const { state, play, nextRound, reset } = useRps()
const opponent = computed(() =>
  store.npcs.find(n => n.id === store.miniGameSession.opponentNpcId) || null
)

const hands: { id: RpsHand; icon: string; name: string }[] = [
  { id: 'rock', icon: 'fist', name: '石头' },
  { id: 'scissors', icon: 'hand', name: '剪刀' },
  { id: 'paper', icon: 'hand', name: '布' }
]
const handIcon = (h: RpsHand | null) => hands.find(x => x.id === h)?.icon || 'question'
const handName = (h: RpsHand | null) => hands.find(x => x.id === h)?.name || '？'

function getBias(): number {
  const id = store.miniGameSession.opponentNpcId
  if (id === 'madaotou') return 0.7
  if (id === 'liming') return -0.5
  return 0
}

function handlePlay(hand: RpsHand) {
  if (state.value.status !== 'playing' || state.value.playerHand !== null) return
  const result = play(hand, getBias())
  if (result === 'win') {
    store.applyEffect({ type: 'affection', target: store.miniGameSession.opponentNpcId || '', value: 2 })
    store.gainExp(5, '猜拳获胜')
  }
  if (state.value.status !== 'playing') {
    settle()
  }
}

function settle() {
  const npcId = store.miniGameSession.opponentNpcId
  if (state.value.status === 'player_win') {
    store.applyEffect({ type: 'affection', target: npcId || '', value: 4 })
    store.applyEffect({ type: 'gold', value: 15 })
    store.gainExp(12, `与${opponent.value?.name || '对手'}猜拳胜出`)
    store.addLog(`与${opponent.value?.name || '对手'}猜拳获胜！好感+4，铜钱+15`, 'action')
  } else if (state.value.status === 'ai_win') {
    store.applyEffect({ type: 'affection', target: npcId || '', value: 1 })
  }
}

function handleNext() {
  if (state.value.status !== 'playing') {
    reset()
  } else {
    nextRound()
  }
}

onMounted(() => reset())
</script>

<template>
  <div class="rps-panel">
    <div class="rps-head">
      <div class="rps-score">
        <span>你 <b>{{ state.playerWins }}</b></span>
        <span class="dash">:</span>
        <span><b>{{ state.aiWins }}</b> {{ opponent?.name || '对手' }}</span>
      </div>
      <div class="rps-round">第 {{ Math.min(state.round, state.maxRounds) }} / {{ state.maxRounds }} 局 · 五局三胜</div>
    </div>

    <div class="rps-arena">
      <div class="rps-side">
        <div class="rps-label">你</div>
        <div class="rps-hand"><Icon :name="state.playerHand ? handIcon(state.playerHand) : 'question'" /></div>
        <div class="rps-hand-name">{{ handName(state.playerHand) }}</div>
      </div>
      <div class="rps-vs">
        <span v-if="state.lastResult === 'win'" class="res-win">胜</span>
        <span v-else-if="state.lastResult === 'lose'" class="res-lose">负</span>
        <span v-else-if="state.lastResult === 'draw'" class="res-draw">平</span>
        <span v-else>猜</span>
      </div>
      <div class="rps-side">
        <div class="rps-label">{{ opponent?.name || '对手' }}</div>
        <div class="rps-hand"><Icon :name="state.aiHand ? handIcon(state.aiHand) : 'question'" /></div>
        <div class="rps-hand-name">{{ handName(state.aiHand) }}</div>
      </div>
    </div>

    <div class="rps-controls" v-if="state.status === 'playing' && state.playerHand === null">
      <button v-for="h in hands" :key="h.id" class="rps-btn" @click="handlePlay(h.id)">
        <span class="rps-btn-icon"><Icon :name="h.icon" /></span>
        <span class="rps-btn-name">{{ h.name }}</span>
      </button>
    </div>

    <div class="rps-next" v-else-if="state.status === 'playing'">
      <button class="btn btn-small" @click="handleNext">下一局 <Icon name="arrow-right" /></button>
    </div>

    <div v-else class="mini-result">
      <div class="mini-result-text">
        {{ state.status === 'player_win' ? '三局占先，你赢了！' : state.status === 'ai_win' ? `${opponent?.name || '对手'}技高一筹，再来？` : '平分秋色，握手言和。' }}
      </div>
      <button class="btn btn-small" @click="handleNext">再来一轮</button>
    </div>
  </div>
</template>

<style scoped>
.rps-panel { padding: 6px 4px; }
.rps-head { display: flex; justify-content: space-between; font-size: 12px; color: var(--text-secondary); margin-bottom: 14px; font-family: var(--font-game); }
.rps-score b { color: var(--gold); font-size: 13px; font-family: var(--font-game); }
.dash { margin: 0 6px; color: var(--text-muted); }
.rps-round { font-size: 11px; color: var(--text-muted); }
.rps-arena {
  display: flex; align-items: center; justify-content: space-around;
  background: var(--bg-paper);
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  border-radius: 2px;
  padding: 16px 8px;
  margin-bottom: 14px;
}
.rps-side { text-align: center; width: 90px; }
.rps-label { font-size: 11px; color: var(--text-muted); }
.rps-hand { font-size: 36px; margin: 6px 0 2px; }
.rps-hand-name { font-size: 11px; color: var(--text-secondary); font-family: var(--font-game); }
.rps-vs { font-size: 16px; font-weight: 600; color: var(--text-muted); font-family: var(--font-game); }
.res-win { color: var(--green); }
.res-lose { color: var(--red); }
.res-draw { color: var(--gold); }
.rps-controls { display: flex; gap: 10px; justify-content: center; }
.rps-btn {
  width: 78px; padding: 10px 4px;
  background: var(--bg-paper);
  border: 1px solid color-mix(in srgb, var(--gold) 25%, transparent);
  border-radius: 2px;
  cursor: pointer;
  display: flex; flex-direction: column; align-items: center; gap: 4px;
  font-family: var(--font-game);
  transition: none;
}
.rps-btn:hover { border-color: var(--gold); background: var(--bg-elevated); color: var(--gold); }
.rps-btn-icon { font-size: 22px; }
.rps-btn-name { font-size: 11px; color: var(--text-primary); }
.rps-next { text-align: center; }
.mini-result { margin-top: 10px; text-align: center; padding: 10px; background: var(--bg-paper); border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent); border-radius: 2px; }
.mini-result-text { font-size: 12px; color: var(--ink); margin-bottom: 8px; font-family: var(--font-game); }
</style>
