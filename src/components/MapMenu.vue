<script setup lang="ts">
import { computed } from 'vue'
import { PANEL_GROUPS, type PanelKey } from '../data/navigation'
import { useGameStore } from '../stores/game'

const props = defineProps<{ open: boolean; current: PanelKey }>()
const emit = defineEmits<{ close: []; select: [key: PanelKey] }>()
const store = useGameStore()

function badgeFor(key: PanelKey): number {
  if (key === 'quest') return store.questNotifications.length
  if (key === 'achievement') return store.achievementState.notificationQueue.filter(n => !n.read).length
  if (key === 'character') return store.player.skillPoints + store.player.attributePoints
  if (key === 'homestead') return store.homesteadCanCollect ? 1 : 0
  return 0
}

const currentLabel = computed(() =>
  PANEL_GROUPS.flatMap(g => g.panels).find(p => p.key === props.current)?.label ?? ''
)
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="ui-modal-overlay" @click.self="emit('close')">
      <div class="ui-modal map-modal">
        <div class="ui-modal-title">
          <span>▦ 村居导览</span>
          <button class="ui-modal-close" @click="emit('close')"><Icon name="close" /></button>
        </div>

        <template v-for="(group, gi) in PANEL_GROUPS" :key="group.key">
          <div v-if="gi > 0" class="map-path">· · ·</div>
          <div class="map-area">
            <div class="map-area-title"><Icon :name="group.icon" /> {{ group.label }}</div>
            <div class="map-area-grid">
              <button
                v-for="panel in group.panels"
                :key="panel.key"
                class="map-loc"
                :class="{ active: current === panel.key }"
                @click="emit('select', panel.key); emit('close')"
              >
                <span class="map-loc-icon"><Icon :name="panel.icon" /></span>
                <span class="map-loc-label">{{ panel.label }}</span>
                <span v-if="badgeFor(panel.key) > 0" class="map-badge">{{ badgeFor(panel.key) }}</span>
              </button>
            </div>
            <p class="map-area-desc">{{ group.panels.map(p => p.desc).join(' · ') }}</p>
          </div>
        </template>

        <div class="map-foot">当前所在：{{ currentLabel }}</div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.map-modal { max-width: 420px; }
.map-area {
  border: 1px dashed color-mix(in srgb, var(--gold) 30%, transparent);
  border-radius: 2px;
  padding: 10px 12px;
  background: var(--bg-primary);
}
.map-area-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--gold);
  font-family: var(--font-game);
  letter-spacing: 2px;
  text-align: center;
  margin-bottom: 8px;
}
.map-area-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
}
.map-loc {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-width: 62px;
  padding: 7px 10px;
  font-family: var(--font-game);
  font-size: 12px;
  color: var(--text-primary);
  background: var(--bg-paper);
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  border-radius: 2px;
  cursor: pointer;
  transition: none;
}
.map-loc:hover {
  border-color: var(--gold);
  color: var(--gold);
  background: var(--bg-elevated);
}
.map-loc.active {
  background: var(--gold);
  color: #1a1917;
  border-color: var(--gold);
}
.map-loc-icon { font-size: 16px; }
.map-badge {
  position: absolute;
  top: -5px;
  right: -5px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 2px;
  background: var(--red);
  color: var(--text-inverse);
  font-size: 10px;
  line-height: 16px;
  text-align: center;
  font-family: var(--font-game);
}
.map-area-desc {
  margin-top: 7px;
  font-size: 11px;
  color: var(--text-muted);
  text-align: center;
}
.map-path {
  text-align: center;
  color: var(--gold);
  font-size: 11px;
  letter-spacing: 6px;
  padding: 6px 0;
}
.map-foot {
  margin-top: 12px;
  text-align: center;
  font-size: 11px;
  color: var(--text-muted);
}
</style>
