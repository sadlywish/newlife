/**
 * 效果系统类型定义
 * 定义所有可能的游戏效果类型
 */

import { AttributeOperator } from './common.types';
import { Condition } from './condition.types';

/**
 * 效果类型
 */
export type EffectType =
  | 'modifyAttribute'
  | 'modifyTag'
  | 'modifyResource'
  | 'timeJump'
  | 'unlock'
  | 'conditional'
  | 'random'
  | 'delayed'
  | 'activatePack'
  | 'deactivatePack';

/**
 * 基础效果接口
 */
export interface BaseEffect {
  type: EffectType;
}

/**
 * 修改属性效果
 */
export interface ModifyAttributeEffect extends BaseEffect {
  type: 'modifyAttribute';
  attribute: string;
  operator: AttributeOperator;
  value?: number;
  valueExpression?: string;
}

/**
 * 修改标签效果
 */
export interface ModifyTagEffect extends BaseEffect {
  type: 'modifyTag';
  operation: 'add' | 'remove' | 'set';
  tag: string;
  value: string | string[];
}

/**
 * 修改资源效果
 */
export interface ModifyResourceEffect extends BaseEffect {
  type: 'modifyResource';
  resource: string;
  operation: 'add' | 'remove' | 'set';
  item?: string;
  quantity?: number;
  key?: string;
  value?: any;
}

/**
 * 时间跳跃效果
 */
export interface TimeJumpEffect extends BaseEffect {
  type: 'timeJump';
  amount: number;
  skipEvents: boolean;
}

/**
 * 解锁效果
 */
export interface UnlockEffect extends BaseEffect {
  type: 'unlock';
  unlockType: 'event' | 'ending' | 'achievement' | 'pack';
  targetId: string;
}

/**
 * 条件效果
 */
export interface ConditionalEffect extends BaseEffect {
  type: 'conditional';
  condition: Condition;
  trueEffects: Effect[];
  falseEffects: Effect[];
}

/**
 * 随机结果
 */
export interface RandomOutcome {
  probability: number;
  effects: Effect[];
}

/**
 * 随机效果
 */
export interface RandomEffect extends BaseEffect {
  type: 'random';
  outcomes: RandomOutcome[];
}

/**
 * 延迟效果
 */
export interface DelayedEffect extends BaseEffect {
  type: 'delayed';
  delay: number;
  effects: Effect[];
}

/**
 * 激活卡包效果
 */
export interface ActivatePackEffect extends BaseEffect {
  type: 'activatePack';
  packId: string;
  showNotification?: boolean;
}

/**
 * 停用卡包效果
 */
export interface DeactivatePackEffect extends BaseEffect {
  type: 'deactivatePack';
  packId: string;
  reason?: string;
}

/**
 * 效果联合类型
 */
export type Effect =
  | ModifyAttributeEffect
  | ModifyTagEffect
  | ModifyResourceEffect
  | TimeJumpEffect
  | UnlockEffect
  | ConditionalEffect
  | RandomEffect
  | DelayedEffect
  | ActivatePackEffect
  | DeactivatePackEffect;

/**
 * 效果结果
 */
export interface EffectResult {
  effectType: EffectType;
  success: boolean;
  message?: string;
  changes?: {
    attributes?: { [key: string]: number };
    tags?: { [key: string]: string | string[] };
    resources?: { [key: string]: any };
  };
}
