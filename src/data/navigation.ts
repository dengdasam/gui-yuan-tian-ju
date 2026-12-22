export type PanelKey =
  | 'farm' | 'processing'
  | 'market' | 'npc'
  | 'inventory' | 'quest' | 'achievement' | 'character'

export interface PanelDef {
  key: PanelKey
  label: string
  icon: string
  desc: string
}

export interface PanelGroup {
  key: 'homestead' | 'village' | 'personal'
  label: string
  icon: string
  panels: PanelDef[]
}

export const PANEL_GROUPS: PanelGroup[] = [
  {
    key: 'homestead',
    label: '田庄',
    icon: '🌾',
    panels: [
      { key: 'farm', label: '田地', icon: '🌱', desc: '播种、收获、开垦' },
      { key: 'processing', label: '加工', icon: '⚒️', desc: '作坊与工坊' }
    ]
  },
  {
    key: 'village',
    label: '村市',
    icon: '🏘️',
    panels: [
      { key: 'market', label: '集市', icon: '🏪', desc: '买卖与商战' },
      { key: 'npc', label: '村中', icon: '👥', desc: '走访、送礼、对弈' }
    ]
  },
  {
    key: 'personal',
    label: '随身',
    icon: '🎒',
    panels: [
      { key: 'inventory', label: '背包', icon: '🎒', desc: '物品与道具' },
      { key: 'quest', label: '任务', icon: '📋', desc: '主线与日常' },
      { key: 'achievement', label: '成就', icon: '🏆', desc: '成就与称号' },
      { key: 'character', label: '角色', icon: '🧑', desc: '属性与技能' }
    ]
  }
]

export const ALL_PANELS: PanelDef[] = PANEL_GROUPS.flatMap(g => g.panels)
