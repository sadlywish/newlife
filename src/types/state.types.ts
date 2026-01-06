/**
 * 运行时状态类型定义
 * 定义游戏运行时的状态结构
 */

import { ActivePack } from './pack.types';
import { Effect } from './effect.types';

/**
 * 实体状态
 */
export interface EntityState {
  attributes: Map<string, number>;
  tags: Map<string, string | string[]>;
  resources: Map<string, any>;
}

/**
 * 事件历史记录
 */
export interface EventHistory {
  eventId: string;
  packId: string;
  triggeredAt: number;
  choiceId?: string;
  triggerCount: number;
}

/**
 * 延迟效果记录
 */
export interface DelayedEffectRecord {
  effectId: string;
  triggerAt: number;
  effects: Effect[];
}

/**
 * 解锁状态
 */
export interface UnlockedContent {
  events: Set<string>;
  achievements: Set<string>;
  endings: Set<string>;
  packs: Set<string>;
}

/**
 * 存档元数据
 */
export interface SaveMetadata {
  playCount: number;
  totalPlayTime: number;
  achievementsUnlocked: number;
  lastSavedAt?: number;
  saveVersion?: string;
  deathReason?: string; // 死亡原因（如果已死亡）
}

/**
 * 运行时状态
 */
export interface RuntimeState {
  // 基础信息
  simulationId: string;
  gameId: string;
  currentTime: number;
  startedAt: number;

  // 激活的卡包
  activePacks: ActivePack[];

  // 实体状态
  entity: EntityState;

  // 事件历史
  eventHistory: EventHistory[];

  // 待触发事件队列
  forcedEventQueue: string[];

  // 延迟效果
  delayedEffects: DelayedEffectRecord[];

  // 解锁状态
  unlocked: UnlockedContent;

  // 存档元数据
  metadata: SaveMetadata;
}

/**
 * 时间推进结果
 */
export interface TimeAdvanceResult {
  currentTime: number;
  events: any[];
  delayedEffectsTriggered: number;
  attributeDecayApplied: boolean;
}

/**
 * 游戏快照（用于存档）
 */
export interface GameSnapshot {
  version: string;
  timestamp: number;
  state: RuntimeState;
  gameConfig: {
    gameId: string;
    version: string;
  };
  activePacks: string[];
}

/**
 * 存档信息
 */
export interface SaveInfo {
  id: string;
  name: string;
  timestamp: number;
  currentTime: number;
  achievements: number;
  playTime: number;
  thumbnail?: string;
}
