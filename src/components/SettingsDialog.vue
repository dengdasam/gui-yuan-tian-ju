<script setup lang="ts">
import { THEMES, ZOOM_LEVELS } from '../data/themes'
import { useSettings } from '../composables/useSettings'
import { showToast } from '../composables/useSettings'

defineProps<{ show: boolean }>()
const emit = defineEmits<{ close: []; 'open-save': [] }>()
const { settings, setTheme, setZoom, setToastEnabled } = useSettings()

function pickTheme(key: (typeof THEMES)[number]['key']) {
  setTheme(key)
  showToast(`已切换至「${THEMES.find(t => t.key === key)?.name}」主题`, 'success', 1600)
}
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="ui-modal-overlay" @click.self="emit('close')">
      <div class="ui-modal settings-modal">
        <div class="ui-modal-title">
          <span><Icon name="settings" /> 外观与设置</span>
          <button class="ui-modal-close" @click="emit('close')"><Icon name="close" /></button>
        </div>

        <div class="setting-block">
          <div class="setting-label">配色主题</div>
          <div class="theme-grid">
            <button
              v-for="t in THEMES"
              :key="t.key"
              class="theme-card"
              :class="{ active: settings.theme === t.key }"
              :style="{ background: t.vars['--bg-primary'], color: t.vars['--text-primary'] }"
              @click="pickTheme(t.key)"
            >
              <span class="theme-swatch" :style="{ background: t.vars['--gold'] }"></span>
              <span class="theme-name">{{ t.name }}</span>
              <span class="theme-desc">{{ t.desc }}</span>
            </button>
          </div>
        </div>

        <div class="setting-block">
          <div class="setting-label">界面大小</div>
          <div class="option-row">
            <button
              v-for="z in ZOOM_LEVELS"
              :key="z"
              class="option-btn"
              :class="{ active: settings.zoom === z }"
              @click="setZoom(z)"
            >{{ z }}%</button>
          </div>
          <p class="setting-hint">整体缩放界面与文字，适合不同屏幕与阅读习惯。</p>
        </div>

        <div class="setting-block">
          <div class="setting-label">轻提示</div>
          <div class="option-row">
            <button
              class="option-btn"
              :class="{ active: settings.toastEnabled }"
              @click="setToastEnabled(true)"
            >开启</button>
            <button
              class="option-btn"
              :class="{ active: !settings.toastEnabled }"
              @click="setToastEnabled(false)"
            >关闭</button>
          </div>
          <p class="setting-hint">右上角浮动提示，不打断当前操作。</p>
        </div>

        <div class="ui-modal-actions">
          <button class="btn" @click="emit('open-save')"><Icon name="scroll" /> 存档管理</button>
          <button class="btn btn-primary" @click="emit('close')">完成</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.settings-modal { max-width: 460px; }
.setting-block { margin-bottom: 16px; }
.setting-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--gold);
  font-family: var(--font-game);
  margin-bottom: 8px;
}
.setting-hint {
  font-size: 11px;
  color: var(--text-muted);
  margin-top: 6px;
}
.theme-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.theme-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 10px 4px;
  border: 1px solid color-mix(in srgb, var(--gold) 25%, transparent);
  border-radius: 2px;
  cursor: pointer;
  font-family: var(--font-game);
  transition: none;
}
.theme-card:hover { border-color: var(--gold); background: var(--bg-elevated); }
.theme-card.active {
  border: 1px solid var(--gold);
  background: var(--bg-elevated);
}
.theme-swatch {
  width: 20px;
  height: 4px;
  border-radius: 2px;
  margin-bottom: 3px;
}
.theme-name { font-size: 12px; font-weight: 600; }
.theme-desc { font-size: 10px; opacity: 0.72; }

.option-row { display: flex; gap: 6px; flex-wrap: wrap; }
.option-btn {
  flex: 1;
  min-width: 56px;
  padding: 6px 8px;
  font-family: var(--font-game);
  font-size: 12px;
  color: var(--text-secondary);
  background: var(--bg-primary);
  border: 1px solid color-mix(in srgb, var(--gold) 25%, transparent);
  border-radius: 2px;
  cursor: pointer;
  transition: none;
}
.option-btn:hover { border-color: var(--gold); background: var(--bg-elevated); }
.option-btn.active {
  background: var(--gold);
  color: #1a1917;
  border-color: var(--gold);
}
</style>
