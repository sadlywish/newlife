/**
 * 配置加载服务
 * 提供游戏配置和事件包的加载功能
 */

import type { GameConfig, EventPack, EventDefinition } from '@game-types/index'

/**
 * 配置加载器
 */
export class ConfigLoader {
  private baseUrl: string

  constructor(baseUrl: string = '.') {
    this.baseUrl = baseUrl
  }

  /**
   * 加载游戏配置
   */
  async loadGameConfig(): Promise<GameConfig> {
    const response = await fetch(`${this.baseUrl}/configs/game.json`)
    if (!response.ok) {
      throw new Error(`Failed to load game config: ${response.status}`)
    }
    return await response.json()
  }

  /**
   * 加载单个事件包
   */
  async loadEventPack(packId: string, backgroundId: string): Promise<EventPack> {
    // 加载卡包配置
    const packResponse = await fetch(
      `${this.baseUrl}/event-packs/${packId}/pack.json`
    )
    if (!packResponse.ok) {
      throw new Error(`Failed to load pack ${packId}: ${packResponse.status}`)
    }
    const packConfig = await packResponse.json()

    // 加载事件文件
    const events: EventDefinition[] = []
    if (packConfig.eventFiles) {
      for (const eventFile of packConfig.eventFiles) {
        try {
          const eventsResponse = await fetch(
            `${this.baseUrl}/event-packs/${packId}/${eventFile}`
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
            const eventsWithPackId = rawEvents.map(
              (e: EventDefinition) => ({
                ...e,
                packId,
              })
            )
            events.push(...eventsWithPackId)
            console.log(`[ConfigLoader] Loaded ${eventsWithPackId.length} events from ${packId}/${eventFile}`)
          }
        } catch (error) {
          console.warn(`Failed to load events from ${eventFile}:`, error)
        }
      }
    }

    // 构建完整的卡包对象
    const pack: EventPack = {
      packId,
      backgroundId,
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

    return pack
  }

  /**
   * 批量加载事件包
   */
  async loadEventPacks(
    packIds: string[],
    backgroundId: string
  ): Promise<Map<string, EventPack>> {
    const packs = new Map<string, EventPack>()

    const loadPromises = packIds.map(async (packId) => {
      try {
        const pack = await this.loadEventPack(packId, backgroundId)
        packs.set(packId, pack)
      } catch (error) {
        console.warn(`Failed to load pack ${packId}:`, error)
      }
    })

    await Promise.all(loadPromises)

    return packs
  }

  /**
   * 验证配置
   */
  validateGameConfig(config: GameConfig): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    if (!config.gameId) {
      errors.push('Missing gameId')
    }

    if (!config.version) {
      errors.push('Missing version')
    }

    if (!config.backgrounds || config.backgrounds.length === 0) {
      errors.push('No backgrounds defined')
    }

    if (!config.defaultBackground) {
      errors.push('No default background specified')
    } else {
      const defaultBg = config.backgrounds?.find(
        (bg) => bg.backgroundId === config.defaultBackground
      )
      if (!defaultBg) {
        errors.push(
          `Default background "${config.defaultBackground}" not found`
        )
      }
    }

    // 验证每个背景
    for (const bg of config.backgrounds || []) {
      if (!bg.backgroundId) {
        errors.push('Background missing backgroundId')
      }
      if (!bg.entitySchema) {
        errors.push(`Background "${bg.backgroundId}" missing entitySchema`)
      }
      if (!bg.timeConfig) {
        errors.push(`Background "${bg.backgroundId}" missing timeConfig`)
      }
      if (!bg.gameRules) {
        errors.push(`Background "${bg.backgroundId}" missing gameRules`)
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    }
  }
}

/**
 * 默认配置加载器实例
 */
export const configLoader = new ConfigLoader()
