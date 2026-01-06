/**
 * 效果应用器
 * 负责将各种效果应用到运行时状态
 */

import { Parser } from 'expr-eval';
import {
  Effect,
  EffectResult,
  ModifyAttributeEffect,
  ModifyTagEffect,
  ModifyResourceEffect,
  TimeJumpEffect,
  UnlockEffect,
  ConditionalEffect,
  RandomEffect,
  DelayedEffect,
  ActivatePackEffect,
  DeactivatePackEffect,
} from '../types/index.js';
import { RuntimeState, DelayedEffectRecord } from '../types/index.js';
import { ConditionEvaluator } from './ConditionEvaluator.js';

/**
 * 效果应用器类
 */
export class EffectApplicator {
  private conditionEvaluator: ConditionEvaluator;
  private expressionParser: Parser;

  constructor(conditionEvaluator: ConditionEvaluator) {
    this.conditionEvaluator = conditionEvaluator;
    this.expressionParser = new Parser();
  }

  /**
   * 应用效果列表
   * @param effects 效果列表
   * @param state 运行时状态
   * @returns 效果应用结果列表
   */
  applyEffects(effects: Effect[], state: RuntimeState): EffectResult[] {
    const results: EffectResult[] = [];

    for (const effect of effects) {
      const result = this.applyEffect(effect, state);
      results.push(result);
    }

    return results;
  }

  /**
   * 应用单个效果
   * @param effect 效果
   * @param state 运行时状态
   * @returns 效果应用结果
   */
  private applyEffect(effect: Effect, state: RuntimeState): EffectResult {
    try {
      switch (effect.type) {
        case 'modifyAttribute':
          return this.applyModifyAttribute(effect, state);
        case 'modifyTag':
          return this.applyModifyTag(effect, state);
        case 'modifyResource':
          return this.applyModifyResource(effect, state);
        case 'timeJump':
          return this.applyTimeJump(effect, state);
        case 'unlock':
          return this.applyUnlock(effect, state);
        case 'conditional':
          return this.applyConditional(effect, state);
        case 'random':
          return this.applyRandom(effect, state);
        case 'delayed':
          return this.applyDelayed(effect, state);
        case 'activatePack':
          return this.applyActivatePack(effect, state);
        case 'deactivatePack':
          return this.applyDeactivatePack(effect, state);
        default:
          throw new Error(`Unknown effect type: ${(effect as any).type}`);
      }
    } catch (error) {
      return {
        effectType: effect.type,
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * 应用属性修改效果
   */
  private applyModifyAttribute(effect: ModifyAttributeEffect, state: RuntimeState): EffectResult {
    const entity = state.entity;
    const currentValue = entity.attributes.get(effect.attribute) || 0;

    let changeValue: number;
    if (effect.valueExpression) {
      // 使用表达式计算值
      const context: Record<string, any> = {
        current: currentValue,
        time: state.currentTime,
      };
      entity.attributes.forEach((value, key) => {
        context[key] = value;
      });
      changeValue = this.expressionParser.evaluate(effect.valueExpression, context);
    } else {
      changeValue = effect.value || 0;
    }

    let newValue: number;
    let actualChange: number;

    switch (effect.operator) {
      case 'add':
        newValue = currentValue + changeValue;
        actualChange = changeValue;
        break;
      case 'subtract':
        newValue = currentValue - changeValue;
        actualChange = -changeValue;
        break;
      case 'multiply':
        newValue = currentValue * changeValue;
        actualChange = newValue - currentValue;
        break;
      case 'set':
        newValue = changeValue;
        actualChange = newValue - currentValue;
        break;
      default:
        throw new Error(`Unknown attribute operator: ${effect.operator}`);
    }

    entity.attributes.set(effect.attribute, newValue);

    return {
      effectType: 'modifyAttribute',
      success: true,
      changes: {
        attributes: { [effect.attribute]: actualChange },
      },
    };
  }

  /**
   * 应用标签修改效果
   */
  private applyModifyTag(effect: ModifyTagEffect, state: RuntimeState): EffectResult {
    const entity = state.entity;
    const currentValue = entity.tags.get(effect.tag);

    switch (effect.operation) {
      case 'set':
        entity.tags.set(effect.tag, effect.value);
        break;
      case 'add':
        if (Array.isArray(effect.value)) {
          // 值是数组，合并到当前值
          const current = Array.isArray(currentValue) ? currentValue : [];
          const newValues = [...current, ...effect.value].filter(
            (v, i, arr) => arr.indexOf(v) === i
          ); // 去重
          entity.tags.set(effect.tag, newValues);
        } else {
          // 值是字符串
          if (Array.isArray(currentValue)) {
            if (!currentValue.includes(effect.value)) {
              currentValue.push(effect.value);
            }
          } else {
            entity.tags.set(effect.tag, effect.value);
          }
        }
        break;
      case 'remove':
        if (Array.isArray(effect.value)) {
          // 移除多个值
          if (Array.isArray(currentValue)) {
            const filtered = currentValue.filter(v => !effect.value.includes(v));
            if (filtered.length > 0) {
              entity.tags.set(effect.tag, filtered);
            } else {
              entity.tags.delete(effect.tag);
            }
          }
        } else {
          // 移除单个值
          if (Array.isArray(currentValue)) {
            const filtered = currentValue.filter(v => v !== effect.value);
            if (filtered.length > 0) {
              entity.tags.set(effect.tag, filtered);
            } else {
              entity.tags.delete(effect.tag);
            }
          } else if (currentValue === effect.value) {
            entity.tags.delete(effect.tag);
          }
        }
        break;
    }

    return {
      effectType: 'modifyTag',
      success: true,
      changes: {
        tags: { [effect.tag]: entity.tags.get(effect.tag)! },
      },
    };
  }

  /**
   * 应用资源修改效果
   */
  private applyModifyResource(effect: ModifyResourceEffect, state: RuntimeState): EffectResult {
    const entity = state.entity;
    const currentValue = entity.resources.get(effect.resource);

    switch (effect.operation) {
      case 'set':
        if (effect.key !== undefined && effect.value !== undefined) {
          // 设置对象的某个键值
          const obj = currentValue || {};
          obj[effect.key] = effect.value;
          entity.resources.set(effect.resource, obj);
        } else if (effect.value !== undefined) {
          // 直接设置整个资源
          entity.resources.set(effect.resource, effect.value);
        }
        break;
      case 'add':
        if (effect.item !== undefined) {
          // 添加到集合或数组
          if (currentValue instanceof Set) {
            currentValue.add(effect.item);
          } else if (Array.isArray(currentValue)) {
            currentValue.push(effect.item);
          } else {
            // 创建新数组
            entity.resources.set(effect.resource, [effect.item]);
          }
        } else if (effect.key !== undefined && effect.value !== undefined) {
          // 添加键值对
          const obj = currentValue || {};
          obj[effect.key] = effect.value;
          entity.resources.set(effect.resource, obj);
        }
        break;
      case 'remove':
        if (effect.item !== undefined) {
          // 从集合或数组中移除
          if (currentValue instanceof Set) {
            currentValue.delete(effect.item);
          } else if (Array.isArray(currentValue)) {
            const index = currentValue.indexOf(effect.item);
            if (index > -1) {
              currentValue.splice(index, 1);
            }
          }
        } else if (effect.key !== undefined) {
          // 移除键值对
          if (currentValue && typeof currentValue === 'object') {
            delete currentValue[effect.key];
          }
        }
        break;
    }

    return {
      effectType: 'modifyResource',
      success: true,
      changes: {
        resources: { [effect.resource]: entity.resources.get(effect.resource) },
      },
    };
  }

  /**
   * 应用时间跳跃效果
   */
  private applyTimeJump(effect: TimeJumpEffect, state: RuntimeState): EffectResult {
    state.currentTime += effect.amount;

    return {
      effectType: 'timeJump',
      success: true,
      message: `Time jumped by ${effect.amount} units to ${state.currentTime}`,
    };
  }

  /**
   * 应用解锁效果
   */
  private applyUnlock(effect: UnlockEffect, state: RuntimeState): EffectResult {
    switch (effect.unlockType) {
      case 'event':
        state.unlocked.events.add(effect.targetId);
        break;
      case 'ending':
        state.unlocked.endings.add(effect.targetId);
        break;
      case 'achievement':
        state.unlocked.achievements.add(effect.targetId);
        state.metadata.achievementsUnlocked += 1;
        break;
      case 'pack':
        state.unlocked.packs.add(effect.targetId);
        break;
    }

    return {
      effectType: 'unlock',
      success: true,
      message: `Unlocked ${effect.unlockType}: ${effect.targetId}`,
    };
  }

  /**
   * 应用条件效果
   */
  private applyConditional(effect: ConditionalEffect, state: RuntimeState): EffectResult {
    const conditionMet = this.conditionEvaluator.evaluate(effect.condition, state);
    const effectsToApply = conditionMet ? effect.trueEffects : effect.falseEffects;

    const results = this.applyEffects(effectsToApply, state);

    return {
      effectType: 'conditional',
      success: true,
      message: `Condition evaluated to ${conditionMet}, applied ${results.length} effects`,
    };
  }

  /**
   * 应用随机效果
   */
  private applyRandom(effect: RandomEffect, state: RuntimeState): EffectResult {
    // 验证概率总和
    const totalProbability = effect.outcomes.reduce((sum, outcome) => sum + outcome.probability, 0);
    if (Math.abs(totalProbability - 1.0) > 0.001) {
      throw new Error(`Random effect probabilities must sum to 1.0, got ${totalProbability}`);
    }

    // 随机选择一个结果
    const random = Math.random();
    let cumulativeProbability = 0;

    for (const outcome of effect.outcomes) {
      cumulativeProbability += outcome.probability;
      if (random <= cumulativeProbability) {
        const results = this.applyEffects(outcome.effects, state);
        return {
          effectType: 'random',
          success: true,
          message: `Random outcome selected, applied ${results.length} effects`,
        };
      }
    }

    // 理论上不应该到这里，但为了安全起见
    return {
      effectType: 'random',
      success: false,
      message: 'No random outcome was selected',
    };
  }

  /**
   * 应用延迟效果
   */
  private applyDelayed(effect: DelayedEffect, state: RuntimeState): EffectResult {
    const delayedRecord: DelayedEffectRecord = {
      effectId: `delayed_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      triggerAt: state.currentTime + effect.delay,
      effects: effect.effects,
    };

    state.delayedEffects.push(delayedRecord);

    return {
      effectType: 'delayed',
      success: true,
      message: `Delayed effect scheduled to trigger at time ${delayedRecord.triggerAt}`,
    };
  }

  /**
   * 应用激活卡包效果
   */
  private applyActivatePack(effect: ActivatePackEffect, state: RuntimeState): EffectResult {
    // 检查卡包是否已激活
    const alreadyActive = state.activePacks.some(pack => pack.packId === effect.packId);
    if (alreadyActive) {
      return {
        effectType: 'activatePack',
        success: false,
        message: `Pack ${effect.packId} is already active`,
      };
    }

    // 添加到激活列表（实际的验证和加载逻辑由PackManager处理）
    state.activePacks.push({
      packId: effect.packId,
      activatedAt: state.currentTime,
      isActive: true,
    });

    return {
      effectType: 'activatePack',
      success: true,
      message: `Pack ${effect.packId} activated`,
    };
  }

  /**
   * 应用停用卡包效果
   */
  private applyDeactivatePack(effect: DeactivatePackEffect, state: RuntimeState): EffectResult {
    const packIndex = state.activePacks.findIndex(pack => pack.packId === effect.packId);
    if (packIndex === -1) {
      return {
        effectType: 'deactivatePack',
        success: false,
        message: `Pack ${effect.packId} is not active`,
      };
    }

    // 标记为不活跃
    state.activePacks[packIndex]!.isActive = false;

    return {
      effectType: 'deactivatePack',
      success: true,
      message: `Pack ${effect.packId} deactivated${effect.reason ? `: ${effect.reason}` : ''}`,
    };
  }
}
