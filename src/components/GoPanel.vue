<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useGameStore } from '../stores/game'
import { useGo } from '../composables/useMiniGames'

const store = useGameStore()
const { state, placeStone, pass, aiMove, finishByScore, reset } = useGo()
const showResult = ref(false)
const resultMessage = ref('')
let aiTimer: ReturnType<typeof setTimeout> | null = null

const opponent = computed(() =>
  store.npcs.find(n => n.id === store.miniGameSession.opponentNpcId) || null
)
const cells = computed(() => Array.from({ length: 9 }, (_, r) =>
  Array.from({ length: 9 }, (_, c) => ({ r, c }))).flat())

function applyReward(outcome: 'win' | 'lose' | 'draw') {
  const npcId = store.miniGameSession.opponentNpcId
  if (!npcId) return
  if (outcome === 'win') {
    store.applyEffect({ type: 'affection', target: npcId, value: 6 })
    store.applyEffect({ type: 'gold', value: 25 })
    store.gainExp(20, `与${opponent.value?.name || '对手'}对弈围棋获胜`)
    store.addLog(`与${opponent.value?.name || '对手'}围棋对弈获胜！好感+6，铜钱+25`, 'action')
  } else if (outcome === 'draw') {
    store.applyEffect({ type: 'affection', target: npcId, value: 2 })
    store.gainExp(8, '围棋和棋')
  }
}

function handleClick(r: number, c: number) {
  if (state.value.status !== 'playing' || state.value.currentPlayer !== 1) return
  if (!placeStone(r, c, 1)) return
  if (state.value.status !== 'playing') return
  aiTimer = setTimeout(() => {
    aiMove()
    aiTimer = null
  }, 320)
}

function handlePass() {
  if (state.value.status !== 'playing') return
  const r = pass()
  if (r === 'finished') return
  aiTimer = setTimeout(() => {
    aiMove()
    aiTimer = null
  }, 300)
}

function handleFinish() {
  if (state.value.status !== 'playing') return
  finishByScore()
  settle()
}

function settle() {
  if (state.value.status === 'player_win') {
    resultMessage.value = '🎉 提子占优，你赢了这局！'
    applyReward('win')
  } else if (state.value.status === 'ai_win') {
    resultMessage.value = `${opponent.value?.name || '对手'}提子更多，惜败一局。`
    applyReward('lose')
  } else {
    resultMessage.value = '双方势均力敌，握手言和。'
    applyReward('draw')
  }
  showResult.value = true
}

function handleRestart() {
  if (aiTimer) clearTimeout(aiTimer)
  reset()
  showResult.value = false
}

onMounted(() => {
  if (aiTimer) clearTimeout(aiTimer)
  reset()
  showResult.value = false
})
</script>

<template>
  <div class="go-panel">
    <div class="go-head">
      <div class="go-score">
        <span>黑（你）提 {{ state.captures.player }} 子</span>
        <span class="vs">·</span>
        <span>白（{{ opponent?.name || '对手' }}）提 {{ state.captures.ai }} 子</span>
      </div>
      <div class="go-turn" v-if="state.status === 'playing'">
        {{ state.currentPlayer === 1 ? '轮到你落子' : '对手思索中……' }}
      </div>
    </div>

    <div class="go-board-wrap">
      <div class="go-board">
        <div
          v-for="cell in cells"
          :key="cell.r + '-' + cell.c"
          class="go-point"
          :class="{ 'go-black': state.board[cell.r][cell.c] === 1, 'go-white': state.board[cell.r][cell.c] === 2, 'go-last': state.lastMove?.row === cell.r && state.lastMove?.col === cell.c }"
          @click="handleClick(cell.r, cell.c)"
        ></div>
      </div>
    </div>

    <div class="go-rules">九路简化围棋：围堵对方棋子气尽即可提子，以提子数决胜负；连虚手四次自动终局。</div>

    <div class="go-actions">
      <button class="btn btn-small" :disabled="state.status !== 'playing'" @click="handlePass">虚手</button>
      <button class="btn btn-small" :disabled="state.status !== 'playing'" @click="handleFinish">终局结算</button>
      <button class="btn btn-small" @click="handleRestart">重开</button>
    </div>

    <div v-if="showResult" class="mini-result">
      <div class="mini-result-text">{{ resultMessage }}</div>
      <button class="btn btn-small" @click="handleRestart">再来一局</button>
    </div>
  </div>
</template>

<style scoped>
.go-panel { padding: 6px 4px; }
.go-head { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--text-secondary); margin-bottom: 10px; }
.go-score { display: flex; gap: 6px; }
.vs { color: var(--text-muted); }
.go-turn { color: var(--red); }
.go-board-wrap { display: flex; justify-content: center; }
.go-board {
  position: relative;
  width: 300px; height: 300px;
  background: #dcb468;
  border: 2px solid var(--text-muted);
  border-radius: 3px;
  display: grid;
  grid-template-columns: repeat(9, 1fr);
  grid-template-rows: repeat(9, 1fr);
  padding: 12px;
}
.go-point {
  position: relative;
  border-right: 1px solid rgba(80, 55, 25, 0.5);
  border-bottom: 1px solid rgba(80, 55, 25, 0.5);
  cursor: pointer;
}
.go-point::after {
  content: '';
  position: absolute;
  width: 26px; height: 26px;
  border-radius: 50%;
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  transition: transform 0.12s;
}
.go-point.go-black::after {
  background: radial-gradient(circle at 35% 30%, #555, #111);
  box-shadow: 1px 1px 3px rgba(0,0,0,0.4);
}
.go-point.go-white::after {
  background: radial-gradient(circle at 35% 30%, #fff, #d8d8d8);
  box-shadow: 1px 1px 3px rgba(0,0,0,0.3);
}
.go-point.go-last::before {
  content: '';
  position: absolute;
  width: 6px; height: 6px;
  border-radius: 50%;
  background: var(--red);
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  z-index: 2;
}
.go-rules { font-size: 10px; color: var(--text-muted); margin: 9px 0; line-height: 1.5; }
.go-actions { display: flex; gap: 8px; justify-content: center; }
.mini-result { margin-top: 10px; text-align: center; padding: 8px; background: var(--bg-paper); border: 1px solid var(--border-light); border-radius: var(--radius); }
.mini-result-text { font-size: 12px; color: var(--ink); margin-bottom: 7px; }
</style>
