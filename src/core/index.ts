/**
 * 核心引擎模块统一导出
 * 提供引擎的所有核心类和接口
 */

// 导出核心引擎类
export { ConditionEvaluator } from './ConditionEvaluator.js';
export { EffectApplicator } from './EffectApplicator.js';
export { TimeSystem } from './TimeSystem.js';
export { PackManager } from './PackManager.js';
export { EventEngine } from './EventEngine.js';
export type { EventExecutionResult, EventSelectionResult } from './EventEngine.js';

// 重新导出常用类型（方便使用）
export type {
  GameConfig,
  TimeConfig,
  AttributeDefinition,
  TagDefinition,
  ResourceDefinition,
} from '../types/index.js';

export type {
  EventDefinition,
  EventTrigger,
  EventChoice,
  EventOutcome,
  EventContent,
} from '../types/index.js';

export type {
  Effect,
  EffectResult,
  ModifyAttributeEffect,
  ModifyTagEffect,
  ModifyResourceEffect,
  ConditionalEffect,
  RandomEffect,
  DelayedEffect,
} from '../types/index.js';

export type {
  Condition,
  ConditionRule,
  AttributeRule,
  TagRule,
  EventHistoryRule,
  ResourceRule,
  ExpressionRule,
} from '../types/index.js';

export type {
  EventPack,
  PackDependencies,
  PackActivation,
  PackValidationResult,
  ActivePack,
  ActivateResult,
} from '../types/index.js';

export type {
  RuntimeState,
  EntityState,
  EventHistory,
  DelayedEffectRecord,
  UnlockedContent,
  TimeAdvanceResult,
  GameSnapshot,
} from '../types/index.js';
