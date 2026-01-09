/**
 * 存档存储服务
 * 提供存档的保存、加载、删除功能
 */

import type {
  RuntimeState,
  EntityState,
  EventHistory,
  SaveMetadata,
  GameSnapshot,
  SaveInfo,
  DelayedEffectRecord,
  GameCoreConfig,
  ActivePack,
} from '@game-types/index'

/**
 * 可序列化的实体状态（用于 JSON）
 */
interface SerializableEntityState {
  attributes: [string, number][]
  tags: [string, string | string[]][]
  resources: [string, any][]
}

/**
 * 可序列化的解锁内容（用于 JSON）
 */
interface SerializableUnlockedContent {
  events: string[]
  achievements: string[]
  endings: string[]
  packs: string[]
}

/**
 * 可序列化的运行时状态（用于 JSON）
 */
interface SerializableRuntimeState {
  simulationId: string
  gameId: string
  currentTime: number
  startedAt: number
  activePacks: ActivePack[]
  entity: SerializableEntityState
  eventHistory: EventHistory[]
  forcedEventQueue: string[]
  delayedEffects: DelayedEffectRecord[]
  unlocked: SerializableUnlockedContent
  metadata: SaveMetadata
}

/**
 * 存档存储接口
 */
export interface SaveStorage {
  save(id: string, data: string): Promise<void>
  load(id: string): Promise<string | null>
  delete(id: string): Promise<void>
  list(): Promise<string[]>
}

/**
 * 状态管理器类
 * 负责运行时状态的创建、序列化、反序列化和存档管理
 */
export class StateManager {
  private coreConfig: GameCoreConfig
  private gameId: string
  private version: string
  private storage?: SaveStorage

  constructor(
    coreConfig: GameCoreConfig,
    gameId: string,
    version: string,
    storage?: SaveStorage
  ) {
    this.coreConfig = coreConfig
    this.gameId = gameId
    this.version = version
    this.storage = storage
  }

  /**
   * 创建初始游戏状态
   */
  createInitialState(): RuntimeState {
    const simulationId = this.generateSimulationId()
    const now = Date.now()

    // 初始化实体状态
    const entity: EntityState = {
      attributes: new Map(),
      tags: new Map(),
      resources: new Map(),
    }

    // 设置属性默认值
    for (const attrDef of this.coreConfig.entitySchema.attributes) {
      entity.attributes.set(attrDef.id, attrDef.defaultValue)
    }

    // 设置标签默认值
    for (const tagDef of this.coreConfig.entitySchema.tags) {
      if (tagDef.defaultValue !== undefined) {
        entity.tags.set(tagDef.id, tagDef.defaultValue)
      }
    }

    // 初始化资源
    for (const resDef of this.coreConfig.entitySchema.resources) {
      if (resDef.type === 'collection') {
        entity.resources.set(resDef.id, [])
      } else if (resDef.type === 'map') {
        entity.resources.set(resDef.id, {})
      }
    }

    // 创建运行时状态
    const state: RuntimeState = {
      simulationId,
      gameId: this.gameId,
      currentTime: this.coreConfig.timeConfig.startTime,
      startedAt: now,
      activePacks: [],
      entity,
      eventHistory: [],
      forcedEventQueue: [],
      delayedEffects: [],
      unlocked: {
        events: new Set(),
        achievements: new Set(),
        endings: new Set(),
        packs: new Set(),
      },
      metadata: {
        playCount: 1,
        totalPlayTime: 0,
        achievementsUnlocked: 0,
        lastSavedAt: now,
        saveVersion: this.version,
      },
    }

    return state
  }

  /**
   * 序列化运行时状态为可存储的格式
   */
  serializeState(state: RuntimeState): SerializableRuntimeState {
    return {
      simulationId: state.simulationId,
      gameId: state.gameId,
      currentTime: state.currentTime,
      startedAt: state.startedAt,
      activePacks: state.activePacks,
      entity: {
        attributes: Array.from(state.entity.attributes.entries()),
        tags: Array.from(state.entity.tags.entries()),
        resources: Array.from(state.entity.resources.entries()),
      },
      eventHistory: state.eventHistory,
      forcedEventQueue: state.forcedEventQueue,
      delayedEffects: state.delayedEffects,
      unlocked: {
        events: Array.from(state.unlocked.events),
        achievements: Array.from(state.unlocked.achievements),
        endings: Array.from(state.unlocked.endings),
        packs: Array.from(state.unlocked.packs),
      },
      metadata: state.metadata,
    }
  }

  /**
   * 反序列化状态
   */
  deserializeState(data: SerializableRuntimeState): RuntimeState {
    return {
      simulationId: data.simulationId,
      gameId: data.gameId,
      currentTime: data.currentTime,
      startedAt: data.startedAt,
      activePacks: data.activePacks,
      entity: {
        attributes: new Map(data.entity.attributes),
        tags: new Map(data.entity.tags),
        resources: new Map(data.entity.resources),
      },
      eventHistory: data.eventHistory,
      forcedEventQueue: data.forcedEventQueue,
      delayedEffects: data.delayedEffects,
      unlocked: {
        events: new Set(data.unlocked.events),
        achievements: new Set(data.unlocked.achievements),
        endings: new Set(data.unlocked.endings),
        packs: new Set(data.unlocked.packs),
      },
      metadata: data.metadata,
    }
  }

  /**
   * 创建游戏快照（用于存档）
   */
  createSnapshot(state: RuntimeState, activePacks: string[]): GameSnapshot {
    return {
      version: this.version || '1.0.0',
      timestamp: Date.now(),
      state,
      gameConfig: {
        gameId: this.gameId,
        version: this.version || '1.0.0',
      },
      activePacks,
    }
  }

  /**
   * 从快照恢复状态
   */
  restoreFromSnapshot(snapshot: GameSnapshot): RuntimeState {
    if (snapshot.gameConfig.gameId !== this.gameId) {
      throw new Error(
        `Game ID mismatch: expected ${this.gameId}, got ${snapshot.gameConfig.gameId}`
      )
    }
    return snapshot.state
  }

  /**
   * 保存游戏
   */
  async saveGame(
    state: RuntimeState,
    activePacks: string[],
    saveId?: string
  ): Promise<string> {
    if (!this.storage) {
      throw new Error('No storage configured')
    }

    const id = saveId || this.generateSaveId()
    const snapshot = this.createSnapshot(state, activePacks)

    // 更新存档元数据
    state.metadata.lastSavedAt = Date.now()

    // 序列化快照
    const serializedState = this.serializeState(snapshot.state)
    const serializedSnapshot: any = {
      ...snapshot,
      state: serializedState,
    }

    const data = JSON.stringify(serializedSnapshot, null, 2)
    await this.storage.save(id, data)

    return id
  }

  /**
   * 加载游戏
   */
  async loadGame(saveId: string): Promise<GameSnapshot | null> {
    if (!this.storage) {
      throw new Error('No storage configured')
    }

    const data = await this.storage.load(saveId)
    if (!data) {
      return null
    }

    const parsed = JSON.parse(data)
    const deserializedState = this.deserializeState(parsed.state)

    return {
      version: parsed.version,
      timestamp: parsed.timestamp,
      state: deserializedState,
      gameConfig: parsed.gameConfig,
      activePacks: parsed.activePacks,
    }
  }

  /**
   * 删除存档
   */
  async deleteGame(saveId: string): Promise<void> {
    if (!this.storage) {
      throw new Error('No storage configured')
    }
    await this.storage.delete(saveId)
  }

  /**
   * 列出所有存档
   */
  async listSaves(): Promise<SaveInfo[]> {
    if (!this.storage) {
      throw new Error('No storage configured')
    }

    const saveIds = await this.storage.list()
    const saves: SaveInfo[] = []

    for (const id of saveIds) {
      try {
        const snapshot = await this.loadGame(id)
        if (snapshot) {
          saves.push({
            id,
            name: `存档 ${id}`,
            timestamp: snapshot.timestamp,
            currentTime: snapshot.state.currentTime,
            achievements: snapshot.state.metadata.achievementsUnlocked,
            playTime: snapshot.state.metadata.totalPlayTime,
          })
        }
      } catch (error) {
        console.error(`Failed to load save ${id}:`, error)
      }
    }

    // 按时间戳降序排序
    saves.sort((a, b) => b.timestamp - a.timestamp)

    return saves
  }

  /**
   * 克隆状态（深拷贝）
   */
  cloneState(state: RuntimeState): RuntimeState {
    const serialized = this.serializeState(state)
    return this.deserializeState(serialized)
  }

  /**
   * 生成模拟ID
   */
  private generateSimulationId(): string {
    return `sim_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * 生成存档ID
   */
  private generateSaveId(): string {
    return `save_${Date.now()}`
  }

  /**
   * 验证状态的完整性
   */
  validateState(state: RuntimeState): boolean {
    try {
      if (!state.simulationId || !state.gameId) {
        return false
      }

      for (const attrDef of this.coreConfig.entitySchema.attributes) {
        if (!state.entity.attributes.has(attrDef.id)) {
          return false
        }
      }

      return true
    } catch (error) {
      return false
    }
  }
}

/**
 * localStorage 存储实现
 */
export const localStorageSaveStorage: SaveStorage = {
  async save(id: string, data: string): Promise<void> {
    localStorage.setItem(`newlife_save_${id}`, data)
  },

  async load(id: string): Promise<string | null> {
    return localStorage.getItem(`newlife_save_${id}`)
  },

  async delete(id: string): Promise<void> {
    localStorage.removeItem(`newlife_save_${id}`)
  },

  async list(): Promise<string[]> {
    const saves: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith('newlife_save_')) {
        saves.push(key.replace('newlife_save_', ''))
      }
    }
    return saves
  },
}
