/**
 * 时间系统
 * 负责时间推进、延迟效果触发、属性自动变化等
 */

import { Parser } from 'expr-eval';
import {
  GameConfig,
  TimeConfig,
  AttributeDefinition,
  AttributeDecay,
  AttributeAutoIncrement,
} from '../types/index.js';
import { RuntimeState, DelayedEffectRecord, TimeAdvanceResult } from '../types/index.js';
import { EffectApplicator } from './EffectApplicator.js';

/**
 * 时间系统类
 */
export class TimeSystem {
  private gameConfig: GameConfig;
  private effectApplicator: EffectApplicator;
  private expressionParser: Parser;

  constructor(gameConfig: GameConfig, effectApplicator: EffectApplicator) {
    this.gameConfig = gameConfig;
    this.effectApplicator = effectApplicator;
    this.expressionParser = new Parser();
  }

  /**
   * 推进时间
   * @param state 运行时状态
   * @param amount 推进的时间量（默认为1个时间单位）
   * @returns 时间推进结果
   */
  advanceTime(state: RuntimeState, amount: number = 1): TimeAdvanceResult {
    state.currentTime += amount;

    // 增加年龄属性（时间和年龄同步增长）
    const currentAge = state.entity.attributes.get('age') || 0;
    state.entity.attributes.set('age', currentAge + amount);

    // 触发延迟效果
    const delayedEffectsTriggered = this.triggerDelayedEffects(state);

    // 应用属性自动变化
    const attributeDecayApplied = this.applyAttributeChanges(state, amount);

    // 应用标签自动更新
    this.applyTagAutoUpdates(state);

    // 检查死亡条件
    this.checkDeathConditions(state);

    return {
      currentTime: state.currentTime,
      events: [], // 事件由EventEngine处理
      delayedEffectsTriggered,
      attributeDecayApplied,
    };
  }

  /**
   * 触发延迟效果
   * @param state 运行时状态
   * @returns 触发的延迟效果数量
   */
  private triggerDelayedEffects(state: RuntimeState): number {
    const triggeredEffects: DelayedEffectRecord[] = [];
    const remainingEffects: DelayedEffectRecord[] = [];

    for (const delayedEffect of state.delayedEffects) {
      if (delayedEffect.triggerAt <= state.currentTime) {
        triggeredEffects.push(delayedEffect);
      } else {
        remainingEffects.push(delayedEffect);
      }
    }

    // 应用触发的延迟效果
    for (const delayedEffect of triggeredEffects) {
      this.effectApplicator.applyEffects(delayedEffect.effects, state);
    }

    // 更新延迟效果列表
    state.delayedEffects = remainingEffects;

    return triggeredEffects.length;
  }

  /**
   * 应用属性自动变化（增长和衰减）
   * @param state 运行时状态
   * @param timeElapsed 经过的时间量
   * @returns 是否应用了任何变化
   */
  private applyAttributeChanges(state: RuntimeState, timeElapsed: number): boolean {
    let hasChanges = false;

    for (const attrDef of this.gameConfig.entitySchema.attributes) {
      // 应用自动增长
      if (attrDef.autoIncrement) {
        const applied = this.applyAutoIncrement(attrDef, attrDef.autoIncrement, state, timeElapsed);
        hasChanges = hasChanges || applied;
      }

      // 应用衰减
      if (attrDef.decay) {
        const applied = this.applyDecay(attrDef, attrDef.decay, state, timeElapsed);
        hasChanges = hasChanges || applied;
      }
    }

    return hasChanges;
  }

  /**
   * 应用属性自动增长
   */
  private applyAutoIncrement(
    attrDef: AttributeDefinition,
    increment: AttributeAutoIncrement,
    state: RuntimeState,
    timeElapsed: number
  ): boolean {
    const currentValue = state.entity.attributes.get(attrDef.id) || attrDef.defaultValue;

    // 计算增长量
    const periods = Math.floor(timeElapsed / increment.perTimeUnit);
    if (periods <= 0) return false;

    const changeAmount = increment.rate * periods;
    let newValue = currentValue + changeAmount;

    // 应用最大值限制
    if (attrDef.maxValue !== null && newValue > attrDef.maxValue) {
      newValue = attrDef.maxValue;
    }

    // 应用最小值限制
    if (attrDef.minValue !== null && newValue < attrDef.minValue) {
      newValue = attrDef.minValue;
    }

    if (newValue !== currentValue) {
      state.entity.attributes.set(attrDef.id, newValue);
      return true;
    }

    return false;
  }

  /**
   * 应用属性衰减
   */
  private applyDecay(
    attrDef: AttributeDefinition,
    decay: AttributeDecay,
    state: RuntimeState,
    timeElapsed: number
  ): boolean {
    // 检查启动条件
    if (decay.startCondition) {
      if (!this.evaluateConditionExpression(decay.startCondition, state)) {
        return false;
      }
    }

    // 检查持续条件
    if (decay.condition) {
      if (!this.evaluateConditionExpression(decay.condition, state)) {
        return false;
      }
    }

    const currentValue = state.entity.attributes.get(attrDef.id) || attrDef.defaultValue;

    // 计算衰减量
    const periods = Math.floor(timeElapsed / decay.perTimeUnit);
    if (periods <= 0) return false;

    let changeAmount = decay.rate * periods;

    // 应用加速率
    if (decay.accelerationRate && decay.accelerationRate !== 1.0) {
      const accelerationFactor = Math.pow(decay.accelerationRate, periods - 1);
      changeAmount *= accelerationFactor;
    }

    let newValue = currentValue + changeAmount; // decay.rate 应该是负数

    // 应用最大值限制
    if (attrDef.maxValue !== null && newValue > attrDef.maxValue) {
      newValue = attrDef.maxValue;
    }

    // 应用最小值限制
    if (attrDef.minValue !== null && newValue < attrDef.minValue) {
      newValue = attrDef.minValue;
    }

    if (newValue !== currentValue) {
      state.entity.attributes.set(attrDef.id, newValue);
      return true;
    }

    return false;
  }

  /**
   * 应用标签自动更新
   */
  private applyTagAutoUpdates(state: RuntimeState): void {
    for (const tagDef of this.gameConfig.entitySchema.tags) {
      if (!tagDef.autoUpdate || !tagDef.autoUpdate.rules) continue;

      for (const rule of tagDef.autoUpdate.rules) {
        if (this.evaluateConditionExpression(rule.condition, state)) {
          // 条件满足，设置标签值
          const currentValue = state.entity.tags.get(tagDef.id);
          if (currentValue !== rule.value) {
            state.entity.tags.set(tagDef.id, rule.value);
          }
          break; // 只应用第一个满足的规则
        }
      }
    }
  }

  /**
   * 评估条件表达式
   */
  private evaluateConditionExpression(expression: string, state: RuntimeState): boolean {
    try {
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

      const result = this.expressionParser.evaluate(expression, context);
      return Boolean(result);
    } catch (error) {
      console.error(`Failed to evaluate condition expression: ${expression}`, error);
      return false;
    }
  }

  /**
   * 检查死亡条件
   * @param state 运行时状态
   */
  private checkDeathConditions(state: RuntimeState): void {
    const deathConditions = this.gameConfig.gameRules.deathConditions;
    if (!deathConditions || deathConditions.length === 0) return;

    for (const condition of deathConditions) {
      let shouldDie = false;

      // 检查条件类型
      if (condition.type === 'attribute' && condition.attribute && condition.value !== undefined) {
        const attrValue = state.entity.attributes.get(condition.attribute) || 0;
        shouldDie = this.evaluateOperator(attrValue, condition.operator || '==', condition.value);
      } else if (condition.type === 'tag' && condition.tag) {
        const tagValue = state.entity.tags.get(condition.tag);
        if (condition.operator === 'has' && condition.value) {
          shouldDie = Array.isArray(tagValue) && tagValue.includes(condition.value as string);
        } else if (condition.operator === 'equals') {
          shouldDie = tagValue === condition.value;
        }
      }

      // 如果条件满足，检查概率
      if (shouldDie) {
        const probability = condition.probability !== undefined ? condition.probability : 1.0;
        if (Math.random() < probability) {
          // 触发死亡
          state.metadata.deathReason = condition.message || '死亡';
          console.log(`Death triggered: ${condition.message}`);
          // 不在这里直接结束游戏，让GameFacade处理
          break;
        }
      }
    }
  }

  /**
   * 评估操作符
   */
  private evaluateOperator(value: number, operator: string, target: number): boolean {
    switch (operator) {
      case '<=':
        return value <= target;
      case '>=':
        return value >= target;
      case '<':
        return value < target;
      case '>':
        return value > target;
      case '==':
      case 'equals':
        return value === target;
      default:
        return false;
    }
  }

  /**
   * 格式化时间显示
   * @param time 时间值
   * @returns 格式化的时间字符串
   */
  formatTime(time: number): string {
    return this.gameConfig.timeConfig.timeDisplayFormat.replace('{time}', time.toString());
  }

  /**
   * 检查是否到达游戏结束时间
   * @param state 运行时状态
   * @returns 是否到达结束时间
   */
  isGameEnded(state: RuntimeState): boolean {
    const endTime = this.gameConfig.timeConfig.endTime;
    return endTime !== null && state.currentTime >= endTime;
  }

  /**
   * 获取时间配置
   */
  getTimeConfig(): TimeConfig {
    return this.gameConfig.timeConfig;
  }
}
