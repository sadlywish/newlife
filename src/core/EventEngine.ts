/**
 * 事件引擎
 * 负责事件选择、触发、执行和结果处理
 */

import {
  EventDefinition,
  EventChoice,
  EventOutcome,
  TimeTrigger,
} from '../types/index.js';
import { GameConfig } from '../types/index.js';
import { RuntimeState, EventHistory } from '../types/index.js';
import { Probability } from '../types/index.js';
import { ConditionEvaluator } from './ConditionEvaluator.js';
import { EffectApplicator } from './EffectApplicator.js';
import { PackManager } from './PackManager.js';

/**
 * 事件执行结果
 */
export interface EventExecutionResult {
  eventId: string;
  eventName: string;
  packId: string;
  choiceId?: string;
  effects: number;
  nextEvent?: string;
  checkEnding: boolean;
  endSimulation: boolean;
}

/**
 * 事件选择结果
 */
export interface EventSelectionResult {
  selectedEvents: EventDefinition[];
  candidateCount: number;
  forcedEvent: boolean;
}

/**
 * 事件引擎类
 */
export class EventEngine {
  private gameConfig: GameConfig;
  private conditionEvaluator: ConditionEvaluator;
  private effectApplicator: EffectApplicator;
  private packManager: PackManager;

  constructor(
    gameConfig: GameConfig,
    conditionEvaluator: ConditionEvaluator,
    effectApplicator: EffectApplicator,
    packManager: PackManager
  ) {
    this.gameConfig = gameConfig;
    this.conditionEvaluator = conditionEvaluator;
    this.effectApplicator = effectApplicator;
    this.packManager = packManager;
  }

  /**
   * 选择当前时间点的事件
   * @param state 运行时状态
   * @returns 选择的事件列表
   */
  selectEvents(state: RuntimeState): EventSelectionResult {
    // 检查强制事件队列
    if (state.forcedEventQueue.length > 0) {
      const forcedEventId = state.forcedEventQueue[0];
      const forcedEvent = this.findEventById(forcedEventId!, state);
      if (forcedEvent) {
        return {
          selectedEvents: [forcedEvent],
          candidateCount: 1,
          forcedEvent: true,
        };
      }
    }

    // 获取所有可触发的事件
    const candidates = this.getCandidateEvents(state);

    if (candidates.length === 0) {
      return {
        selectedEvents: [],
        candidateCount: 0,
        forcedEvent: false,
      };
    }

    // 根据配置的选择模式选择事件
    const maxEvents = this.gameConfig.gameRules.maxEventsPerTurn;
    const selectedEvents = this.selectByMode(candidates, state, maxEvents);

    return {
      selectedEvents,
      candidateCount: candidates.length,
      forcedEvent: false,
    };
  }

  /**
   * 执行事件
   * @param event 事件定义
   * @param state 运行时状态
   * @param choiceId 选择的选项ID（如果有）
   * @returns 执行结果
   */
  executeEvent(event: EventDefinition, state: RuntimeState, choiceId?: string): EventExecutionResult {
    // 记录事件历史
    this.recordEventHistory(event, state, choiceId);

    // 从强制事件队列中移除（如果存在）
    const queueIndex = state.forcedEventQueue.indexOf(event.eventId);
    if (queueIndex >= 0) {
      state.forcedEventQueue.splice(queueIndex, 1);
    }

    // 获取事件结果
    let outcome: EventOutcome;
    if (choiceId) {
      const choice = event.choices?.find(c => c.choiceId === choiceId);
      if (!choice) {
        throw new Error(`Choice ${choiceId} not found in event ${event.eventId}`);
      }
      outcome = choice.outcome;
    } else {
      // 无选择时的处理
      if (!event.choices || event.choices.length === 0) {
        // 使用defaultOutcome（如果存在）
        if (event.defaultOutcome) {
          outcome = event.defaultOutcome;
        } else {
          throw new Error(`Event ${event.eventId} has no choices and no defaultOutcome`);
        }
      } else {
        // 有选项但未指定，使用第一个
        outcome = event.choices[0]!.outcome;
      }
    }

    // 应用效果
    const effectResults = this.effectApplicator.applyEffects(outcome.effects, state);

    // 处理下一个事件
    if (outcome.nextEvent) {
      state.forcedEventQueue.push(outcome.nextEvent);
    }

    return {
      eventId: event.eventId,
      eventName: event.eventName,
      packId: event.packId,
      choiceId,
      effects: effectResults.length,
      nextEvent: outcome.nextEvent || undefined,
      checkEnding: outcome.checkEnding || false,
      endSimulation: outcome.endSimulation || false,
    };
  }

  /**
   * 获取可触发的候选事件
   */
  private getCandidateEvents(state: RuntimeState): EventDefinition[] {
    const allEvents = this.packManager.getAllActiveEvents(state);
    const candidates: EventDefinition[] = [];

    console.log('[EventEngine] 当前时间:', state.currentTime);
    console.log('[EventEngine] 获取到的所有事件数量:', allEvents.length);
    console.log('[EventEngine] 事件列表:', allEvents.map(e => `${e.eventId}(${e.eventName})`));

    for (const event of allEvents) {
      const canTrigger = this.canTriggerEvent(event, state);
      console.log(`[EventEngine] 检查事件 ${event.eventId}(${event.eventName}): ${canTrigger ? '✓可触发' : '✗不可触发'}`);
      if (!canTrigger) {
        // 详细检查为什么不能触发
        const timeCheck = this.checkTimeTrigger(event.trigger.time, state);
        const conditionCheck = event.trigger.conditions
          ? this.conditionEvaluator.evaluate(event.trigger.conditions, state)
          : true;
        const limitCheck = this.checkTriggerLimits(event, state);
        const mutexCheck = this.checkMutexGroup(event, state);
        console.log(`  - 时间检查: ${timeCheck ? '✓' : '✗'}`);
        console.log(`  - 条件检查: ${conditionCheck ? '✓' : '✗'}`);
        console.log(`  - 限制检查: ${limitCheck ? '✓' : '✗'}`);
        console.log(`  - 互斥检查: ${mutexCheck ? '✓' : '✗'}`);
      }

      if (canTrigger) {
        candidates.push(event);
      }
    }

    console.log('[EventEngine] 候选事件数量:', candidates.length);
    return candidates;
  }

  /**
   * 检查事件是否可以触发
   */
  private canTriggerEvent(event: EventDefinition, state: RuntimeState): boolean {
    // 检查时间条件
    if (!this.checkTimeTrigger(event.trigger.time, state)) {
      return false;
    }

    // 检查触发条件
    if (event.trigger.conditions) {
      if (!this.conditionEvaluator.evaluate(event.trigger.conditions, state)) {
        return false;
      }
    }

    // 检查触发限制
    if (!this.checkTriggerLimits(event, state)) {
      return false;
    }

    // 检查互斥组
    if (!this.checkMutexGroup(event, state)) {
      return false;
    }

    return true;
  }

  /**
   * 检查时间触发条件
   */
  private checkTimeTrigger(trigger: TimeTrigger, state: RuntimeState): boolean {
    const currentTime = state.currentTime;

    switch (trigger.type) {
      case 'exact':
        return trigger.exactValue !== undefined && currentTime === trigger.exactValue;
      case 'range':
        if (!trigger.value) return false;
        return currentTime >= trigger.value[0] && currentTime <= trigger.value[1];
      case 'relative':
        // 相对时间需要基于某个基准事件，暂时返回true
        // TODO: 实现相对时间逻辑
        return true;
      default:
        return false;
    }
  }

  /**
   * 检查触发限制
   */
  private checkTriggerLimits(event: EventDefinition, state: RuntimeState): boolean {
    const limits = event.trigger.limits;
    const history = this.getEventHistory(event.eventId, state);

    // 检查最大触发次数
    if (limits.maxTriggers > 0) {
      const totalTriggers = history.reduce((sum, h) => sum + h.triggerCount, 0);
      if (totalTriggers >= limits.maxTriggers) {
        return false;
      }
    }

    // 检查冷却时间
    if (limits.cooldown > 0 && history.length > 0) {
      const lastTrigger = history[history.length - 1];
      if (lastTrigger && state.currentTime - lastTrigger.triggeredAt < limits.cooldown) {
        return false;
      }
    }

    return true;
  }

  /**
   * 检查互斥组
   */
  private checkMutexGroup(event: EventDefinition, state: RuntimeState): boolean {
    const mutexGroup = event.trigger.limits.mutexGroup;
    if (!mutexGroup) return true;

    // 检查同一个互斥组中是否有其他事件在当前时间已触发
    const currentTimeEvents = state.eventHistory.filter(h => h.triggeredAt === state.currentTime);
    for (const historyEntry of currentTimeEvents) {
      const otherEvent = this.findEventById(historyEntry.eventId, state);
      if (otherEvent && otherEvent.trigger.limits.mutexGroup === mutexGroup) {
        return false;
      }
    }

    return true;
  }

  /**
   * 根据选择模式选择事件
   */
  private selectByMode(
    candidates: EventDefinition[],
    state: RuntimeState,
    maxEvents: number
  ): EventDefinition[] {
    const mode = this.gameConfig.gameRules.eventSelectionMode;

    switch (mode) {
      case 'weighted_random':
        return this.selectWeightedRandom(candidates, state, maxEvents);
      case 'priority':
        return this.selectByPriority(candidates, maxEvents);
      default:
        return this.selectWeightedRandom(candidates, state, maxEvents);
    }
  }

  /**
   * 按权重随机选择事件
   */
  private selectWeightedRandom(
    candidates: EventDefinition[],
    state: RuntimeState,
    maxEvents: number
  ): EventDefinition[] {
    // 计算每个事件的权重（概率）
    const weights = candidates.map(event => this.calculateProbability(event.trigger.probability, state));

    const selected: EventDefinition[] = [];
    const remaining = [...candidates];
    const remainingWeights = [...weights];

    for (let i = 0; i < maxEvents && remaining.length > 0; i++) {
      // 选择一个事件
      const index = this.weightedRandomIndex(remainingWeights);
      selected.push(remaining[index]!);

      // 移除已选择的事件
      remaining.splice(index, 1);
      remainingWeights.splice(index, 1);
    }

    return selected;
  }

  /**
   * 按优先级选择事件
   */
  private selectByPriority(candidates: EventDefinition[], maxEvents: number): EventDefinition[] {
    const sorted = [...candidates].sort((a, b) => (b.priority || 0) - (a.priority || 0));
    return sorted.slice(0, maxEvents);
  }

  /**
   * 加权随机索引选择
   */
  private weightedRandomIndex(weights: number[]): number {
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    let random = Math.random() * totalWeight;

    for (let i = 0; i < weights.length; i++) {
      random -= weights[i]!;
      if (random <= 0) {
        return i;
      }
    }

    return weights.length - 1;
  }

  /**
   * 计算事件概率
   */
  private calculateProbability(probability: Probability, state: RuntimeState): number {
    let finalProbability = probability.base;

    if (probability.modifiers) {
      for (const modifier of probability.modifiers) {
        let conditionMet: boolean;
        if (typeof modifier.condition === 'string') {
          conditionMet = this.conditionEvaluator.evaluateExpression(modifier.condition, state);
        } else {
          conditionMet = this.conditionEvaluator.evaluate(modifier.condition, state);
        }

        if (conditionMet) {
          finalProbability *= modifier.multiplier;
        }
      }
    }

    return Math.max(0, Math.min(1, finalProbability));
  }

  /**
   * 记录事件历史
   */
  private recordEventHistory(event: EventDefinition, state: RuntimeState, choiceId?: string): void {
    const existing = state.eventHistory.find(
      h => h.eventId === event.eventId && h.triggeredAt === state.currentTime
    );

    if (existing) {
      existing.triggerCount += 1;
      if (choiceId) {
        existing.choiceId = choiceId;
      }
    } else {
      state.eventHistory.push({
        eventId: event.eventId,
        packId: event.packId,
        triggeredAt: state.currentTime,
        choiceId,
        triggerCount: 1,
      });
    }

    // 添加到解锁事件
    state.unlocked.events.add(event.eventId);
  }

  /**
   * 获取事件历史记录
   */
  private getEventHistory(eventId: string, state: RuntimeState): EventHistory[] {
    return state.eventHistory.filter(h => h.eventId === eventId);
  }

  /**
   * 根据ID查找事件
   */
  private findEventById(eventId: string, state: RuntimeState): EventDefinition | undefined {
    const allEvents = this.packManager.getAllActiveEvents(state);
    return allEvents.find(e => e.eventId === eventId);
  }

  /**
   * 获取事件的可见选项
   * @param event 事件定义
   * @param state 运行时状态
   * @returns 可见的选项列表
   */
  getVisibleChoices(event: EventDefinition, state: RuntimeState): EventChoice[] {
    if (!event.choices) return [];

    return event.choices.filter(choice => {
      if (!choice.visibility || !choice.visibility.conditions) return true;
      return this.conditionEvaluator.evaluate(choice.visibility.conditions, state);
    });
  }

  /**
   * 检查选项是否可用
   * @param choice 事件选项
   * @param state 运行时状态
   * @returns 是否可用
   */
  isChoiceEnabled(choice: EventChoice, state: RuntimeState): boolean {
    if (!choice.enabled || !choice.enabled.conditions) return true;
    return this.conditionEvaluator.evaluate(choice.enabled.conditions, state);
  }
}
