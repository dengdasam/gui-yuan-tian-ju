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

/** 网格方块里展示的状态：空闲 / 生长中 / 可收获 */
function landState(land: typeof store.farmLands[0]): 'empty' | 'growing' | 'ready' {
  if (!land.crop) return 'empty'
  return land.ready ? 'ready' : 'growing'
}

/** 网格里选中的地块（点击格子后在下方显示详情与操作） */
const selectedLandId = ref<number | null>(null)
function selectLand(landId: number) {
  selectedLandId.value = selectedLandId.value === landId ? null : landId
}
const activeLand = computed(() =>
  store.farmLands.find(l => l.id === selectedLandId.value) ?? null
)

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

    <!-- 田地网格（对齐桃源乡：方块格子，一眼看清几块田） -->
    <div class="lands-grid" :style="{ gridTemplateColumns: `repeat(3, minmax(0, 1fr))` }">
      <button
        v-for="land in store.farmLands"
        :key="land.id"
        class="land-plot"
        :class="[landState(land), { selected: selectedLandId === land.id }]"
        :title="`田 ${land.id + 1}${land.crop ? ' · ' + getCropName(land.crop) : ' · 空闲'}`"
        @click="selectLand(land.id)"
      >
        <span class="plot-icon">
          <Icon v-if="land.crop" :name="getCropIcon(land.crop)" />
          <Icon v-else name="sprout" />
        </span>
        <span class="plot-name">
          {{ land.crop ? getCropName(land.crop) : '空闲' }}
        </span>
        <span class="plot-idx">{{ land.id + 1 }}</span>
        <!-- 生长进度：只在生长中显示 -->
        <span
          v-if="landState(land) === 'growing'"
          class="plot-progress"
          :style="{ width: getLandProgress(land) + '%' }"
        ></span>
        <span v-if="landState(land) === 'ready'" class="plot-ready-dot"></span>
      </button>
    </div>

    <!-- 选中地块的详情与操作 -->
    <div v-if="activeLand" class="land-detail">
      <div class="detail-head">
        <span class="detail-name">
          <Icon :name="activeLand.crop ? getCropIcon(activeLand.crop) : 'sprout'" />
          田 {{ activeLand.id + 1 }}
          <template v-if="activeLand.crop"> · {{ getCropName(activeLand.crop) }}</template>
          <template v-else> · 空闲</template>
        </span>
        <span class="detail-state">
          <template v-if="landState(activeLand) === 'empty'">未种植</template>
          <template v-else-if="landState(activeLand) === 'growing'">生长中 {{ getLandProgress(activeLand) }}%</template>
          <template v-else>可收获</template>
        </span>
      </div>
      <div class="detail-actions">
        <button v-if="landState(activeLand) === 'empty'" class="btn btn-small" @click="openPlant(activeLand.id)">
          种植
        </button>
        <button v-else-if="landState(activeLand) === 'ready'" class="btn btn-small btn-gold" @click="doHarvest(activeLand.id)">
          收获
        </button>
        <button
          v-if="activeLand.crop && toolItems.length > 0"
          class="btn btn-small"
          @click="showToolMenu = activeLand.id"
        ><Icon name="wrench" /> 用工具</button>
      </div>
    </div>

    <!-- 工具菜单 -->
    <div v-if="showToolMenu !== null" class="tool-menu">
      <div v-for="item in toolItems" :key="item.itemId" class="tool-menu-item"
        @click="store.useShopItem(item.itemId, showToolMenu); showToolMenu = null">
        <span><Icon :name="item.icon" /> {{ item.name }} ×{{ item.quantity }}</span>
        <span class="tool-use-label">使用 <Icon name="arrow-right" /></span>
      </div>
      <button class="btn btn-small" @click="showToolMenu = null" style="width:100%;margin-top:4px">关闭</button>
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
  font-size: 12px;
  font-weight: 600;
  color: var(--gold);
  font-family: var(--font-game);
  display: flex; align-items: center; gap: 6px;
}

.land-count {
  font-size: 12px;
  color: var(--text-muted);
}

.btn-tiny {
  font-family: var(--font-game);
  font-size: 11px;
  padding: 3px 8px;
  background: var(--bg-paper);
  border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
  border-radius: 2px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: none;
}
.btn-tiny:hover {
  background: var(--gold);
  border-color: var(--gold);
  color: #1a1917;
}
.btn-tool {
  font-size: 12px; padding: 2px 6px;
  background: var(--bg-paper); border-color: var(--blue-light); color: var(--blue);
}
.btn-tool:hover { background: var(--blue-light); border-color: var(--blue-light); color: #1a1917; }

/* 工具菜单 */
.tool-menu {
  margin-top: 4px; padding: 6px;
  background: var(--bg-primary); border: 1px solid color-mix(in srgb, var(--gold) 25%, transparent);
  border-radius: 2px;
}
.tool-menu-item {
  display: flex; justify-content: space-between; align-items: center;
  padding: 4px 8px; font-size: 12px; cursor: pointer;
  border-radius: 2px; transition: none;
  font-family: var(--font-game);
}
.tool-menu-item:hover { background: var(--bg-paper); color: var(--gold); }
.tool-use-label { font-size: 10px; color: var(--text-muted); }

/* 扩展卡片 */
.expand-card {
  padding: 10px;
  margin-bottom: 8px;
  background: var(--bg-elevated);
  border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
  border-radius: 2px;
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

/* 田地网格：3 列方块，像桃源乡的 6×6 田庄 */
.lands-grid {
  display: grid;
  gap: 6px;
}

.land-plot {
  position: relative;
  aspect-ratio: 1 / 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  padding: 6px 4px;
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  border-radius: 2px;
  background: var(--bg-paper);
  color: var(--text-secondary);
  cursor: pointer;
  overflow: hidden;
  font-family: var(--font-game);
  transition: border-color 0.15s, background-color 0.15s;
}
.land-plot:hover { border-color: color-mix(in srgb, var(--gold) 60%, transparent); }
.land-plot.ready { border-color: var(--gold); background: var(--bg-elevated); }
.land-plot.selected { border-color: var(--gold); background: var(--bg-elevated); }
.land-plot.growing { color: var(--green); }

.plot-icon {
  font-size: 16px;
  line-height: 1;
  color: var(--ink);
}
.land-plot.ready .plot-icon { color: var(--gold-dark); }
.land-plot.growing .plot-icon { color: var(--green); }

.plot-name {
  font-size: 10px;
  line-height: 1.3;
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  opacity: 0.7;
}

.plot-idx {
  position: absolute;
  top: 2px;
  left: 4px;
  font-size: 9px;
  line-height: 1;
  color: var(--text-muted);
  opacity: 0.6;
}

.plot-progress {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 3px;
  background: var(--green);
  transition: width 0.4s ease;
}

.plot-ready-dot {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--gold);
}

/* 选中地块详情 */
.land-detail {
  margin-top: 8px;
  padding: 8px 10px;
  border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
  border-radius: 2px;
  background: var(--bg-paper);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
}
.detail-name {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--ink);
  font-size: 12px;
}
.detail-state {
  font-size: 11px;
  color: var(--text-muted);
}
.detail-actions {
  display: flex;
  gap: 6px;
}
.detail-actions .btn { flex: 1; }

.tool-menu {
  margin-top: 8px;
  padding: 8px;
  border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
  border-radius: 2px;
  background: var(--bg-panel);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tool-menu-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px;
  border-radius: 2px;
  font-size: 12px;
  cursor: pointer;
}
.tool-menu-item:hover { background: var(--bg-elevated); }
.tool-use-label {
  color: var(--gold);
  display: inline-flex;
  align-items: center;
  gap: 3px;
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
