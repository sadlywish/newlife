/**
 * 事件系统类型定义
 * 定义事件的完整结构
 */

import { EventCategory, DynamicText, Media } from './common.types';
import { Condition, Probability, Weight, Visibility, Enabled } from './condition.types';
import { Effect } from './effect.types';

/**
 * 时间触发类型
 */
export type TimeTriggerType = 'range' | 'exact' | 'relative';

/**
 * 时间触发配置
 */
export interface TimeTrigger {
  type: TimeTriggerType;
  value?: [number, number];
  exactValue?: number;
  relativeTime?: string;
}

/**
 * 触发限制
 */
export interface TriggerLimits {
  maxTriggers: number;
  cooldown: number;
  mutexGroup?: string | null;
}

/**
 * 事件触发配置
 */
export interface EventTrigger {
  time: TimeTrigger;
  conditions?: Condition;
  weight?: Weight;
  probability?: Probability; // @deprecated 使用 weight 替代
  limits: TriggerLimits;
}

/**
 * 事件内容
 */
export interface EventContent {
  title: string;
  description: string;
  dynamicText?: DynamicText;
  media?: Media;
}

/**
 * 事件结果
 */
export interface EventOutcome {
  effects: Effect[];
  nextEvent?: string | null;
  checkEnding?: boolean;
  endSimulation?: boolean;
}

/**
 * 事件选项
 */
export interface EventChoice {
  choiceId: string;
  text: string;
  visibility?: Visibility;
  enabled?: Enabled;
  outcome: EventOutcome;
}

/**
 * 事件定义
 */
export interface EventDefinition {
  eventId: string;
  packId: string;
  eventName: string;
  category: EventCategory;
  priority: number;

  trigger: EventTrigger;
  content: EventContent;

  choices: EventChoice[];
  defaultOutcome?: EventOutcome | null;
}

/**
 * 事件执行结果
 */
export interface EventExecutionResult {
  eventId: string;
  choiceId?: string;
  effectResults: any[];
  nextEvent?: string;
  ending?: string;
  simulationEnded: boolean;
}

/**
 * 触发的事件信息
 */
export interface TriggeredEvent {
  event: EventDefinition;
  triggeredAt: number;
  metadata?: {
    attemptCount?: number;
    lastAttemptAt?: number;
  };
}
