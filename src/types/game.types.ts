/**
 * 游戏配置类型定义
 * 对应 game.json 的结构
 */

import {
  TimeUnit,
  DisplayMode,
  TagType,
  ResourceType,
  EventSelectionMode,
  Metadata,
  ValueLabels,
  Range,
} from './common.types';
import { Condition } from './condition.types';

/**
 * 时间配置
 */
export interface TimeConfig {
  timeUnit: TimeUnit;
  timeUnitLabel: string;
  startTime: number;
  endTime: number | null;
  timeDisplayFormat: string;
}

/**
 * 属性衰减配置
 */
export interface AttributeDecay {
  rate: number;
  perTimeUnit: number;
  startCondition?: string;
  condition?: string;
  accelerationRate?: number;
}

/**
 * 属性自动增长配置
 */
export interface AttributeAutoIncrement {
  rate: number;
  perTimeUnit: number;
}

/**
 * 属性定义
 */
export interface AttributeDefinition {
  id: string;
  name: string;
  type: 'number';
  defaultValue: number;
  minValue: number | null;
  maxValue: number | null;
  displayMode: DisplayMode;
  description?: string;
  autoIncrement?: AttributeAutoIncrement;
  decay?: AttributeDecay;
  warningThreshold?: number;
}

/**
 * 标签自动更新规则
 */
export interface TagAutoUpdateRule {
  condition: string;
  value: string;
}

/**
 * 标签定义
 */
export interface TagDefinition {
  id: string;
  name: string;
  type: TagType;
  category?: string;
  validValues: string[];
  valueLabels?: ValueLabels;
  defaultValue?: string | string[];
  maxCount?: number;
  autoUpdate?: {
    rules: TagAutoUpdateRule[];
  };
}

/**
 * 资源定义
 */
export interface ResourceDefinition {
  id: string;
  name: string;
  type: ResourceType;
  description?: string;
  maxCapacity?: number;
  valueType?: 'number' | 'string' | 'boolean' | 'any';
  valueRange?: Range;
}

/**
 * 实体模式
 */
export interface EntitySchema {
  attributes: AttributeDefinition[];
  tags: TagDefinition[];
  resources: ResourceDefinition[];
}

/**
 * 死亡条件
 */
export interface DeathCondition {
  type: 'attribute' | 'tag' | 'expression';
  attribute?: string;
  tag?: string;
  operator?: string;
  value?: any;
  probability?: number;
  message: string;
}

/**
 * 临界阈值
 */
export interface ThresholdConfig {
  critical: number;
  warning: number;
}

/**
 * 游戏规则
 */
export interface GameRules {
  maxEventsPerTurn: number;
  allowManualTimeAdvance: boolean;
  autoSave: boolean;
  autoSaveInterval?: number;
  allowPackDynamicLoading: boolean;
  eventSelectionMode: EventSelectionMode;
  deathConditions?: DeathCondition[];
  criticalThresholds?: {
    [attributeId: string]: ThresholdConfig;
  };
}

/**
 * 结局定义
 */
export interface EndingDefinition {
  endingId: string;
  name: string;
  description: string;
  condition: Condition;
  priority: number;
  unlockAchievement?: string | null;
  requiresDeath?: boolean; // 是否要求玩家已死亡才能触发此结局
}

/**
 * 成就定义
 */
export interface AchievementDefinition {
  achievementId: string;
  name: string;
  description: string;
  icon: string;
  condition: Condition;
  points: number;
}

/**
 * 游戏配置
 */
export interface GameConfig {
  gameId: string;
  version: string;
  metadata?: Metadata;

  timeConfig: TimeConfig;
  entitySchema: EntitySchema;
  gameRules: GameRules;

  defaultPacks: string[];

  endings: EndingDefinition[];
  achievements: AchievementDefinition[];
}
