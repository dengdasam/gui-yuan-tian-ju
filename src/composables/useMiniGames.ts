import { ref } from 'vue'
import type { GoState, GomokuStone, RpsState, RpsHand, ArcheryState } from '../types'

// ============================================
// 更多小游戏逻辑：围棋（9路简化）/ 猜拳 / 射箭
// ============================================

export function createGoState(): GoState {
  return {
    board: Array.from({ length: 9 }, () => Array<GomokuStone>(9).fill(0)),
    currentPlayer: 1,
    status: 'playing',
    moveHistory: [],
    captures: { player: 0, ai: 0 },
    playerScore: 0,
    aiScore: 0,
    lastMove: null,
    koniCount: 0
  }
}

function getGroupAndLiberties(board: GomokuStone[][], row: number, col: number) {
  const stone = board[row][col]
  const group: [number, number][] = []
  const liberties = new Set<string>()
  const visited = new Set<string>()
  const stack: [number, number][] = [[row, col]]

  while (stack.length) {
    const [r, c] = stack.pop()!
    const key = `${r},${c}`
    if (visited.has(key)) continue
    visited.add(key)
    if (r < 0 || r >= board.length || c < 0 || c >= board[0].length) continue
    if (board[r][c] !== stone) {
      if (board[r][c] === 0) liberties.add(key)
      continue
    }
    group.push([r, c])
    stack.push([r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1])
  }
  return { group, liberties }
}

export function useGo() {
  const state = ref<GoState>(createGoState())

  function placeStone(row: number, col: number, player: 1 | 2): boolean {
    if (state.value.status !== 'playing' || state.value.board[row][col] !== 0) return false
    const board = state.value.board
    board[row][col] = player
    const enemy: GomokuStone = player === 1 ? 2 : 1
    let captured = 0

    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = row + dr
      const nc = col + dc
      if (nr < 0 || nr >= 9 || nc < 0 || nc >= 9) continue
      if (board[nr][nc] !== enemy) continue
      const { group, liberties } = getGroupAndLiberties(board, nr, nc)
      if (liberties.size === 0) {
        group.forEach(([r, c]) => { board[r][c] = 0 })
        captured += group.length
      }
    }

    // 自杀禁入
    const self = getGroupAndLiberties(board, row, col)
    if (self.liberties.size === 0 && captured === 0) {
      board[row][col] = 0
      return false
    }

    if (player === 1) {
      state.value.captures.player += captured
      state.value.playerScore = state.value.captures.player - state.value.captures.ai
    } else {
      state.value.captures.ai += captured
      state.value.aiScore = state.value.captures.ai - state.value.captures.player
    }

    state.value.moveHistory.push({ row, col, stone: player })
    state.value.lastMove = { row, col }
    state.value.koniCount = 0
    state.value.currentPlayer = player === 1 ? 2 : 1
    return true
  }

  function pass(): 'continue' | 'finished' {
    state.value.koniCount += 1
    state.value.currentPlayer = state.value.currentPlayer === 1 ? 2 : 1
    if (state.value.koniCount >= 4) {
      finishByScore()
      return 'finished'
    }
    return 'continue'
  }

  function finishByScore() {
    const diff = state.value.captures.player - state.value.captures.ai
    state.value.status = diff > 0 ? 'player_win' : diff < 0 ? 'ai_win' : 'draw'
    state.value.playerScore = Math.max(0, state.value.playerScore)
    state.value.aiScore = Math.max(0, state.value.aiScore)
  }

  function aiMove() {
    const board = state.value.board
    const candidates: { row: number; col: number; score: number }[] = []
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] !== 0) continue
        let score = Math.random() * 10
        // 邻近已有棋子加分
        for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nr = r + dr, nc = c + dc
          if (nr >= 0 && nr < 9 && nc >= 0 && nc < 9 && board[nr][nc] !== 0) score += 8
        }
        // 试探是否提子或对己方构成威胁
        board[r][c] = 2
        const enemy = getEnemyLibertyCount(board, r, c)
        board[r][c] = 1
        const selfLib = getGroupAndLiberties(board, r, c).liberties.size
        board[r][c] = 0
        if (enemy === 0) score += 100
        if (selfLib === 0) score -= 200
        candidates.push({ row: r, col: c, score })
      }
    }
    candidates.sort((a, b) => b.score - a.score)
    const top = candidates.slice(0, Math.min(5, candidates.length))
    const chosen = top[Math.floor(Math.random() * top.length)]
    if (chosen) placeStone(chosen.row, chosen.col, 2)
  }

  function getEnemyLibertyCount(board: GomokuStone[][], row: number, col: number): number {
    let minLib = 99
    for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nr = row + dr, nc = col + dc
      if (nr < 0 || nr >= 9 || nc < 0 || nc >= 9) continue
      if (board[nr][nc] === 1) {
        const { liberties } = getGroupAndLiberties(board, nr, nc)
        minLib = Math.min(minLib, liberties.size)
      }
    }
    return minLib
  }

  function reset() { state.value = createGoState() }

  return { state, placeStone, pass, aiMove, finishByScore, reset }
}

export function createRpsState(): RpsState {
  return {
    round: 1, maxRounds: 5, playerWins: 0, aiWins: 0, draws: 0,
    playerHand: null, aiHand: null, lastResult: null, status: 'playing'
  }
}

const HANDS: RpsHand[] = ['rock', 'scissors', 'paper']
const BEATS: Record<RpsHand, RpsHand> = { rock: 'scissors', scissors: 'paper', paper: 'rock' }

export function useRps() {
  const state = ref<RpsState>(createRpsState())

  function play(playerHand: RpsHand, bias: number = 0): 'win' | 'lose' | 'draw' {
    if (state.value.status !== 'playing' || state.value.playerHand !== null) return 'draw'
    // AI 出拳：依对手性格略有偏好（bias -1~1）
    const weights = HANDS.map((h, i) => Math.max(0.15, 1 + bias * (i - 1) * 0.5))
    const total = weights.reduce((a, b) => a + b, 0)
    let roll = Math.random() * total
    let aiHand: RpsHand = 'rock'
    for (let i = 0; i < HANDS.length; i++) {
      roll -= weights[i]
      if (roll <= 0) { aiHand = HANDS[i]; break }
    }

    let result: 'win' | 'lose' | 'draw' = 'draw'
    if (BEATS[playerHand] === aiHand) { result = 'win'; state.value.playerWins++ }
    else if (BEATS[aiHand] === playerHand) { result = 'lose'; state.value.aiWins++ }
    else state.value.draws++

    state.value.playerHand = playerHand
    state.value.aiHand = aiHand
    state.value.lastResult = result

    if (state.value.playerWins >= 3 || state.value.aiWins >= 3 || state.value.round >= state.value.maxRounds) {
      state.value.status = state.value.playerWins > state.value.aiWins
        ? 'player_win' : state.value.playerWins < state.value.aiWins ? 'ai_win' : 'draw'
    }
    return result
  }

  function nextRound() {
    if (state.value.status !== 'playing') return
    state.value.round += 1
    state.value.playerHand = null
    state.value.aiHand = null
    state.value.lastResult = null
  }

  function reset() { state.value = createRpsState() }

  return { state, play, nextRound, reset }
}

export function createArcheryState(): ArcheryState {
  return { round: 1, maxRounds: 5, scores: [], totalScore: 0, aimOffset: 0, status: 'playing', lastHit: null }
}

export function useArchery() {
  const state = ref<ArcheryState>(createArcheryState())
  let aiScore = 0
  const aiLevels: Record<string, number> = { laochen: 6, madaotou: 8, liming: 5 }

  function shoot(offset: number, craftBonus: number = 0): number {
    if (state.value.status !== 'playing') return 0
    // 准星偏移越小环数越高；手艺属性提供轻微稳定加成
    const effectiveOffset = Math.abs(offset) - craftBonus * 1.5
    const wind = (Math.random() - 0.5) * 8
    const dist = Math.max(0, Math.abs(effectiveOffset + wind))
    const ring = Math.max(1, Math.min(10, Math.round(10 - dist / 6)))
    state.value.scores.push(ring)
    state.value.totalScore += ring
    state.value.lastHit = ring
    state.value.round += 1
    if (state.value.round > state.value.maxRounds) {
      // 对手总分：基础水平波动
      const level = aiLevels[opponentId.value] || 6
      aiScore = 0
      for (let i = 0; i < state.value.maxRounds; i++) {
        aiScore += Math.max(2, Math.min(10, Math.round(level + (Math.random() - 0.5) * 5)))
      }
      state.value.status = state.value.totalScore > aiScore
        ? 'player_win' : state.value.totalScore < aiScore ? 'ai_win' : 'draw'
    }
    return ring
  }

  const opponentId = ref('laochen')
  function setOpponent(id: string) { opponentId.value = id }
  function getAiScore() { return aiScore }
  function reset() { state.value = createArcheryState(); aiScore = 0 }

  return { state, shoot, setOpponent, getAiScore, reset }
}
