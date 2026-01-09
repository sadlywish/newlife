/**
 * 游戏核心状态管理
 * 使用 Zustand + Immer 替代 GameFacade
 * 修复版本：修复了无限循环和 Immer 只读属性问题
 */

import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { enableMapSet } from 'immer'

// 启用 Immer 对 Map 和 Set 的支持
// 核心引擎使用 Map 存储 attributes 和 tags，必须启用此功能
enableMapSet()
import type {
  GameConfig,
  BackgroundDefinition,
  RuntimeState,
  EventDefinition,
  EventChoice,
  EventPack,
  SaveInfo,
  EndingDefinition,
  AchievementDefinition,
  TimeAdvanceResult,
} from '@game-types/index'
import {
  ConditionEvaluator,
  EffectApplicator,
  EventEngine,
  PackManager,
  TimeSystem,
} from '@game-core/index'
import type { EventExecutionResult, EventSelectionResult } from '@game-core/index'
import { StateManager, localStorageSaveStorage } from '../services/saveStorage'

/**
 * 游戏状态类型
 */
export type GameStatus = 'not_started' | 'playing' | 'paused' | 'ended'

/**
 * 游戏会话信息
 */
export interface GameSession {
  status: GameStatus
  currentTime: number
  playTime: number
  eventsTriggered: number
  achievementsUnlocked: number
}

/**
 * 角色配置
 */
export interface CharacterConfig {
  name?: string
  attributes?: Record<string, number>
  tags?: Record<string, string | string[]>
}

/**
 * 游戏 Store 状态接口
 */
interface GameState {
  // 游戏配置
  gameConfig: GameConfig | null
  currentBackground: BackgroundDefinition | null

  // 运行时状态
  runtimeState: RuntimeState | null
  gameStatus: GameStatus

  // 事件相关
  loadedPacks: Map<string, EventPack>
  currentEvents: EventDefinition[]
  currentEvent: EventDefinition | null
  selectedChoiceResult: EventExecutionResult | null

  // 加载状态
  loading: boolean
  error: string | null

  // 会话信息
  sessionStartTime: number
}

/**
 * 游戏 Store Actions 接口
 */
interface GameActions {
  // 初始化
  loadGameConfig: () => Promise<void>
  selectBackground: (backgroundId: string) => void
  loadEventPacks: (packIds: string[]) => Promise<void>
  initGame: (backgroundId: string, characterConfig?: CharacterConfig, selectedPacks?: string[]) => Promise<void>

  // 游戏操作
  advanceTime: (amount?: number) => TimeAdvanceResult | null
  selectEvent: (eventId: string) => void
  executeChoice: (choiceId?: string) => EventExecutionResult | null
  continueAfterEvent: () => void

  // 事件查询
  getAvailableEvents: () => EventSelectionResult | null
  getEventChoices: (eventId: string) => EventChoice[]
  isChoiceEnabled: (choice: EventChoice) => boolean

  // 状态查询
  getAttribute: (attributeId: string) => number | undefined
  getTag: (tagId: string) => string | string[] | undefined
  getResource: (resourceId: string) => any
  formatTime: (time?: number) => string
  getSession: () => GameSession | null

  // 成就和结局
  checkAchievements: () => AchievementDefinition[]
  checkEndings: () => EndingDefinition[]
  getUnlockedAchievements: () => AchievementDefinition[]
  getTriggeredEndings: () => EndingDefinition[]

  // 卡包管理
  activatePack: (packId: string) => { success: boolean; reason?: string }
  deactivatePack: (packId: string) => { success: boolean; reason?: string }
  getActivePacks: () => string[]
  getAllPacks: () => Array<{ packId: string; name: string; isActive: boolean }>

  // 存档
  saveGame: (saveId?: string) => Promise<string>
  loadGame: (saveId: string) => Promise<void>
  listSaves: () => Promise<SaveInfo[]>
  deleteSave: (saveId: string) => Promise<void>

  // 控制
  pauseGame: () => void
  resumeGame: () => void
  endGame: () => void
  newGame: () => void

  // 内部方法
  _updatePlayTime: () => void
}

/**
 * 核心引擎组件（内部使用）
 */
let conditionEvaluator: ConditionEvaluator | null = null
let effectApplicator: EffectApplicator | null = null
let eventEngine: EventEngine | null = null
let packManager: PackManager | null = null
let timeSystem: TimeSystem | null = null
let stateManager: StateManager | null = null


/**
 * 游戏状态 Store
 */
export const useGameStore = create<GameState & GameActions>()(
  immer((set, get) => ({
    // 初始状态
    gameConfig: null,
    currentBackground: null,
    runtimeState: null,
    gameStatus: 'not_started',
    loadedPacks: new Map(),
    currentEvents: [],
    currentEvent: null,
    selectedChoiceResult: null,
    loading: false,
    error: null,
    sessionStartTime: 0,

    // ==================== 初始化 ====================

    loadGameConfig: async () => {
      set((state) => {
        state.loading = true
        state.error = null
      })

      try {
        // 加载游戏配置
        const response = await fetch('./configs/game.json')
        if (!response.ok) {
          throw new Error(`Failed to load game config: ${response.status}`)
        }
        const gameConfig: GameConfig = await response.json()

        set((state) => {
          state.gameConfig = gameConfig
          state.loading = false
        })
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : '加载配置失败'
          state.loading = false
        })
      }
    },

    selectBackground: (backgroundId: string) => {
      const { gameConfig } = get()
      if (!gameConfig) return

      const background = gameConfig.backgrounds.find(
        (bg) => bg.backgroundId === backgroundId
      )
      if (background) {
        set((state) => {
          state.currentBackground = background
        })
      }
    },

    loadEventPacks: async (packIds: string[]) => {
      const { currentBackground } = get()
      if (!currentBackground) return

      set((state) => {
        state.loading = true
      })

      try {
        for (const packId of packIds) {
          // 加载卡包配置
          const packResponse = await fetch(`./event-packs/${packId}/pack.json`)
          if (!packResponse.ok) {
            console.warn(`Failed to load pack ${packId}`)
            continue
          }
          const packConfig = await packResponse.json()

          // 加载事件文件
          const events: EventDefinition[] = []
          if (packConfig.eventFiles) {
            for (const eventFile of packConfig.eventFiles) {
              const eventsResponse = await fetch(
                `./event-packs/${packId}/${eventFile}`
              )
              if (eventsResponse.ok) {
                const eventsData = await eventsResponse.json()
                // 支持两种格式：
                // 1. 直接数组格式: [{...}, {...}]
                // 2. 包装对象格式: { "events": [{...}, {...}] }
                const rawEvents: EventDefinition[] = Array.isArray(eventsData)
                  ? eventsData
                  : eventsData.events || []
                // 为每个事件添加 packId
                const eventsWithPackId = rawEvents.map((e: EventDefinition) => ({
                  ...e,
                  packId,
                }))
                events.push(...eventsWithPackId)
              }
            }
          }

          // 构建完整的卡包对象
          const pack: EventPack = {
            packId,
            backgroundId: currentBackground.backgroundId,
            metadata: packConfig.metadata,
            dependencies: packConfig.dependencies || {
              requiredPacks: [],
              conflictPacks: [],
              optionalPacks: [],
            },
            requiredAttributes: packConfig.requiredAttributes || [],
            requiredTags: packConfig.requiredTags || [],
            activation: packConfig.activation || { autoActivate: true },
            events,
            endings: packConfig.endings || [],
            achievements: packConfig.achievements || [],
          }

          set((state) => {
            state.loadedPacks.set(packId, pack)
          })
        }

        set((state) => {
          state.loading = false
        })
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : '加载卡包失败'
          state.loading = false
        })
      }
    },

    initGame: async (backgroundId: string, characterConfig?: CharacterConfig, selectedPacks?: string[]) => {
      const { gameConfig, loadEventPacks, selectBackground } = get()
      if (!gameConfig) return

      set((state) => {
        state.loading = true
        state.error = null
      })

      try {
        // 选择背景
        selectBackground(backgroundId)
        const background = gameConfig.backgrounds.find(
          (bg) => bg.backgroundId === backgroundId
        )
        if (!background) {
          throw new Error(`Background ${backgroundId} not found`)
        }

        // 加载事件包
        const packsToLoad = selectedPacks || background.availablePacks
        await loadEventPacks(packsToLoad)

        const { loadedPacks } = get()

        // 初始化核心引擎组件
        conditionEvaluator = new ConditionEvaluator()
        effectApplicator = new EffectApplicator(conditionEvaluator)
        packManager = new PackManager(background, conditionEvaluator)
        timeSystem = new TimeSystem(background, effectApplicator)
        eventEngine = new EventEngine(
          background,
          conditionEvaluator,
          effectApplicator,
          packManager
        )

        // 加载卡包到 PackManager
        loadedPacks.forEach((pack) => {
          packManager!.loadPack(pack)
        })

        // 初始化状态管理器
        stateManager = new StateManager(
          background,
          gameConfig.gameId,
          gameConfig.version,
          localStorageSaveStorage
        )

        // 创建初始状态
        const initialState = stateManager.createInitialState()

        // 应用角色配置
        if (characterConfig) {
          if (characterConfig.name) {
            initialState.entity.tags.set('name', characterConfig.name)
          }
          if (characterConfig.attributes) {
            for (const [key, value] of Object.entries(characterConfig.attributes)) {
              initialState.entity.attributes.set(key, value)
            }
          }
          if (characterConfig.tags) {
            for (const [key, value] of Object.entries(characterConfig.tags)) {
              initialState.entity.tags.set(key, value)
            }
          }
        }

        // 激活卡包
        for (const packId of packsToLoad) {
          packManager!.activatePack(packId, initialState, true)
        }

        set((state) => {
          state.currentBackground = background
          state.runtimeState = initialState
          state.gameStatus = 'playing'
          state.sessionStartTime = Date.now()
          state.loading = false
          state.currentEvents = []
          state.currentEvent = null
          state.selectedChoiceResult = null
        })

        // 游戏开始后自动触发第一次时间推进，生成初始事件
        get().advanceTime()
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : '初始化游戏失败'
          state.loading = false
        })
      }
    },

    // ==================== 游戏操作 ====================

    advanceTime: (amount = 1) => {
      const { gameStatus } = get()
      if (!timeSystem || gameStatus !== 'playing') {
        return null
      }

      let result: TimeAdvanceResult | null = null
      let shouldEndGame = false

      // 在 set() 内部执行所有状态修改操作
      set((state) => {
        if (!state.runtimeState) return

        // 更新游玩时间
        const now = Date.now()
        const elapsed = now - state.sessionStartTime
        state.runtimeState.metadata.totalPlayTime += elapsed
        state.sessionStartTime = now

        // 推进时间（核心引擎直接修改 draft state）
        result = timeSystem!.advanceTime(state.runtimeState, amount)

        // 自动检查卡包激活/停用条件
        packManager?.autoCheckPackConditions(state.runtimeState)

        // 检查是否因为死亡而结束游戏
        if (state.runtimeState.metadata.deathReason) {
          shouldEndGame = true
        }

        // 检查是否到达游戏结束时间
        if (timeSystem!.isGameEnded(state.runtimeState)) {
          shouldEndGame = true
        }

        // 获取新的可用事件
        const selectionResult = eventEngine?.selectEvents(state.runtimeState)
        state.currentEvents = selectionResult?.selectedEvents || []
        state.currentEvent = selectionResult?.selectedEvents[0] || null
      })

      // 在 set() 之外处理游戏结束
      if (shouldEndGame) {
        get().endGame()
      }

      return result
    },

    selectEvent: (eventId: string) => {
      const { currentEvents } = get()
      const event = currentEvents.find((e) => e.eventId === eventId)
      if (event) {
        set((state) => {
          state.currentEvent = event
          state.selectedChoiceResult = null
        })
      }
    },

    executeChoice: (choiceId?: string) => {
      const { currentEvent } = get()
      if (!currentEvent || !eventEngine) return null

      let result: EventExecutionResult | null = null
      let shouldCheckEndings = false
      let shouldEndGame = false

      // 在 set() 内部执行所有状态修改操作
      set((state) => {
        if (!state.runtimeState) return

        // 更新游玩时间
        const now = Date.now()
        const elapsed = now - state.sessionStartTime
        state.runtimeState.metadata.totalPlayTime += elapsed
        state.sessionStartTime = now

        // 执行事件（核心引擎直接修改 draft state）
        result = eventEngine!.executeEvent(currentEvent, state.runtimeState, choiceId)

        // 检查是否触发结局
        if (result?.checkEnding) {
          shouldCheckEndings = true
        }

        // 检查是否结束模拟
        if (result?.endSimulation) {
          shouldEndGame = true
        }

        state.selectedChoiceResult = result
        // 如果有下一个事件，设置为当前事件
        if (result?.nextEvent && packManager) {
          const allEvents = packManager.getAllActiveEvents(state.runtimeState)
          const nextEvent = allEvents.find((e) => e.eventId === result!.nextEvent)
          if (nextEvent) {
            state.currentEvent = nextEvent
            state.selectedChoiceResult = null
          }
        }
      })

      // 在 set() 之外处理结局检查和游戏结束
      if (shouldCheckEndings) {
        get().checkEndings()
      }
      if (shouldEndGame) {
        get().endGame()
      }

      return result
    },

    continueAfterEvent: () => {
      const { currentEvents, currentEvent, gameStatus, advanceTime } = get()

      // 游戏已结束，不处理
      if (gameStatus === 'ended' || gameStatus === 'paused') {
        return
      }

      // 从当前事件列表中移除已处理的事件
      const remainingEvents = currentEvents.filter(
        (e) => e.eventId !== currentEvent?.eventId
      )

      if (remainingEvents.length > 0) {
        // 还有剩余事件，显示下一个
        set((state) => {
          state.currentEvents = remainingEvents
          state.currentEvent = remainingEvents[0] || null
          state.selectedChoiceResult = null
        })
      } else {
        // 没有剩余事件，检查是否有强制事件
        const { runtimeState } = get()
        if (runtimeState && runtimeState.forcedEventQueue.length > 0 && eventEngine) {
          set((state) => {
            const selectionResult = eventEngine!.selectEvents(state.runtimeState!)
            state.currentEvents = selectionResult.selectedEvents
            state.currentEvent = selectionResult.selectedEvents[0] || null
            state.selectedChoiceResult = null
          })
        } else {
          // 没有任何待处理事件，自动推进时间
          set((state) => {
            state.currentEvents = []
            state.currentEvent = null
            state.selectedChoiceResult = null
          })
          // 自动推进时间（会触发新事件）
          advanceTime()
        }
      }
    },

    // ==================== 事件查询 ====================

    getAvailableEvents: () => {
      const { runtimeState } = get()
      if (!runtimeState || !eventEngine) return null
      return eventEngine.selectEvents(runtimeState)
    },

    getEventChoices: (eventId: string) => {
      const { runtimeState, currentEvents } = get()
      if (!runtimeState || !eventEngine) return []

      const event = currentEvents.find((e) => e.eventId === eventId)
      if (!event) return []

      return eventEngine.getVisibleChoices(event, runtimeState)
    },

    isChoiceEnabled: (choice: EventChoice) => {
      const { runtimeState } = get()
      if (!runtimeState || !eventEngine) return true
      return eventEngine.isChoiceEnabled(choice, runtimeState)
    },

    // ==================== 状态查询 ====================

    getAttribute: (attributeId: string) => {
      const { runtimeState } = get()
      return runtimeState?.entity.attributes.get(attributeId)
    },

    getTag: (tagId: string) => {
      const { runtimeState } = get()
      return runtimeState?.entity.tags.get(tagId)
    },

    getResource: (resourceId: string) => {
      const { runtimeState } = get()
      return runtimeState?.entity.resources.get(resourceId)
    },

    formatTime: (time?: number) => {
      const { runtimeState } = get()
      if (!timeSystem || !runtimeState) return ''
      return timeSystem.formatTime(time ?? runtimeState.currentTime)
    },

    getSession: () => {
      const { runtimeState, gameStatus, sessionStartTime } = get()
      if (!runtimeState) return null

      // 注意：不要在这里调用 _updatePlayTime()，否则会导致无限循环
      // 计算当前游玩时间（不修改状态）
      let currentPlayTime = runtimeState.metadata.totalPlayTime
      if (gameStatus === 'playing') {
        currentPlayTime += Date.now() - sessionStartTime
      }

      return {
        status: gameStatus,
        currentTime: runtimeState.currentTime,
        playTime: currentPlayTime,
        eventsTriggered: runtimeState.eventHistory.length,
        achievementsUnlocked: runtimeState.metadata.achievementsUnlocked,
      }
    },

    // ==================== 成就和结局 ====================

    checkAchievements: () => {
      const { runtimeState, currentBackground } = get()
      if (!runtimeState || !currentBackground || !conditionEvaluator) return []

      const unlocked: AchievementDefinition[] = []
      const toUnlock: string[] = []

      for (const achievement of currentBackground.achievements) {
        if (runtimeState.unlocked.achievements.has(achievement.achievementId)) {
          continue
        }

        if (achievement.condition) {
          const conditionMet = conditionEvaluator.evaluate(
            achievement.condition,
            runtimeState
          )
          if (conditionMet) {
            toUnlock.push(achievement.achievementId)
            unlocked.push(achievement)
          }
        }
      }

      // 通过 set() 修改 Immer 管理的状态
      if (toUnlock.length > 0) {
        set((state) => {
          if (state.runtimeState) {
            for (const achievementId of toUnlock) {
              state.runtimeState.unlocked.achievements.add(achievementId)
            }
            state.runtimeState.metadata.achievementsUnlocked += toUnlock.length
          }
        })
      }

      return unlocked
    },

    checkEndings: () => {
      const { runtimeState, currentBackground } = get()
      if (!runtimeState || !currentBackground || !conditionEvaluator) return []

      const triggered: EndingDefinition[] = []
      const toTrigger: string[] = []
      const isDead = !!runtimeState.metadata.deathReason

      for (const ending of currentBackground.endings) {
        if (runtimeState.unlocked.endings.has(ending.endingId)) {
          continue
        }

        if (ending.requiresDeath && !isDead) {
          continue
        }

        if (ending.condition) {
          const conditionMet = conditionEvaluator.evaluate(
            ending.condition,
            runtimeState
          )
          if (conditionMet) {
            toTrigger.push(ending.endingId)
            triggered.push(ending)
          }
        }
      }

      // 通过 set() 修改 Immer 管理的状态
      if (toTrigger.length > 0) {
        set((state) => {
          if (state.runtimeState) {
            for (const endingId of toTrigger) {
              state.runtimeState.unlocked.endings.add(endingId)
            }
          }
        })
        get().endGame()
      }

      return triggered
    },

    getUnlockedAchievements: () => {
      const { runtimeState, currentBackground } = get()
      if (!runtimeState || !currentBackground) return []

      return currentBackground.achievements.filter((ach) =>
        runtimeState.unlocked.achievements.has(ach.achievementId)
      )
    },

    getTriggeredEndings: () => {
      const { runtimeState, currentBackground } = get()
      if (!runtimeState || !currentBackground) return []

      return currentBackground.endings.filter((ending) =>
        runtimeState.unlocked.endings.has(ending.endingId)
      )
    },

    // ==================== 卡包管理 ====================

    activatePack: (packId: string) => {
      const { runtimeState } = get()
      if (!runtimeState || !packManager) {
        return { success: false, reason: 'Game not initialized' }
      }
      return packManager.activatePack(packId, runtimeState)
    },

    deactivatePack: (packId: string) => {
      const { runtimeState } = get()
      if (!runtimeState || !packManager) {
        return { success: false, reason: 'Game not initialized' }
      }
      return packManager.deactivatePack(packId, runtimeState)
    },

    getActivePacks: () => {
      const { runtimeState } = get()
      if (!runtimeState || !packManager) return []
      return packManager.getActivePacks(runtimeState)
    },

    getAllPacks: () => {
      const { runtimeState } = get()
      if (!packManager) return []

      const allPacks = packManager.getAllPacks()
      const activePacks = runtimeState ? packManager.getActivePacks(runtimeState) : []

      return allPacks.map((pack) => ({
        packId: pack.packId,
        name: pack.metadata.name,
        isActive: activePacks.includes(pack.packId),
      }))
    },

    // ==================== 存档 ====================

    saveGame: async (saveId?: string) => {
      const { runtimeState } = get()
      if (!runtimeState || !stateManager || !packManager) {
        throw new Error('Game not initialized')
      }

      get()._updatePlayTime()
      const activePacks = packManager.getActivePacks(runtimeState)
      return await stateManager.saveGame(runtimeState, activePacks, saveId)
    },

    loadGame: async (saveId: string) => {
      if (!stateManager) {
        throw new Error('State manager not initialized')
      }

      const snapshot = await stateManager.loadGame(saveId)
      if (!snapshot) {
        throw new Error(`Save ${saveId} not found`)
      }

      const restoredState = stateManager.restoreFromSnapshot(snapshot)

      // 重新激活卡包
      if (packManager) {
        for (const packId of snapshot.activePacks) {
          const pack = packManager.getPack(packId)
          if (pack) {
            packManager.activatePack(packId, restoredState, true)
          }
        }
      }

      set((state) => {
        state.runtimeState = restoredState
        state.gameStatus = 'playing'
        state.sessionStartTime = Date.now()
        state.currentEvents = []
        state.currentEvent = null
        state.selectedChoiceResult = null
      })
    },

    listSaves: async () => {
      if (!stateManager) {
        throw new Error('State manager not initialized')
      }
      return await stateManager.listSaves()
    },

    deleteSave: async (saveId: string) => {
      if (!stateManager) {
        throw new Error('State manager not initialized')
      }
      await stateManager.deleteGame(saveId)
    },

    // ==================== 控制 ====================

    pauseGame: () => {
      const { gameStatus } = get()
      if (gameStatus === 'playing') {
        get()._updatePlayTime()
        set((state) => {
          state.gameStatus = 'paused'
        })
      }
    },

    resumeGame: () => {
      const { gameStatus } = get()
      if (gameStatus === 'paused') {
        set((state) => {
          state.gameStatus = 'playing'
          state.sessionStartTime = Date.now()
        })
      }
    },

    endGame: () => {
      get()._updatePlayTime()
      set((state) => {
        state.gameStatus = 'ended'
      })
    },

    newGame: () => {
      set((state) => {
        state.runtimeState = null
        state.gameStatus = 'not_started'
        state.currentEvents = []
        state.currentEvent = null
        state.selectedChoiceResult = null
        state.sessionStartTime = 0
      })
    },

    // ==================== 内部方法 ====================

    _updatePlayTime: () => {
      const { runtimeState, gameStatus, sessionStartTime } = get()
      if (runtimeState && gameStatus === 'playing') {
        const now = Date.now()
        const elapsed = now - sessionStartTime
        // 必须通过 set() 修改 Immer 管理的状态
        set((state) => {
          if (state.runtimeState) {
            state.runtimeState.metadata.totalPlayTime += elapsed
          }
          state.sessionStartTime = now
        })
      }
    },
  }))
)
