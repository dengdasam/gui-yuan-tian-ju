export type ThemeKey = 'xuan' | 'night' | 'bamboo' | 'suji'

export interface ThemeDef {
  key: ThemeKey
  name: string
  desc: string
  /** 覆盖到 :root 的 CSS 变量 */
  vars: Record<string, string>
}

/** 宣纸：默认水墨浅色，沿用原有色板 */
const xuan: Record<string, string> = {
  '--bg-primary': '#f5f0e8',
  '--bg-paper': '#faf6ee',
  '--bg-panel': 'rgba(255, 252, 245, 0.95)',
  '--bg-card': '#faf6ee',
  '--bg-elevated': '#fdf8e8',
  '--bg-dark': '#2c2416',
  '--text-primary': '#3d3226',
  '--text-secondary': '#6b5e4a',
  '--text-muted': '#9b8d7a',
  '--text-light': '#c4b9a6',
  '--text-inverse': '#f5f0e8',
  '--ink': '#2c2416',
  '--ink-light': '#5a4e3c',
  '--gold': '#c9a84c',
  '--gold-light': '#e8d5a3',
  '--red': '#a83a32',
  '--red-light': '#e8b4b0',
  '--green': '#4a7c59',
  '--green-light': '#b8d4be',
  '--blue': '#3a5a8c',
  '--blue-light': '#b0c4de',
  '--border-color': '#d4c9b4',
  '--border-light': '#ebe3d1',
  '--shadow': '0 4px 20px rgba(44, 36, 22, 0.08)',
  '--shadow-lg': '0 8px 40px rgba(44, 36, 22, 0.12)',
  '--overlay': 'rgba(44, 36, 22, 0.44)',
  '--paper': '#faf6ee',
  '--ink-muted': '#8b7355',
  '--bg-light': '#f0ede3',
  '--gold-dark': '#a88234',
  '--gold-bg': '#f5ead0',
  '--font-heading': "'Noto Serif SC', serif"
}

/** 夜读：墨色深底，适合夜间与长时间游玩 */
const night: Record<string, string> = {
  '--bg-primary': '#1a1917',
  '--bg-paper': '#24221e',
  '--bg-panel': 'rgba(38, 35, 30, 0.96)',
  '--bg-card': '#26231e',
  '--bg-elevated': '#302b24',
  '--bg-dark': '#12110f',
  '--text-primary': '#eae2d3',
  '--text-secondary': '#c3b6a0',
  '--text-muted': '#968975',
  '--text-light': '#6f6555',
  '--text-inverse': '#1a1917',
  '--ink': '#e8d5a3',
  '--ink-light': '#c9a84c',
  '--gold': '#d4b15e',
  '--gold-light': '#5a4928',
  '--red': '#e07a70',
  '--red-light': '#52302d',
  '--green': '#7fc294',
  '--green-light': '#2d4a37',
  '--blue': '#8ab4e8',
  '--blue-light': '#2b3f58',
  '--border-color': '#4a4338',
  '--border-light': '#363129',
  '--shadow': '0 4px 20px rgba(0, 0, 0, 0.35)',
  '--shadow-lg': '0 8px 40px rgba(0, 0, 0, 0.55)',
  '--overlay': 'rgba(0, 0, 0, 0.66)',
  '--paper': '#2e2a24',
  '--ink-muted': '#a89a84',
  '--bg-light': '#332f28',
  '--gold-dark': '#e8d5a3',
  '--gold-bg': '#3b3324'
}

/** 竹影：清润浅青，夏日观感 */
const bamboo: Record<string, string> = {
  ...xuan,
  '--bg-primary': '#edf2ea',
  '--bg-paper': '#f7faf4',
  '--bg-panel': 'rgba(248, 251, 246, 0.95)',
  '--bg-card': '#f7faf4',
  '--bg-elevated': '#eaf3e6',
  '--text-primary': '#2b3a2e',
  '--text-secondary': '#546a58',
  '--text-muted': '#829786',
  '--ink': '#24362a',
  '--ink-light': '#3d5a45',
  '--green': '#3f8254',
  '--green-light': '#c4e0c8',
  '--border-color': '#c5d6c3',
  '--border-light': '#dde8da'
}

/** 素笺：暖黄旧纸，秋冬观感 */
const suji: Record<string, string> = {
  ...xuan,
  '--bg-primary': '#f2e9d8',
  '--bg-paper': '#fbf5e6',
  '--bg-panel': 'rgba(253, 249, 238, 0.96)',
  '--bg-card': '#fbf5e6',
  '--bg-elevated': '#f8ecd2',
  '--text-primary': '#3a3024',
  '--text-secondary': '#6e5c44',
  '--text-muted': '#9c8a70',
  '--ink': '#3a3024',
  '--ink-light': '#5e4c36',
  '--border-color': '#d8c6a6',
  '--border-light': '#e8dcc4'
}

export const THEMES: ThemeDef[] = [
  { key: 'xuan', name: '宣纸', desc: '默认水墨浅色', vars: xuan },
  { key: 'night', name: '夜读', desc: '墨色深底', vars: night },
  { key: 'bamboo', name: '竹影', desc: '清润浅青', vars: bamboo },
  { key: 'suji', name: '素笺', desc: '暖黄旧纸', vars: suji }
]

export const ZOOM_LEVELS = [85, 95, 100, 110, 125] as const
export type ZoomLevel = (typeof ZOOM_LEVELS)[number]

export function getTheme(key: ThemeKey): ThemeDef {
  return THEMES.find(t => t.key === key) ?? THEMES[0]!
}
