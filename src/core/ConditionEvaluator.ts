/**
 * 条件评估器
 * 负责评估事件触发条件、效果应用条件等
 */

import { Parser } from 'expr-eval';
import {
  Condition,
  ConditionRule,
  AttributeRule,
  TagRule,
  EventHistoryRule,
  ResourceRule,
  ExpressionRule,
} from '../types/index.js';
import { RuntimeState, EntityState, EventHistory } from '../types/index.js';

/**
 * 条件评估器类
 */
export class ConditionEvaluator {
  private expressionParser: Parser;

  constructor() {
    this.expressionParser = new Parser();
  }

  /**
   * 评估完整条件
   * @param condition 条件配置
   * @param state 运行时状态
   * @returns 条件是否满足
   */
  evaluate(condition: Condition, state: RuntimeState): boolean {
    if (!condition.rules || condition.rules.length === 0) {
      return true;
    }

    const operator = condition.operator || 'AND';
    const results = condition.rules.map(rule => this.evaluateRule(rule, state));

    switch (operator) {
      case 'AND':
        return results.every(r => r);
      case 'OR':
        return results.some(r => r);
      case 'NOT':
        return !results.every(r => r);
      default:
        throw new Error(`Unknown logical operator: ${operator}`);
    }
  }

  /**
   * 评估单个条件规则
   * @param rule 条件规则
   * @param state 运行时状态
   * @returns 规则是否满足
   */
  private evaluateRule(rule: ConditionRule, state: RuntimeState): boolean {
    switch (rule.type) {
      case 'attribute':
        return this.evaluateAttributeRule(rule, state.entity);
      case 'tag':
        return this.evaluateTagRule(rule, state.entity);
      case 'eventHistory':
        return this.evaluateEventHistoryRule(rule, state.eventHistory);
      case 'resource':
        return this.evaluateResourceRule(rule, state.entity);
      case 'expression':
        return this.evaluateExpressionRule(rule, state);
      default:
        throw new Error(`Unknown rule type: ${(rule as any).type}`);
    }
  }

  /**
   * 评估属性条件
   * @param rule 属性规则
   * @param entity 实体状态
   * @returns 是否满足条件
   */
  private evaluateAttributeRule(rule: AttributeRule, entity: EntityState): boolean {
    const attributeValue = entity.attributes.get(rule.attribute);

    if (attributeValue === undefined) {
      return false;
    }

    switch (rule.operator) {
      case '==':
        return attributeValue === rule.value;
      case '!=':
        return attributeValue !== rule.value;
      case '>':
        return attributeValue > rule.value;
      case '>=':
        return attributeValue >= rule.value;
      case '<':
        return attributeValue < rule.value;
      case '<=':
        return attributeValue <= rule.value;
      default:
        throw new Error(`Unknown comparison operator: ${rule.operator}`);
    }
  }

  /**
   * 评估标签条件
   * @param rule 标签规则
   * @param entity 实体状态
   * @returns 是否满足条件
   */
  private evaluateTagRule(rule: TagRule, entity: EntityState): boolean {
    const tagValue = entity.tags.get(rule.tag);

    switch (rule.operator) {
      case 'equals':
        return tagValue === rule.value;
      case 'notEquals':
        return tagValue !== rule.value;
      case 'has':
        // Check if array contains value
        if (Array.isArray(tagValue) && typeof rule.value === 'string') {
          return tagValue.includes(rule.value);
        }
        // Check if tag exists
        return tagValue !== undefined;
      case 'notHas':
        // Check if array doesn't contain value
        if (Array.isArray(tagValue) && typeof rule.value === 'string') {
          return !tagValue.includes(rule.value);
        }
        // Check if tag doesn't exist
        return tagValue === undefined;
      case 'in':
        if (Array.isArray(rule.value) && typeof tagValue === 'string') {
          return rule.value.includes(tagValue);
        }
        return false;
      case 'count':
        if (Array.isArray(tagValue) && typeof rule.value === 'number') {
          return tagValue.length === rule.value;
        }
        return false;
      default:
        throw new Error(`Unknown tag operator: ${rule.operator}`);
    }
  }

  /**
   * 评估事件历史条件
   * @param rule 事件历史规则
   * @param history 事件历史记录
   * @returns 是否满足条件
   */
  private evaluateEventHistoryRule(rule: EventHistoryRule, history: EventHistory[]): boolean {
    const eventRecords = history.filter(h => h.eventId === rule.eventId);

    switch (rule.operator) {
      case 'triggered':
        return eventRecords.length > 0;
      case 'notTriggered':
        return eventRecords.length === 0;
      case 'count':
        if (rule.value === undefined) {
          throw new Error('EventHistoryRule with operator "count" requires a value');
        }
        const totalCount = eventRecords.reduce((sum, record) => sum + record.triggerCount, 0);
        return totalCount === rule.value;
      default:
        throw new Error(`Unknown event history operator: ${rule.operator}`);
    }
  }

  /**
   * 评估资源条件
   * @param rule 资源规则
   * @param entity 实体状态
   * @returns 是否满足条件
   */
  private evaluateResourceRule(rule: ResourceRule, entity: EntityState): boolean {
    const resourceValue = entity.resources.get(rule.resource);

    switch (rule.operator) {
      case 'has':
        if (typeof rule.value === 'string') {
          if (Array.isArray(resourceValue)) {
            return resourceValue.includes(rule.value);
          }
          if (resourceValue instanceof Set) {
            return resourceValue.has(rule.value);
          }
          if (resourceValue && typeof resourceValue === 'object') {
            return rule.value in resourceValue;
          }
        }
        return false;
      case 'notHas':
        if (typeof rule.value === 'string') {
          if (Array.isArray(resourceValue)) {
            return !resourceValue.includes(rule.value);
          }
          if (resourceValue instanceof Set) {
            return !resourceValue.has(rule.value);
          }
          if (resourceValue && typeof resourceValue === 'object') {
            return !(rule.value in resourceValue);
          }
        }
        return true;
      case 'count':
        if (typeof rule.value === 'number') {
          if (Array.isArray(resourceValue)) {
            return resourceValue.length === rule.value;
          }
          if (resourceValue instanceof Set) {
            return resourceValue.size === rule.value;
          }
          if (resourceValue && typeof resourceValue === 'object') {
            return Object.keys(resourceValue).length === rule.value;
          }
        }
        return false;
      default:
        throw new Error(`Unknown resource operator: ${rule.operator}`);
    }
  }

  /**
   * 评估表达式条件
   * @param rule 表达式规则
   * @param state 运行时状态
   * @returns 是否满足条件
   */
  private evaluateExpressionRule(rule: ExpressionRule, state: RuntimeState): boolean {
    try {
      // 构建表达式上下文
      const context: Record<string, any> = {
        time: state.currentTime,
      };

      // 添加所有属性
      state.entity.attributes.forEach((value, key) => {
        context[key] = value;
      });

      // 添加所有标签（只添加非数组的标签）
      state.entity.tags.forEach((value, key) => {
        if (!Array.isArray(value)) {
          context[key] = value;
        }
      });

      // 解析并评估表达式
      const result = this.expressionParser.evaluate(rule.expression, context);

      // 转换结果为布尔值
      return Boolean(result);
    } catch (error) {
      console.error(`Failed to evaluate expression: ${rule.expression}`, error);
      return false;
    }
  }

  /**
   * 评估字符串形式的条件表达式
   * @param expression 表达式字符串
   * @param state 运行时状态
   * @returns 是否满足条件
   */
  evaluateExpression(expression: string, state: RuntimeState): boolean {
    const rule: ExpressionRule = {
      type: 'expression',
      expression,
    };
    return this.evaluateExpressionRule(rule, state);
  }
}
