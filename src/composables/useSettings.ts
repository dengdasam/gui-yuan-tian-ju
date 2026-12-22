import { ref, computed } from 'vue'
import { THEMES, getTheme, type ThemeKey, type ZoomLevel } from '../data/themes'

const STORAGE_KEY = 'gui_yuan_tian_ju_settings_v1'

export interface SettingsData {
  theme: ThemeKey
  zoom: ZoomLevel
  toastEnabled: boolean
}

const defaults: SettingsData = {
  theme: 'xuan',
  zoom: 100,
  toastEnabled: true
}

function readSettings(): SettingsData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...defaults }
    const parsed = JSON.parse(raw) as Partial<SettingsData>
    return {
      theme: THEMES.some(t => t.key === parsed.theme) ? parsed.theme! : defaults.theme,
      zoom: [85, 95, 100, 110, 125].includes(Number(parsed.zoom))
        ? (Number(parsed.zoom) as ZoomLevel)
        : defaults.zoom,
      toastEnabled: typeof parsed.toastEnabled === 'boolean' ? parsed.toastEnabled : true
    }
  } catch {
    return { ...defaults }
  }
}

const settings = ref<SettingsData>(readSettings())

export type ToastKind = 'info' | 'success' | 'warn' | 'error'

export interface ToastItem {
  id: number
  message: string
  kind: ToastKind
}

const toasts = ref<ToastItem[]>([])
let toastSeq = 0

/** 将主题变量与界面缩放应用到根元素 */
export function applySettings() {
  const root = document.documentElement
  const theme = getTheme(settings.value.theme)
  root.dataset.theme = theme.key
  for (const [key, value] of Object.entries(theme.vars)) {
    root.style.setProperty(key, value)
  }
  root.style.setProperty('--ui-zoom', String(settings.value.zoom / 100))
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings.value))
  } catch {
    // 隐私模式下 localStorage 可能不可写，忽略
  }
}

export function setTheme(key: ThemeKey) {
  settings.value.theme = key
  applySettings()
}

export function setZoom(zoom: ZoomLevel) {
  settings.value.zoom = zoom
  applySettings()
}

export function setToastEnabled(enabled: boolean) {
  settings.value.toastEnabled = enabled
  applySettings()
}

/** 非打断式轻提示，默认 2.6 秒自动消失，最多保留 4 条 */
export function showToast(message: string, kind: ToastKind = 'info', duration = 2600) {
  if (!settings.value.toastEnabled) return
  const id = ++toastSeq
  toasts.value.push({ id, message, kind })
  if (toasts.value.length > 4) toasts.value.shift()
  window.setTimeout(() => {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }, duration)
}

export function dismissToast(id: number) {
  toasts.value = toasts.value.filter(t => t.id !== id)
}

export function useSettings() {
  return {
    settings,
    toasts,
    theme: computed(() => settings.value.theme),
    zoom: computed(() => settings.value.zoom),
    setTheme,
    setZoom,
    setToastEnabled,
    showToast,
    dismissToast
  }
}
