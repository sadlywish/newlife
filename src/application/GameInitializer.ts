/**
 * 游戏初始化器
 * 负责加载配置文件、事件包，并初始化所有核心引擎组件
 */

import { GameConfig, EventPack } from '../types/index.js';
import { RuntimeState } from '../types/index.js';
import {
  ConditionEvaluator,
  EffectApplicator,
  TimeSystem,
  PackManager,
  EventEngine,
} from '../core/index.js';
import { StateManager } from './StateManager.js';

/**
 * 配置加载器接口
 */
export interface ConfigLoader {
  loadGameConfig(path: string): Promise<GameConfig>;
  loadEventPack(packPath: string): Promise<EventPack>;
}

/**
 * 游戏初始化结果
 */
export interface GameInitializationResult {
  gameConfig: GameConfig;
  conditionEvaluator: ConditionEvaluator;
  effectApplicator: EffectApplicator;
  timeSystem: TimeSystem;
  packManager: PackManager;
  eventEngine: EventEngine;
  stateManager: StateManager;
  initialState: RuntimeState;
}

/**
 * 游戏初始化配置
 */
export interface GameInitializationConfig {
  gameConfigPath: string;
  packPaths: string[];
  autoActivateDefaultPacks?: boolean;
}

/**
 * 游戏初始化器类
 */
export class GameInitializer {
  private configLoader: ConfigLoader;

  constructor(configLoader: ConfigLoader) {
    this.configLoader = configLoader;
  }

  /**
   * 初始化游戏
   * @param config 初始化配置
   * @returns 游戏初始化结果
   */
  async initialize(config: GameInitializationConfig): Promise<GameInitializationResult> {
    // 1. 加载游戏配置
    const gameConfig = await this.loadGameConfig(config.gameConfigPath);

    // 2. 加载事件包
    const packs = await this.loadEventPacks(config.packPaths);

    // 3. 创建核心引擎组件
    const engines = this.createEngines(gameConfig);

    // 4. 加载事件包到 PackManager
    engines.packManager.loadPacks(packs);

    // 5. 创建初始状态
    const initialState = engines.stateManager.createInitialState();

    // 6. 激活默认卡包
    if (config.autoActivateDefaultPacks !== false) {
      this.activateDefaultPacks(gameConfig, engines.packManager, initialState);
    }

    return {
      gameConfig,
      ...engines,
      initialState,
    };
  }

  /**
   * 从现有配置初始化游戏（不加载文件）
   * @param gameConfig 游戏配置对象
   * @param packs 事件包数组
   * @param autoActivateDefaultPacks 是否自动激活默认卡包
   * @returns 游戏初始化结果
   */
  initializeFromConfig(
    gameConfig: GameConfig,
    packs: EventPack[],
    autoActivateDefaultPacks: boolean = true
  ): GameInitializationResult {
    // 创建核心引擎组件
    const engines = this.createEngines(gameConfig);

    // 加载事件包到 PackManager
    engines.packManager.loadPacks(packs);

    // 创建初始状态
    const initialState = engines.stateManager.createInitialState();

    // 激活默认卡包
    if (autoActivateDefaultPacks) {
      this.activateDefaultPacks(gameConfig, engines.packManager, initialState);
    }

    return {
      gameConfig,
      ...engines,
      initialState,
    };
  }

  /**
   * 加载游戏配置
   */
  private async loadGameConfig(path: string): Promise<GameConfig> {
    try {
      return await this.configLoader.loadGameConfig(path);
    } catch (error) {
      throw new Error(`Failed to load game config from ${path}: ${error}`);
    }
  }

  /**
   * 加载事件包
   */
  private async loadEventPacks(paths: string[]): Promise<EventPack[]> {
    const packs: EventPack[] = [];

    for (const path of paths) {
      try {
        const pack = await this.configLoader.loadEventPack(path);
        packs.push(pack);
      } catch (error) {
        console.error(`Failed to load event pack from ${path}:`, error);
        // 继续加载其他包，不中断
      }
    }

    return packs;
  }

  /**
   * 创建核心引擎组件
   */
  private createEngines(gameConfig: GameConfig): {
    conditionEvaluator: ConditionEvaluator;
    effectApplicator: EffectApplicator;
    timeSystem: TimeSystem;
    packManager: PackManager;
    eventEngine: EventEngine;
    stateManager: StateManager;
  } {
    // 创建条件评估器
    const conditionEvaluator = new ConditionEvaluator();

    // 创建效果应用器
    const effectApplicator = new EffectApplicator(conditionEvaluator);

    // 创建时间系统
    const timeSystem = new TimeSystem(gameConfig, effectApplicator);

    // 创建卡包管理器
    const packManager = new PackManager(gameConfig, conditionEvaluator);

    // 创建事件引擎
    const eventEngine = new EventEngine(
      gameConfig,
      conditionEvaluator,
      effectApplicator,
      packManager
    );

    // 创建状态管理器
    const stateManager = new StateManager(gameConfig);

    return {
      conditionEvaluator,
      effectApplicator,
      timeSystem,
      packManager,
      eventEngine,
      stateManager,
    };
  }

  /**
   * 激活默认卡包
   */
  private activateDefaultPacks(
    gameConfig: GameConfig,
    packManager: PackManager,
    state: RuntimeState
  ): void {
    console.log('[GameInitializer] 默认卡包列表:', gameConfig.defaultPacks);

    if (!gameConfig.defaultPacks || gameConfig.defaultPacks.length === 0) {
      console.warn('[GameInitializer] 没有配置默认卡包！');
      return;
    }

    for (const packId of gameConfig.defaultPacks) {
      try {
        console.log(`[GameInitializer] 尝试激活卡包: ${packId}`);
        const result = packManager.activatePack(packId, state, true); // force = true
        if (!result.success) {
          console.warn(`[GameInitializer] 激活卡包 ${packId} 失败: ${result.reason}`);
        } else {
          console.log(`[GameInitializer] 成功激活卡包: ${packId}`);
        }
      } catch (error) {
        console.error(`[GameInitializer] 激活卡包 ${packId} 出错:`, error);
      }
    }
  }

  /**
   * 验证游戏配置
   * @param gameConfig 游戏配置
   * @returns 验证结果
   */
  validateGameConfig(gameConfig: GameConfig): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // 检查必需字段
    if (!gameConfig.gameId) {
      errors.push('Missing gameId');
    }

    if (!gameConfig.timeConfig) {
      errors.push('Missing timeConfig');
    }

    if (!gameConfig.entitySchema) {
      errors.push('Missing entitySchema');
    }

    if (!gameConfig.gameRules) {
      errors.push('Missing gameRules');
    }

    // 检查实体模式
    if (gameConfig.entitySchema) {
      if (!gameConfig.entitySchema.attributes || gameConfig.entitySchema.attributes.length === 0) {
        errors.push('Entity schema must have at least one attribute');
      }

      if (!gameConfig.entitySchema.tags || gameConfig.entitySchema.tags.length === 0) {
        errors.push('Entity schema must have at least one tag');
      }
    }

    // 检查时间配置
    if (gameConfig.timeConfig) {
      if (gameConfig.timeConfig.startTime >= (gameConfig.timeConfig.endTime || Infinity)) {
        errors.push('startTime must be less than endTime');
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * 验证事件包
   * @param pack 事件包
   * @returns 验证结果
   */
  validateEventPack(pack: EventPack): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // 检查必需字段
    if (!pack.packId) {
      errors.push('Missing packId');
    }

    if (!pack.metadata) {
      errors.push('Missing metadata');
    }

    if (!pack.events || pack.events.length === 0) {
      errors.push('Event pack must have at least one event');
    }

    // 检查事件ID唯一性
    if (pack.events) {
      const eventIds = new Set<string>();
      for (const event of pack.events) {
        if (eventIds.has(event.eventId)) {
          errors.push(`Duplicate event ID: ${event.eventId}`);
        }
        eventIds.add(event.eventId);

        // 检查事件的 packId 是否匹配
        if (event.packId !== pack.packId) {
          errors.push(`Event ${event.eventId} has mismatched packId: ${event.packId}`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
