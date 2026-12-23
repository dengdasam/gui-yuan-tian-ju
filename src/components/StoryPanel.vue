<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'
import { useGameStore } from '../stores/game'
import type { Effect } from '../types'

const store = useGameStore()

const node = computed(() => store.currentStoryNode)
const contentRef = ref<HTMLElement | null>(null)

/** 新剧情出现时滚到底部，保证最后一句完整可见，不被裁在可视区外 */
function scrollToBottom() {
  nextTick(() => {
    const el = contentRef.value
    if (el) el.scrollTop = el.scrollHeight
  })
}
watch(
  () => store.dialogueHistory.length,
  () => scrollToBottom()
)
watch(
  () => node.value,
  () => scrollToBottom()
)

const hasChoices = computed(() => {
  return node.value?.choices && node.value.choices.length > 0
})

const hasNext = computed(() => {
  return node.value?.next && !hasChoices.value
})

function handleChoice(choice: { text: string; next: string; effects?: Effect[] }) {
  if (choice.effects) {
    choice.effects.forEach(e => store.applyEffect(e))
  }
  store.goToNode(choice.next)
}

function handleContinue() {
  if (node.value?.next) {
    store.goToNode(node.value.next)
  }
}
</script>

<template>
  <div class="story-panel panel">
    <!-- 场景标题 -->
    <div class="scene-header" v-if="node?.background">
      <span class="scene-icon"><Icon name="mountain" /></span>
      <span class="scene-text">{{ node.background }}</span>
    </div>

    <!-- 剧情文本区 -->
    <div class="story-content" ref="contentRef">
      <!-- 对话列表 -->
      <div
        v-for="(line, i) in store.dialogueHistory"
        :key="i"
        class="dialogue-line fade-in"
        :class="{
          'is-narrator': line.speaker === '旁白',
          'is-player': !line.speaker || line.speaker === '你',
          'is-npc': line.speaker && line.speaker !== '旁白' && line.speaker !== '你'
        }"
      >
        <span v-if="line.speaker && line.speaker !== '旁白' && line.speaker !== '你'" class="speaker-tag">
          {{ line.speaker }}
        </span>
        <span class="dialogue-text">{{ line.content }}</span>
      </div>

      <!-- 空状态 -->
      <div v-if="store.dialogueHistory.length === 0" class="empty-story">
        <p>故事即将展开……</p>
      </div>
    </div>

    <!-- 操作区 -->
    <div class="story-actions">
      <!-- 选择分支 -->
      <div v-if="hasChoices" class="choices">
        <button
          v-for="(choice, i) in node!.choices"
          :key="i"
          class="btn choice-btn fade-in"
          :style="{ animationDelay: `${i * 0.15}s` }"
          @click="handleChoice(choice)"
        >
          {{ choice.text }}
        </button>
      </div>

      <!-- 继续 -->
      <button v-else-if="hasNext" class="btn btn-primary continue-btn" @click="handleContinue">
        继续 ▸
      </button>
    </div>
  </div>
</template>

<style scoped>
.story-panel {
  width: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.scene-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-light);
  margin-bottom: 12px;
  font-size: 14px;
  color: var(--text-muted);
}
.scene-icon { font-size: 18px; }
.scene-text { font-style: italic; }

.story-content {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding-right: 8px;
  /* 始终给滚动条留出位置：Windows/Linux 的经典滚动条不会浮在内容上，也不会在内容变长时突然把排版挤窄 */
  scrollbar-gutter: stable;
}

.dialogue-line {
  margin-bottom: 14px;
  line-height: 1.8;
  animation: fadeIn 0.4s ease forwards;
}

.dialogue-line.is-narrator {
  text-align: center;
  padding: 12px 40px;
  color: var(--text-muted);
  font-style: italic;
  font-size: 13px;
  letter-spacing: 1px;
  border-top: 1px dashed color-mix(in srgb, var(--gold) 25%, transparent);
  border-bottom: 1px dashed color-mix(in srgb, var(--gold) 25%, transparent);
  margin: 16px 0;
}

.dialogue-line.is-player .dialogue-text {
  background: var(--bg-elevated);
  border: 1px solid color-mix(in srgb, var(--gold) 25%, transparent);
  padding: 10px 14px;
  border-radius: 2px;
  display: inline-block;
  color: var(--ink);
}

.dialogue-line.is-npc .dialogue-text {
  color: var(--text-primary);
}

.speaker-tag {
  display: inline-block;
  background: var(--gold);
  color: #1a1917;
  font-family: var(--font-game);
  font-size: 11px;
  padding: 2px 10px;
  border-radius: 2px;
  margin-right: 8px;
  font-weight: 600;
}

.dialogue-text {
  font-size: 15px;
  line-height: 1.9;
}

.empty-story {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: var(--text-muted);
  font-style: italic;
}

.story-actions {
  padding-top: 12px;
  border-top: 1px solid var(--border-light);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.choices {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.choice-btn {
  text-align: left;
  padding: 12px 16px;
  font-size: 15px;
  background: transparent;
  border: 1px solid var(--border-color);
  border-radius: var(--radius);
  cursor: pointer;
  transition: all 0.2s ease;
  color: var(--ink);
  font-family: var(--font-body);
  opacity: 0;
  animation: fadeIn 0.4s ease forwards;
}
.choice-btn:hover {
  background: var(--ink);
  color: var(--text-inverse);
  border-color: var(--ink);
  transform: translateX(4px);
}

.continue-btn {
  align-self: center;
  min-width: 140px;
}
</style>
