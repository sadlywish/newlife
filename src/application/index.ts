/**
 * 应用层模块统一导出
 * 提供高层次的游戏 API 和管理类
 */

// 导出应用层核心类
export { StateManager } from './StateManager.js';
export type { SaveStorage } from './StateManager.js';

export { GameInitializer } from './GameInitializer.js';
export type {
  ConfigLoader,
  GameInitializationResult,
  GameInitializationConfig,
} from './GameInitializer.js';

export { GameFacade } from './GameFacade.js';
export type {
  GameStatus,
  GameSession,
  AdvanceTimeOptions,
} from './GameFacade.js';

// 重新导出核心引擎（方便使用）
export {
  ConditionEvaluator,
  EffectApplicator,
  TimeSystem,
  PackManager,
  EventEngine,
} from '../core/index.js';

export type { EventExecutionResult, EventSelectionResult } from '../core/index.js';

// 重新导出常用类型
export type {
  GameConfig,
  EventDefinition,
  EventPack,
  RuntimeState,
  EntityState,
  EventHistory,
  SaveInfo,
  GameSnapshot,
  EndingDefinition,
  AchievementDefinition,
  TimeAdvanceResult,
} from '../types/index.js';
