/**
 * 条件系统类型定义
 * 用于事件触发、效果应用等场景的条件判断
 */

import { ComparisonOperator, LogicalOperator, TagOperator } from './common.types';

/**
 * 条件规则类型
 */
export type RuleType = 'attribute' | 'tag' | 'eventHistory' | 'expression' | 'resource';

/**
 * 属性条件规则
 */
export interface AttributeRule {
  type: 'attribute';
  attribute: string;
  operator: ComparisonOperator;
  value: number;
}

/**
 * 标签条件规则
 */
export interface TagRule {
  type: 'tag';
  tag: string;
  operator: TagOperator;
  value: string | string[] | number;
}

/**
 * 事件历史条件规则
 */
export interface EventHistoryRule {
  type: 'eventHistory';
  eventId: string;
  operator: 'triggered' | 'notTriggered' | 'count';
  value?: number;
}

/**
 * 资源条件规则
 */
export interface ResourceRule {
  type: 'resource';
  resource: string;
  operator: 'has' | 'notHas' | 'count';
  value?: string | number;
}

/**
 * 表达式条件规则
 */
export interface ExpressionRule {
  type: 'expression';
  expression: string;
}

/**
 * 条件规则联合类型
 */
export type ConditionRule =
  | AttributeRule
  | TagRule
  | EventHistoryRule
  | ResourceRule
  | ExpressionRule;

/**
 * 条件配置
 */
export interface Condition {
  operator?: LogicalOperator;
  rules: ConditionRule[];
}

/**
 * 权重修正器
 */
export interface WeightModifier {
  condition: string | Condition;
  multiplier: number;
}

/**
 * 权重配置
 */
export interface Weight {
  base: number;
  modifiers?: WeightModifier[];
}

/**
 * @deprecated 使用 Weight 替代
 */
export interface Probability {
  base: number;
  modifiers?: ProbabilityModifier[];
}

/**
 * @deprecated 使用 WeightModifier 替代
 */
export interface ProbabilityModifier {
  condition: string | Condition;
  multiplier: number;
}

/**
 * 可见性配置
 */
export interface Visibility {
  conditions?: Condition;
}

/**
 * 启用状态配置
 */
export interface Enabled {
  conditions?: Condition;
  disabledText?: string | null;
}
