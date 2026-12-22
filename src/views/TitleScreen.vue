<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useGameStore } from '../stores/game'
import coverInkJpg from '../assets/cover-ink.jpg'

const router = useRouter()
const store = useGameStore()

function startGame() {
  store.newGame()
  router.push('/game')
}
</script>

<template>
  <div class="title-screen">
    <!-- 封面底图：淡彩水墨田园 -->
    <div class="cover-layer">
      <div class="cover-photo" :style="{ backgroundImage: `url(${coverInkJpg})` }"></div>
      <div class="cover-veil"></div>
    </div>

    <!-- 主内容 -->
    <div class="title-content">
      <div class="title-decoration">
        <span class="line"></span>
        <span class="dot">◆</span>
        <span class="line"></span>
      </div>

      <h1 class="game-title">归园田居</h1>
      <p class="game-subtitle">种豆南山下，草盛豆苗稀</p>

      <p class="game-desc">
        你是一介落榜书生，厌倦了京城繁华与科举沉浮，<br />
        回到终南山下的桃源村，开始一段田园生活。<br />
        种田、经商、结交友人——在这片桃花源中，<br />
        你将找到属于自己的一方天地。
      </p>

      <div class="title-actions">
        <button class="btn btn-gold btn-start" @click="startGame">
          开始新游戏
        </button>
      </div>

      <p class="title-footer">
        温馨治愈 · 田园经营 · 商海博弈
      </p>
    </div>
  </div>
</template>

<style scoped>
.title-screen {
  width: 100vw;
  height: 100vh;
  background: var(--bg-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

/* ========== 封面底图 ========== */
.cover-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.cover-photo {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}
/* 夜读主题下压暗位图，保证浅色题字可读 */
:root[data-theme="night"] .cover-photo {
  filter: brightness(0.42) sepia(0.28) contrast(1.08);
}
:root[data-theme="bamboo"] .cover-photo {
  filter: hue-rotate(-8deg) saturate(0.88);
}
:root[data-theme="suji"] .cover-photo {
  filter: sepia(0.12) saturate(0.94);
}
/* 纸雾让标题文字更清晰 */
.cover-veil {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    ellipse 46% 52% at 50% 48%,
    var(--bg-paper) 0%,
    color-mix(in srgb, var(--bg-paper) 78%, transparent) 52%,
    transparent 100%
  );
  opacity: 0.84;
}
:root[data-theme="night"] .cover-veil {
  opacity: 0.78;
}

/* ========== 标题 ========== */
.title-content {
  position: relative;
  z-index: 10;
  text-align: center;
  animation: slideUp 1.2s ease forwards;
}
@keyframes slideUp {
  from { opacity: 0; transform: translateY(18px); }
  to { opacity: 1; transform: translateY(0); }
}

.title-decoration {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-bottom: 20px;
}
.title-decoration .line {
  width: 60px;
  height: 1px;
  background: var(--gold);
}
.title-decoration .dot {
  color: var(--gold);
  font-size: 12px;
}

.game-title {
  font-family: var(--font-calligraphy);
  font-size: 72px;
  color: var(--ink);
  margin-bottom: 8px;
  letter-spacing: 12px;
  font-weight: normal;
  text-shadow: 2px 2px 4px rgba(0,0,0,0.05);
}

.game-subtitle {
  font-family: var(--font-calligraphy);
  font-size: 22px;
  color: var(--text-secondary);
  margin-bottom: 32px;
  letter-spacing: 4px;
}

.game-desc {
  font-size: 15px;
  color: var(--text-muted);
  line-height: 2;
  margin-bottom: 40px;
  max-width: 480px;
  margin-left: auto;
  margin-right: auto;
}

.title-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
}

.btn-start {
  font-family: var(--font-calligraphy);
  font-size: 24px;
  padding: 14px 60px;
  letter-spacing: 6px;
}

.title-footer {
  margin-top: 48px;
  font-size: 13px;
  color: var(--text-light);
  letter-spacing: 4px;
}

@media (max-width: 860px) {
  .game-title { font-size: 52px; }
}
</style>
