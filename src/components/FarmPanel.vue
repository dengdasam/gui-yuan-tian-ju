<script setup lang="ts">
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/game'
import { crops } from '../data/crops'
import { getCropName, getCropIcon, canPlantInSeason, getPlantProgress } from '../composables/useGameHelpers'
import { showToast } from '../composables/useSettings'
import { WEATHER_EFFECTS } from '../data/weather'

const store = useGameStore()
const showPlant = ref(false)
const showExpand = ref(false)
const showBatch = ref(false)
const batchCropId = ref<string>('')
const selectedLand = ref<number | null>(null)
const showToolMenu = ref<number | null>(null)

const maxLands = 6

/** 背包中可对田使用的工具物品 */
const toolItems = computed(() =>
  store.player.inventory.filter(i => i.type === 'tool')
)
const expandCost = computed(() => {
  const currentCount = store.farmLands.length
  if (currentCount >= maxLands) return 0
  // 扩展费用逐级递增
  const costs = [0, 0, 0, 150, 250, 400] // 第4/5/6块田的价格
  return costs[currentCount] || 0
})

const canExpand = computed(() =>
  store.farmLands.length < maxLands && store.player.gold >= expandCost.value
)

function expandLand() {
  if (!canExpand.value) return
  const cost = expandCost.value
  if (store.expandLand()) {
    showToast(`开垦了新田地，花费 ${cost} 文`, 'success')
  } else {
    showToast('铜钱不足，无法开垦', 'warn')
  }
  showExpand.value = false
}

function openPlant(landId: number) {
  selectedLand.value = landId
  showPlant.value = true
}

function doPlant(cropId: string) {
  if (selectedLand.value !== null) {
    const name = crops.find(c => c.id === cropId)?.name ?? '作物'
    const ok = store.plantCrop(selectedLand.value, cropId)
    showToast(ok ? `种下了【${name}】` : '无法种植：季节不符、体力不足或铜钱不够', ok ? 'success' : 'warn')
    showPlant.value = false
    selectedLand.value = null
  }
}

function doHarvest(landId: number) {
  const land = store.farmLands.find(l => l.id === landId)
  const name = land?.crop ? crops.find(c => c.id === land.crop)?.name ?? '作物' : '作物'
  if (store.harvestCrop(landId)) {
    showToast(`收获了【${name}】`, 'success')
  } else {
    showToast('这块田还不能收获', 'warn')
  }
}

function availableCrops() {
  return crops.filter(c => canPlantInSeason(c.id, store.date.season))
}

function getLandProgress(land: typeof store.farmLands[0]) {
  return getPlantProgress(land, store.totalDays)
}

const readyLands = computed(() => store.farmLands.filter(l => l.ready))
const emptyLands = computed(() => store.farmLands.filter(l => !l.crop))
const affordableActions = computed(() => Math.floor(store.player.stamina / 10))
const batchCrops = computed(() => availableCrops())

/** 今日天气对农事的影响提示 */
const todayEffect = computed(() => store.weatherEffect)
const todayEffectClasses = computed(() => ({
  up: todayEffect.value.growthMod > 0 || todayEffect.value.yieldMod > 0,
  down: todayEffect.value.growthMod < 0 || todayEffect.value.yieldMod < 0
}))
const forecast = computed(() =>
  store.weatherForecast.map((w, i) => ({
    day: i === 0 ? '今日' : i === 1 ? '明日' : '后日',
    weather: w,
    icon: WEATHER_EFFECTS[w].icon,
    note: WEATHER_EFFECTS[w].growthMod > 0 ? '生长加速'
      : WEATHER_EFFECTS[w].growthMod < 0 ? '作物受冻'
      : WEATHER_EFFECTS[w].yieldMod > 0 ? `收获 +${WEATHER_EFFECTS[w].yieldMod}%`
      : WEATHER_EFFECTS[w].yieldMod < 0 ? `收获 ${WEATHER_EFFECTS[w].yieldMod}%`
      : '如常'
  }))
)

function gather(index: number) {
  if (store.forageDone) {
    showToast('今日山货已采，明日再来', 'info')
    return
  }
  if (store.player.stamina < 5) {
    showToast('体力不足，歇口气再去', 'warn')
    return
  }
  const r = store.gatherForage(index)
  if (r.ok) {
    showToast(`采得【${r.name}】×${r.qty}，消耗 5 点体力`, 'success')
  }
}

function openBatch() {
  if (!batchCrops.value.some(c => c.id === batchCropId.value)) {
    batchCropId.value = batchCrops.value[0]?.id ?? ''
  }
  showBatch.value = true
}

function batchHarvest() {
  let done = 0
  for (const land of readyLands.value) {
    if (store.player.stamina < 10) break
    if (store.harvestCrop(land.id)) done++
  }
  if (done > 0) {
    showToast(`已收获 ${done} 块田，消耗体力 ${done * 10}`, 'success')
  } else {
    showToast('没有可收获的田地，或体力不足', 'warn')
  }
}

function batchPlant() {
  const cropId = batchCropId.value
  if (!cropId) return
  const crop = crops.find(c => c.id === cropId)
  if (!crop) return
  let done = 0
  for (const land of emptyLands.value) {
    if (store.player.stamina < 10) break
    const seed = store.player.inventory.find(i => i.itemId === `${cropId}_seed`)
    if (!seed || seed.quantity <= 0) {
      if (store.player.gold < crop.buySeedPrice) break
    }
    if (store.plantCrop(land.id, cropId)) done++
  }
  if (done > 0) {
    showToast(`已种下【${crop.name}】×${done}，消耗体力 ${done * 10}`, 'success')
  } else {
    showToast('没有空闲田地，或体力/铜钱不足', 'warn')
  }
}
</script>

<template>
  <div class="farm-panel panel">
    <div class="panel-header flex-between">
      <h3 class="panel-title"><Icon name="grain" /> 我的田地</h3>
      <div class="header-right">
        <span class="land-count">{{ store.plantedLands.length }}/{{ store.farmLands.length }} 块已种</span>
        <button class="btn btn-tiny" @click="openBatch"><Icon name="hammer" /> 一键操作</button>
        <button
          v-if="store.farmLands.length < maxLands"
          class="btn btn-tiny"
          @click="showExpand = !showExpand"
        >+ 开垦</button>
      </div>
    </div>

    <!-- 天气与农事提示 -->
    <div class="weather-strip">
      <div class="weather-today" :class="todayEffectClasses">
        <Icon :name="todayEffect.icon" />
        <span class="weather-today-text">今日{{ store.date.weather }}：{{ todayEffect.proverb }}</span>
      </div>
      <div class="weather-forecast">
        <span v-for="f in forecast" :key="f.day" class="forecast-item" :title="f.note">
          <span class="forecast-day">{{ f.day }}</span>
          <Icon :name="f.icon" :size="14" />
          <span class="forecast-weather">{{ f.weather }}</span>
        </span>
      </div>
    </div>

    <!-- 山间采集 -->
    <div class="forage-card">
      <div class="forage-head">
        <span class="forage-title"><Icon name="leaf" /> 今日山货</span>
        <span class="forage-hint" v-if="store.forageDone">今日已采</span>
        <span class="forage-hint" v-else>每次消耗 5 体力</span>
      </div>
      <div class="forage-list">
        <button
          v-for="(o, i) in store.forageOffer"
          :key="o.itemId"
          class="forage-btn"
          :disabled="store.forageDone || store.player.stamina < 5"
          @click="gather(i)"
        >
          <span class="forage-icon"><Icon :name="o.icon" /></span>
          <span class="forage-body">
            <span class="forage-name">{{ o.name }} ×{{ o.qty }}</span>
            <span class="forage-sub">{{ o.note || '可送礼或直接出售' }}</span>
          </span>
          <span class="forage-action">{{ store.forageDone ? '已采' : '去采' }}</span>
        </button>
      </div>
    </div>

    <!-- 扩展面板 -->
    <div v-if="showExpand" class="expand-card">
      <div class="expand-info">
        <span>开垦第{{ store.farmLands.length + 1 }}块田地</span>
        <span class="expand-cost">{{ expandCost }}文</span>
      </div>
      <button
        class="btn btn-small btn-gold"
        :disabled="!canExpand"
        @click="expandLand"
      >
        {{ canExpand ? '确认开垦' : store.player.gold < expandCost ? '铜钱不足' : '已满' }}
      </button>
      <button class="btn btn-small" @click="showExpand = false">取消</button>
    </div>

    <!-- 田地列表 -->
    <div class="lands">
      <div
        v-for="land in store.farmLands"
        :key="land.id"
        class="land-item"
        :class="{ ready: land.ready, planted: land.crop && !land.ready }"
      >
        <div class="land-info">
          <span class="land-name">田 {{ land.id + 1 }}</span>
          <span v-if="land.crop" class="land-crop">
            <Icon :name="getCropIcon(land.crop)" /> {{ getCropName(land.crop) }}
          </span>
          <span v-else class="land-empty">空闲</span>
        </div>

        <!-- 进度条 -->
        <div v-if="land.crop && !land.ready" class="progress-bar">
          <div class="progress-fill" :style="{ width: getLandProgress(land) + '%' }"></div>
          <span class="progress-text">{{ getLandProgress(land) }}%</span>
        </div>

        <div class="land-actions">
          <button v-if="!land.crop" class="btn btn-small" @click="openPlant(land.id)">
            种植
          </button>
          <button v-else-if="land.ready" class="btn btn-small btn-gold" @click="doHarvest(land.id)">
            收获
          </button>
          <div v-else class="growing-badge">生长中</div>
          <!-- 工具使用入口 -->
          <button
            v-if="land.crop && toolItems.length > 0"
            class="btn btn-tiny btn-tool"
            @click="showToolMenu = showToolMenu === land.id ? null : land.id"
          ><Icon name="wrench" /></button>
        </div>

        <!-- 工具菜单 -->
        <div v-if="showToolMenu === land.id" class="tool-menu">
          <div v-for="item in toolItems" :key="item.itemId" class="tool-menu-item"
            @click="store.useShopItem(item.itemId, land.id); showToolMenu = null">
            <span><Icon :name="item.icon" /> {{ item.name }} ×{{ item.quantity }}</span>
            <span class="tool-use-label">使用 <Icon name="arrow-right" /></span>
          </div>
          <button class="btn btn-tiny" @click="showToolMenu = null" style="width:100%;margin-top:4px">关闭</button>
        </div>
      </div>
    </div>

    <!-- 种植弹窗 -->
    <div v-if="showPlant" class="plant-modal">
      <div class="plant-modal-bg" @click="showPlant = false"></div>
      <div class="plant-modal-content panel">
        <h4>选择作物种植</h4>
        <p class="modal-hint">当前季节：{{ store.seasonName }}</p>
        <div class="crop-list">
          <div
            v-for="crop in availableCrops()"
            :key="crop.id"
            class="crop-option card"
            @click="doPlant(crop.id)"
          >
            <span class="crop-icon"><Icon :name="crop.icon" /></span>
            <div class="crop-info">
              <span class="crop-name">{{ crop.name }}</span>
              <span class="crop-desc">种子 {{ crop.buySeedPrice }}文 | {{ crop.growthDays }}天成熟</span>
            </div>
          </div>
        </div>
        <button class="btn" @click="showPlant = false">取消</button>
      </div>
    </div>

    <!-- 一键批量操作弹窗 -->
    <Teleport to="body">
      <div v-if="showBatch" class="ui-modal-overlay" @click.self="showBatch = false">
        <div class="ui-modal">
          <div class="ui-modal-title">
            <span><Icon name="hammer" /> 一键农事</span>
            <button class="ui-modal-close" @click="showBatch = false"><Icon name="close" /></button>
          </div>

          <p class="ui-modal-note">
            当前体力 {{ store.player.stamina }}/{{ store.effectiveMaxStamina }}，约可完成
            <strong>{{ affordableActions }}</strong> 次农事（每次消耗 10 点体力）。体力不足时会自动停下。
          </p>

          <div class="batch-row">
            <div>
              <div class="batch-title"><Icon name="grain" /> 一键收获</div>
              <div class="batch-desc">{{ readyLands.length }} 块已成熟 · 全部收获需 {{ readyLands.length * 10 }} 体力</div>
            </div>
            <button class="btn btn-small btn-gold" :disabled="readyLands.length === 0 || affordableActions === 0" @click="batchHarvest">
              收获
            </button>
          </div>

          <div class="batch-row">
            <div>
              <div class="batch-title"><Icon name="sprout" /> 一键播种</div>
              <div class="batch-desc">{{ emptyLands.length }} 块空闲 · 选好作物后种满空闲田</div>
            </div>
            <button class="btn btn-small" :disabled="emptyLands.length === 0 || affordableActions === 0 || !batchCropId" @click="batchPlant">
              播种
            </button>
          </div>

          <div class="batch-crop-picker">
            <label class="batch-label">批量播种作物（当季）</label>
            <select v-model="batchCropId" class="batch-select">
              <option v-for="c in batchCrops" :key="c.id" :value="c.id">
                <Icon :name="c.icon" /> {{ c.name }} · 种子 {{ c.buySeedPrice }}文 · {{ c.growthDays }}天
              </option>
            </select>
          </div>

          <div class="ui-modal-actions">
            <button class="btn btn-primary" @click="showBatch = false">关闭</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.farm-panel {
  position: relative;
}

.panel-header {
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--ink);
}

.land-count {
  font-size: 12px;
  color: var(--text-muted);
}

.btn-tiny {
  font-family: var(--font-body);
  font-size: 11px;
  padding: 2px 8px;
  background: var(--bg-paper);
  border: 1px solid var(--border-light);
  border-radius: 4px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s;
}
.btn-tiny:hover {
  border-color: var(--gold);
  color: var(--gold);
}
.btn-tool {
  font-size: 14px; padding: 2px 6px;
  background: #e0f2fe; border-color: #bae6fd; color: #0369a1;
}
.btn-tool:hover { background: #bae6fd; border-color: #7dd3fc; color: #0284c7; }

/* 工具菜单 */
.tool-menu {
  margin-top: 4px; padding: 6px;
  background: var(--bg-primary); border: 1px solid var(--border-light);
  border-radius: var(--radius);
}
.tool-menu-item {
  display: flex; justify-content: space-between; align-items: center;
  padding: 4px 8px; font-size: 12px; cursor: pointer;
  border-radius: 3px; transition: background 0.15s;
}
.tool-menu-item:hover { background: var(--bg-paper); color: var(--gold); }
.tool-use-label { font-size: 10px; color: var(--text-muted); }

/* 扩展卡片 */
.expand-card {
  padding: 10px;
  margin-bottom: 8px;
  background: linear-gradient(135deg, var(--bg-elevated), var(--bg-elevated));
  border: 1px solid var(--gold-light);
  border-radius: var(--radius);
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.expand-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 13px;
  color: var(--ink);
}

.expand-cost {
  font-weight: 700;
  color: var(--gold);
}

.lands {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.land-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px;
  border: 1px solid var(--border-light);
  border-radius: var(--radius);
  background: var(--bg-paper);
  transition: all 0.2s ease;
}
.land-item.ready {
  border-color: var(--gold-light);
  background: linear-gradient(135deg, var(--bg-elevated), var(--bg-elevated));
}
.land-item.planted {
  border-color: var(--green-light);
}

.land-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.land-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  min-width: 36px;
}

.land-crop {
  font-size: 14px;
  color: var(--ink);
}

.land-empty {
  font-size: 13px;
  color: var(--text-muted);
  font-style: italic;
}

.progress-bar {
  position: relative;
  height: 6px;
  background: var(--border-light);
  border-radius: 3px;
  overflow: hidden;
}
.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--green-light), var(--green));
  border-radius: 3px;
  transition: width 0.5s ease;
}
.progress-text {
  display: none;
}

.land-actions {
  display: flex;
  justify-content: flex-end;
}

.growing-badge {
  font-size: 12px;
  color: var(--green);
  font-style: italic;
}

/* 种植弹窗 */
.plant-modal {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
}
.plant-modal-bg {
  position: absolute;
  inset: 0;
  background: var(--overlay);
  backdrop-filter: blur(2px);
}
.plant-modal-content {
  position: relative;
  width: 340px;
  max-height: 70vh;
  overflow-y: auto;
  z-index: 101;
}
.plant-modal-content h4 {
  font-size: 18px;
  margin-bottom: 4px;
}
.modal-hint {
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 12px;
}

.crop-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}

.crop-option {
  display: flex;
  align-items: center;
  gap: 12px;
}
.crop-icon {
  font-size: 28px;
}
.crop-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.crop-name {
  font-weight: 600;
  font-size: 15px;
}
.crop-desc {
  font-size: 12px;
  color: var(--text-muted);
}

/* 一键农事弹窗 */
.batch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  margin-top: 10px;
  border: 1px solid var(--border-light);
  border-radius: var(--radius);
  background: var(--bg-primary);
}
.batch-title { font-size: 14px; font-weight: 600; color: var(--ink); }
.batch-desc { font-size: 11px; color: var(--text-muted); margin-top: 3px; }
.batch-crop-picker { margin-top: 12px; }
.batch-label { display: block; font-size: 12px; color: var(--text-secondary); margin-bottom: 5px; }
.batch-select {
  width: 100%;
  padding: 7px 10px;
  font-family: var(--font-body);
  font-size: 13px;
  color: var(--text-primary);
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 4px;
}

/* 天气与农事提示 */
.weather-strip {
  margin-bottom: 8px;
  padding: 8px 10px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: var(--radius);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.weather-today {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.45;
}
.weather-today.up { color: var(--green); }
.weather-today.down { color: var(--red); }
.weather-today-text { flex: 1; }
.weather-forecast {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.forecast-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  font-size: 11px;
  color: var(--text-secondary);
  background: var(--bg-paper);
  border: 1px solid var(--border-light);
  border-radius: 4px;
  cursor: default;
}
.forecast-day { color: var(--text-muted); }
.forecast-weather { color: var(--ink); }

/* 山间采集 */
.forage-card {
  margin-bottom: 8px;
  padding: 8px 10px;
  background: var(--bg-paper);
  border: 1px solid var(--border-light);
  border-radius: var(--radius);
}
.forage-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.forage-title {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}
.forage-hint {
  font-size: 11px;
  color: var(--text-muted);
}
.forage-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.forage-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  text-align: left;
  font-family: var(--font-body);
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: var(--radius);
  cursor: pointer;
  transition: all 0.2s ease;
}
.forage-btn:hover:not(:disabled) {
  border-color: var(--gold-light);
  background: var(--bg-elevated);
}
.forage-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.forage-icon {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: var(--bg-paper);
  border: 1px solid var(--border-light);
  border-radius: 50%;
  color: var(--green);
}
.forage-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.forage-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}
.forage-sub {
  font-size: 11px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.forage-action {
  flex-shrink: 0;
  font-size: 11px;
  color: var(--gold);
}
</style>
