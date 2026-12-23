<script setup lang="ts">
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/game'
import { skillCategories, getSkillsByCategory, attributeMeta } from '../data/skills'
import { titles } from '../data/achievements'
import { showToast } from '../composables/useSettings'
import type { SkillCategory } from '../types'

const store = useGameStore()
const activeCategory = ref<SkillCategory>('农耕')

function doUpgradeAttribute(key: Parameters<typeof store.upgradeAttribute>[0]) {
  if (store.upgradeAttribute(key)) {
    showToast('属性点分配成功', 'success')
  } else {
    showToast('没有可用的属性点', 'warn')
  }
}

function doUpgradeSkill(skillId: string) {
  const block = store.getSkillUpgradeBlock(skillId)
  if (block) {
    showToast(`无法升级：${block}`, 'warn')
    return
  }
  if (store.upgradeSkill(skillId)) {
    showToast('技能提升成功', 'success')
  }
}

const skills = computed(() => getSkillsByCategory(activeCategory.value))
const currentTitle = computed(() =>
  titles.find(t => t.id === store.achievementState.currentTitleId) || null
)

const bonusSummary = computed(() => [
  { label: '产量', value: `+${store.yieldBonusPercent}%`, show: store.yieldBonusPercent > 0 },
  { label: '售价', value: `+${store.goldBonusPercent}%`, show: store.goldBonusPercent > 0 },
  { label: '体力上限', value: `+${store.effectiveMaxStamina - store.player.maxStamina}`, show: store.effectiveMaxStamina > store.player.maxStamina },
  { label: '声望', value: `+${store.fameBonusPercent}%`, show: store.fameBonusPercent > 0 },
  { label: '好感', value: `+${store.affectionBonusPercent}%`, show: store.affectionBonusPercent > 0 },
  { label: '加工效率', value: `+${store.processingBoostPercent}%`, show: store.processingBoostPercent > 0 }
].filter(b => b.show))

const expPercent = computed(() =>
  Math.min(100, Math.round(store.player.exp / store.expNeeded * 100))
)
</script>

<template>
  <div class="character-panel panel">
    <h3 class="panel-title"><Icon name="person" /> 角色育成</h3>

    <!-- 等级与经验 -->
    <div class="level-card">
      <div class="level-row">
        <div class="level-badge">Lv.{{ store.player.level }}</div>
        <div class="level-meta">
          <div class="level-name">{{ store.player.name }} · 桃源居者</div>
          <div class="exp-text">修为 {{ store.player.exp }} / {{ store.expNeeded }}</div>
        </div>
        <div class="point-pills">
          <span v-if="store.player.skillPoints > 0" class="point-pill skill">技能点 {{ store.player.skillPoints }}</span>
          <span v-if="store.player.attributePoints > 0" class="point-pill attr">属性点 {{ store.player.attributePoints }}</span>
        </div>
      </div>
      <div class="exp-bar"><div class="exp-fill" :style="{ width: expPercent + '%' }"></div></div>
      <div class="stamina-line">
        <span>体力 {{ store.player.stamina }} / {{ store.effectiveMaxStamina }}</span>
        <span v-if="store.player.stamina > store.player.maxStamina" class="bonus-note">（含加成）</span>
      </div>
    </div>

    <!-- 称号与加成总览 -->
    <div class="section-block">
      <div class="section-title"><Icon name="crown" /> 当前称号与生效加成</div>
      <div class="title-banner" v-if="currentTitle">
        <span class="title-icon"><Icon :name="currentTitle.icon" /></span>
        <div>
          <div class="title-name">{{ currentTitle.name }}</div>
          <div class="title-desc">{{ currentTitle.effect?.description || currentTitle.description }}</div>
        </div>
      </div>
      <div class="title-banner empty" v-else>
        <span>尚未装备称号，可在「<Icon name="trophy" /> 成就」中装备已解锁称号</span>
      </div>
      <div class="bonus-list" v-if="bonusSummary.length">
        <span v-for="b in bonusSummary" :key="b.label" class="bonus-chip">{{ b.label }} {{ b.value }}</span>
      </div>
    </div>

    <!-- 属性分配 -->
    <div class="section-block">
      <div class="section-title">
        <Icon name="chart" /> 四维属性
        <span v-if="store.player.attributePoints > 0" class="section-hint">可分配 {{ store.player.attributePoints }} 点</span>
      </div>
      <div class="attr-grid">
        <div v-for="attr in attributeMeta" :key="attr.key" class="attr-card">
          <div class="attr-head">
            <span class="attr-icon"><Icon :name="attr.icon" /></span>
            <span class="attr-name">{{ attr.name }}</span>
            <span class="attr-value">{{ store.player.attributes[attr.key] }}</span>
          </div>
          <div class="attr-desc">{{ attr.description }}</div>
          <button
            class="btn btn-small attr-up"
            :disabled="store.player.attributePoints < 1"
            @click="doUpgradeAttribute(attr.key)"
          >＋ 提升</button>
        </div>
      </div>
    </div>

    <!-- 技能树 -->
    <div class="section-block">
      <div class="section-title">
        <Icon name="herb" /> 技能树
        <span v-if="store.player.skillPoints > 0" class="section-hint">可用 {{ store.player.skillPoints }} 技能点</span>
      </div>
      <div class="category-tabs">
        <button
          v-for="cat in skillCategories"
          :key="cat.id"
          class="cat-tab"
          :class="{ active: activeCategory === cat.id }"
          @click="activeCategory = cat.id"
        ><Icon :name="cat.icon" /> {{ cat.name }}</button>
      </div>
      <div class="category-desc">{{ skillCategories.find(c => c.id === activeCategory)?.description }}</div>

      <div class="skill-list">
        <div v-for="node in skills" :key="node.id" class="skill-card"
          :class="{ maxed: store.getSkillLevel(node.id) >= node.maxLevel, locked: !!store.getSkillUpgradeBlock(node.id) }">
          <div class="skill-top">
            <span class="skill-icon"><Icon :name="node.icon" /></span>
            <div class="skill-head">
              <span class="skill-name">{{ node.name }}</span>
              <span class="skill-level">{{ store.getSkillLevel(node.id) }} / {{ node.maxLevel }}</span>
            </div>
            <span class="skill-level-dots">
              <i v-for="n in node.maxLevel" :key="n" :class="{ on: n <= store.getSkillLevel(node.id) }"></i>
            </span>
          </div>
          <div class="skill-desc">{{ node.description }}</div>
          <div class="skill-effect">{{ node.effectLabel }}</div>
          <div class="skill-foot">
            <span class="skill-req" v-if="store.getSkillUpgradeBlock(node.id)">
              {{ store.getSkillUpgradeBlock(node.id) }}
            </span>
            <span class="skill-req ready" v-else>消耗 {{ node.costPerLevel }} 技能点</span>
            <button
              class="btn btn-small"
              :disabled="!!store.getSkillUpgradeBlock(node.id)"
              @click="doUpgradeSkill(node.id)"
            >{{ store.getSkillLevel(node.id) > 0 ? '精进' : '习得' }}</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.character-panel { padding: 12px; }
.panel-title { margin-bottom: 10px; font-family: var(--font-game); font-size: 12px; color: var(--gold); font-weight: 600; display: flex; align-items: center; gap: 6px; }

.level-card {
  background: var(--bg-paper);
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  border-radius: 2px;
  padding: 10px;
  margin-bottom: 12px;
}
.level-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.level-badge {
  background: var(--gold);
  color: #1a1917;
  font-size: 12px;
  font-weight: 600;
  padding: 4px 9px;
  border-radius: 2px;
  font-family: var(--font-game);
}
.level-meta { flex: 1; min-width: 110px; }
.level-name { font-size: 12px; font-weight: 600; color: var(--text-primary); font-family: var(--font-game); }
.exp-text { font-size: 11px; color: var(--text-muted); font-family: var(--font-game); }
.point-pills { display: flex; flex-direction: column; gap: 3px; }
.point-pill {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 2px;
  white-space: nowrap;
  font-family: var(--font-game);
}
.point-pill.skill { background: var(--gold-light); color: var(--ink); }
.point-pill.attr { background: var(--green-light); color: var(--ink); }
.exp-bar {
  height: 5px;
  background: var(--border-light);
  border-radius: 2px;
  margin-top: 8px;
  overflow: hidden;
}
.exp-fill { height: 100%; background: var(--gold); border-radius: 2px; transition: none; }
.stamina-line { font-size: 11px; color: var(--text-secondary); margin-top: 6px; }
.bonus-note { color: var(--green); }

.section-block { margin-bottom: 14px; }
.section-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--gold);
  font-family: var(--font-game);
  border-left: 2px solid var(--gold);
  padding-left: 7px;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.section-hint { font-size: 10px; color: var(--red); font-weight: 400; }

.title-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  background: var(--bg-paper);
  border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
  border-radius: 2px;
}
.title-banner.empty { font-size: 11px; color: var(--text-muted); border-color: color-mix(in srgb, var(--gold) 20%, transparent); }
.title-icon { font-size: 20px; }
.title-name { font-size: 12px; font-weight: 600; color: var(--ink); font-family: var(--font-game); }
.title-desc { font-size: 10px; color: var(--text-secondary); }
.bonus-list { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 7px; }
.bonus-chip {
  font-size: 10px;
  padding: 2px 7px;
  background: var(--green-light);
  color: var(--ink);
  border-radius: 2px;
  font-family: var(--font-game);
}

.attr-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
.attr-card {
  background: var(--bg-paper);
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  border-radius: 2px;
  padding: 8px;
}
.attr-head { display: flex; align-items: center; gap: 5px; }
.attr-icon { font-size: 14px; }
.attr-name { font-size: 12px; font-weight: 600; color: var(--text-primary); flex: 1; font-family: var(--font-game); }
.attr-value { font-size: 12px; font-weight: 600; color: var(--gold); font-family: var(--font-game); }
.attr-desc { font-size: 10px; color: var(--text-muted); margin: 4px 0 6px; }
.attr-up { width: 100%; }

.category-tabs { display: flex; gap: 4px; margin-bottom: 5px; }
.cat-tab {
  flex: 1;
  font-family: var(--font-game);
  font-size: 11px;
  padding: 5px 4px;
  border: 1px solid color-mix(in srgb, var(--gold) 25%, transparent);
  background: var(--bg-paper);
  color: var(--text-muted);
  border-radius: 2px;
  cursor: pointer;
}
.cat-tab.active { background: var(--gold); color: #1a1917; border-color: var(--gold); }
.category-desc { font-size: 10px; color: var(--text-muted); margin-bottom: 8px; }

.skill-list { display: flex; flex-direction: column; gap: 7px; }
.skill-card {
  background: var(--bg-paper);
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  border-radius: 2px;
  padding: 8px 9px;
}
.skill-card.maxed { border-color: var(--gold-light); }
.skill-top { display: flex; align-items: center; gap: 7px; }
.skill-icon { font-size: 17px; }
.skill-head { flex: 1; display: flex; align-items: baseline; gap: 6px; }
.skill-name { font-size: 12px; font-weight: 600; color: var(--text-primary); font-family: var(--font-game); }
.skill-level { font-size: 10px; color: var(--text-muted); }
.skill-level-dots { display: flex; gap: 2px; }
.skill-level-dots i {
  width: 5px; height: 5px; border-radius: 2px;
  background: var(--border-light);
}
.skill-level-dots i.on { background: var(--gold); }
.skill-desc { font-size: 10px; color: var(--text-secondary); margin: 5px 0 3px; }
.skill-effect { font-size: 10px; color: var(--green); }
.skill-foot {
  display: flex; align-items: center; justify-content: space-between;
  margin-top: 6px; gap: 6px;
}
.skill-req { font-size: 10px; color: var(--red); }
.skill-req.ready { color: var(--text-muted); }
</style>
