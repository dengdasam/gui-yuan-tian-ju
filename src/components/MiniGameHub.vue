<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '../stores/game'
import MiniGamePanel from './MiniGamePanel.vue'
import GoPanel from './GoPanel.vue'
import RpsPanel from './RpsPanel.vue'
import ArcheryPanel from './ArcheryPanel.vue'
import type { MiniGameType } from '../types'

const store = useGameStore()
defineProps<{ show: boolean }>()
const emit = defineEmits<{ close: [] }>()

const session = computed(() => store.miniGameSession)
const opponent = computed(() =>
  store.npcs.find(n => n.id === session.value.opponentNpcId) || null
)

const gameOptions: {
  type: Exclude<MiniGameType, null>
  icon: string
  name: string
  desc: string
  reward: string
}[] = [
  { type: 'gomoku', icon: 'stone-black', name: '五子棋', desc: '十五路棋盘，先连五子者胜', reward: '胜：好感+5、铜钱+20' },
  { type: 'go', icon: 'stone-white', name: '围棋', desc: '九路简化吃子，提子多者胜', reward: '胜：好感+6、铜钱+25' },
  { type: 'rps', icon: 'fist', name: '猜拳', desc: '五局三胜，察言观色猜对手路数', reward: '胜：好感+4、铜钱+15' },
  { type: 'archery', icon: 'bow', name: '射箭', desc: '五箭定胜负，手艺越精越稳', reward: '胜：好感+6、铜钱+25' }
]

function choose(type: Exclude<MiniGameType, null>) {
  store.selectMiniGame(type)
}
</script>

<template>
  <!-- 五子棋沿用原面板（自带遮罩） -->
  <MiniGamePanel v-if="session.gameType === 'gomoku'" :show="show" @close="emit('close')" />

  <Teleport v-else-if="show" to="body">
    <div class="hub-overlay" @click.self="emit('close')">
      <div class="hub-panel">
        <div class="hub-header">
          <div class="hub-opponent">
            <span class="hub-avatar"><Icon :name="opponent?.icon || 'dice'" /></span>
            <div>
              <div class="hub-title">{{ session.gameType ? gameOptions.find(g => g.type === session.gameType)?.name : '村中闲戏' }}</div>
              <div class="hub-sub">{{ opponent ? `与 ${opponent.name} · ${opponent.title}` : '择一游戏与友同乐' }}</div>
            </div>
          </div>
          <div class="hub-header-actions">
            <button v-if="session.gameType" class="hub-back" @click="session.gameType = null"><Icon name="arrow-left" /> 换游戏</button>
            <button class="hub-close" @click="emit('close')"><Icon name="close" /></button>
          </div>
        </div>

        <!-- 游戏选择菜单 -->
        <div v-if="!session.gameType" class="hub-menu">
          <button
            v-for="opt in gameOptions"
            :key="opt.type"
            class="game-option"
            @click="choose(opt.type)"
          >
            <span class="option-icon"><Icon :name="opt.icon" /></span>
            <div class="option-body">
              <div class="option-name">{{ opt.name }}</div>
              <div class="option-desc">{{ opt.desc }}</div>
              <div class="option-reward">{{ opt.reward }}</div>
            </div>
            <span class="option-arrow"><Icon name="arrow-right" /></span>
          </button>
          <div class="hub-note">胜负可增进好感与铜钱，亦能修炼阅历。</div>
        </div>

        <!-- 具体玩法 -->
        <div v-else class="hub-content">
          <GoPanel v-if="session.gameType === 'go'" />
          <RpsPanel v-else-if="session.gameType === 'rps'" />
          <ArcheryPanel v-else-if="session.gameType === 'archery'" />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.hub-overlay {
  position: fixed; inset: 0; z-index: 1000;
  background: var(--overlay);
  display: flex; align-items: center; justify-content: center;
  padding: 16px;
}
.hub-panel {
  width: 420px; max-width: 100%;
  max-height: 92vh;
  overflow-y: auto;
  background: var(--bg-panel);
  border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
  border-radius: 2px;
}
.hub-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 14px;
  background: var(--bg-elevated);
  border-bottom: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
}
.hub-opponent { display: flex; align-items: center; gap: 10px; }
.hub-avatar { font-size: 22px; }
.hub-title { font-size: 12px; font-weight: 600; color: var(--gold); font-family: var(--font-game); }
.hub-sub { font-size: 11px; color: var(--text-muted); font-family: var(--font-game); }
.hub-header-actions { display: flex; gap: 6px; align-items: center; }
.hub-back, .hub-close {
  font-family: var(--font-game);
  font-size: 11px;
  padding: 4px 8px;
  background: transparent;
  border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
  border-radius: 2px;
  color: var(--text-secondary);
  cursor: pointer;
}
.hub-back:hover, .hub-close:hover { border-color: var(--gold); color: var(--gold); background: var(--bg-elevated); }

.hub-menu { padding: 12px; display: flex; flex-direction: column; gap: 8px; }
.game-option {
  display: flex; align-items: center; gap: 12px;
  width: 100%; text-align: left;
  padding: 11px 12px;
  background: var(--bg-paper);
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  border-radius: 2px;
  cursor: pointer;
  font-family: var(--font-game);
  transition: none;
}
.game-option:hover { border-color: color-mix(in srgb, var(--gold) 60%, transparent); background: var(--bg-elevated); }
.option-icon { font-size: 20px; width: 28px; text-align: center; }
.option-body { flex: 1; }
.option-name { font-size: 12px; font-weight: 600; color: var(--ink); font-family: var(--font-game); }
.option-desc { font-size: 11px; color: var(--text-secondary); margin-top: 2px; }
.option-reward { font-size: 10px; color: var(--green); margin-top: 3px; font-family: var(--font-game); }
.option-arrow { color: var(--text-muted); font-size: 12px; }
.hub-note { font-size: 10px; color: var(--text-muted); text-align: center; padding: 4px 0; }

.hub-content { padding: 14px; }
</style>
