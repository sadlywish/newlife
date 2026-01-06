/**
 * 卡包管理器
 * 负责卡包的加载、验证、激活和依赖管理
 */

import {
  EventPack,
  PackValidationResult,
  ActivateResult,
} from '../types/index.js';
import { GameConfig } from '../types/index.js';
import { RuntimeState } from '../types/index.js';
import { EventDefinition } from '../types/index.js';
import { ConditionEvaluator } from './ConditionEvaluator.js';

/**
 * 卡包管理器类
 */
export class PackManager {
  private gameConfig: GameConfig;
  private conditionEvaluator: ConditionEvaluator;
  private loadedPacks: Map<string, EventPack>;

  constructor(gameConfig: GameConfig, conditionEvaluator: ConditionEvaluator) {
    this.gameConfig = gameConfig;
    this.conditionEvaluator = conditionEvaluator;
    this.loadedPacks = new Map();
  }

  /**
   * 加载卡包
   * @param pack 卡包数据
   */
  loadPack(pack: EventPack): void {
    this.loadedPacks.set(pack.packId, pack);
  }

  /**
   * 批量加载卡包
   * @param packs 卡包数据数组
   */
  loadPacks(packs: EventPack[]): void {
    console.log(`[PackManager] 开始加载 ${packs.length} 个卡包`);
    for (const pack of packs) {
      console.log(`[PackManager] 加载卡包: ${pack.packId} (${pack.metadata.name}), 包含 ${pack.events.length} 个事件`);
      this.loadPack(pack);
    }
    console.log(`[PackManager] 卡包加载完成，共 ${this.loadedPacks.size} 个卡包`);
  }

  /**
   * 获取已加载的卡包
   * @param packId 卡包ID
   * @returns 卡包数据，如果不存在返回undefined
   */
  getPack(packId: string): EventPack | undefined {
    return this.loadedPacks.get(packId);
  }

  /**
   * 获取所有已加载的卡包
   * @returns 卡包数组
   */
  getAllPacks(): EventPack[] {
    return Array.from(this.loadedPacks.values());
  }

  /**
   * 验证卡包
   * @param packId 卡包ID
   * @param state 运行时状态
   * @returns 验证结果
   */
  validatePack(packId: string, state: RuntimeState): PackValidationResult {
    const pack = this.loadedPacks.get(packId);
    if (!pack) {
      return {
        valid: false,
        errors: [`Pack ${packId} not found`],
        warnings: [],
      };
    }

    const errors: string[] = [];
    const warnings: string[] = [];

    // 检查必需的属性
    for (const attrId of pack.requiredAttributes) {
      const attrDef = this.gameConfig.entitySchema.attributes.find(a => a.id === attrId);
      if (!attrDef) {
        errors.push(`Required attribute "${attrId}" is not defined in game config`);
      }
    }

    // 检查必需的标签
    for (const tagId of pack.requiredTags) {
      const tagDef = this.gameConfig.entitySchema.tags.find(t => t.id === tagId);
      if (!tagDef) {
        errors.push(`Required tag "${tagId}" is not defined in game config`);
      }
    }

    // 检查依赖的卡包
    const missingDeps: string[] = [];
    for (const depId of pack.dependencies.requiredPacks) {
      if (!this.loadedPacks.has(depId)) {
        missingDeps.push(depId);
        errors.push(`Required dependency pack "${depId}" is not loaded`);
      }
    }

    // 检查冲突的卡包
    const conflicts: string[] = [];
    for (const conflictId of pack.dependencies.conflictPacks) {
      if (state.activePacks.some(p => p.packId === conflictId && p.isActive)) {
        conflicts.push(conflictId);
        errors.push(`Conflicts with active pack "${conflictId}"`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      missingDependencies: missingDeps.length > 0 ? missingDeps : undefined,
      conflicts: conflicts.length > 0 ? conflicts : undefined,
    };
  }

  /**
   * 激活卡包
   * @param packId 卡包ID
   * @param state 运行时状态
   * @param force 是否强制激活（忽略条件检查）
   * @returns 激活结果
   */
  activatePack(packId: string, state: RuntimeState, force: boolean = false): ActivateResult {
    const pack = this.loadedPacks.get(packId);
    if (!pack) {
      return {
        success: false,
        reason: `Pack ${packId} not found`,
      };
    }

    // 检查是否已激活
    if (state.activePacks.some(p => p.packId === packId && p.isActive)) {
      return {
        success: false,
        reason: `Pack ${packId} is already active`,
      };
    }

    // 验证卡包
    const validation = this.validatePack(packId, state);
    if (!validation.valid) {
      return {
        success: false,
        reason: `Pack validation failed: ${validation.errors.join(', ')}`,
      };
    }

    // 检查激活条件
    if (!force && pack.activation.activationCondition) {
      const conditionMet = this.conditionEvaluator.evaluate(pack.activation.activationCondition, state);
      if (!conditionMet) {
        return {
          success: false,
          reason: 'Activation condition not met',
        };
      }
    }

    // 激活依赖的卡包
    for (const depId of pack.dependencies.requiredPacks) {
      const depPack = state.activePacks.find(p => p.packId === depId);
      if (!depPack || !depPack.isActive) {
        const result = this.activatePack(depId, state, force);
        if (!result.success) {
          return {
            success: false,
            reason: `Failed to activate dependency "${depId}": ${result.reason}`,
          };
        }
      }
    }

    // 添加到激活列表
    const existingIndex = state.activePacks.findIndex(p => p.packId === packId);
    if (existingIndex >= 0) {
      // 重新激活
      state.activePacks[existingIndex]!.isActive = true;
      state.activePacks[existingIndex]!.activatedAt = state.currentTime;
    } else {
      // 新激活
      state.activePacks.push({
        packId,
        activatedAt: state.currentTime,
        isActive: true,
      });
    }

    // 添加到已解锁卡包
    state.unlocked.packs.add(packId);

    return {
      success: true,
      packId,
    };
  }

  /**
   * 停用卡包
   * @param packId 卡包ID
   * @param state 运行时状态
   * @returns 停用结果
   */
  deactivatePack(packId: string, state: RuntimeState): ActivateResult {
    const packIndex = state.activePacks.findIndex(p => p.packId === packId && p.isActive);
    if (packIndex === -1) {
      return {
        success: false,
        reason: `Pack ${packId} is not active`,
      };
    }

    // 检查是否有其他卡包依赖此卡包
    const dependentPacks: string[] = [];
    for (const activePack of state.activePacks) {
      if (!activePack.isActive) continue;
      const pack = this.loadedPacks.get(activePack.packId);
      if (pack && pack.dependencies.requiredPacks.includes(packId)) {
        dependentPacks.push(activePack.packId);
      }
    }

    if (dependentPacks.length > 0) {
      return {
        success: false,
        reason: `Cannot deactivate: required by ${dependentPacks.join(', ')}`,
      };
    }

    // 停用卡包
    state.activePacks[packIndex]!.isActive = false;

    return {
      success: true,
      packId,
    };
  }

  /**
   * 获取激活的卡包列表
   * @param state 运行时状态
   * @returns 激活的卡包ID数组
   */
  getActivePacks(state: RuntimeState): string[] {
    return state.activePacks.filter(p => p.isActive).map(p => p.packId);
  }

  /**
   * 获取所有激活卡包的事件
   * @param state 运行时状态
   * @returns 事件数组
   */
  getAllActiveEvents(state: RuntimeState): EventDefinition[] {
    const events: EventDefinition[] = [];
    const activePacks = this.getActivePacks(state);

    console.log('[PackManager] 已加载的卡包:', Array.from(this.loadedPacks.keys()));
    console.log('[PackManager] 激活的卡包:', activePacks);

    for (const packId of activePacks) {
      const pack = this.loadedPacks.get(packId);
      if (pack) {
        console.log(`[PackManager] 卡包 ${packId} 包含 ${pack.events.length} 个事件`);
        events.push(...pack.events);
      } else {
        console.warn(`[PackManager] 激活的卡包 ${packId} 未找到！`);
      }
    }

    console.log('[PackManager] 总共获取到 ', events.length, '个事件');
    return events;
  }

  /**
   * 检查卡包的激活条件
   * @param packId 卡包ID
   * @param state 运行时状态
   * @returns 是否满足激活条件
   */
  checkActivationCondition(packId: string, state: RuntimeState): boolean {
    const pack = this.loadedPacks.get(packId);
    if (!pack) return false;

    if (!pack.activation.activationCondition) return true;

    return this.conditionEvaluator.evaluate(pack.activation.activationCondition, state);
  }

  /**
   * 检查卡包的停用条件
   * @param packId 卡包ID
   * @param state 运行时状态
   * @returns 是否满足停用条件
   */
  checkDeactivationCondition(packId: string, state: RuntimeState): boolean {
    const pack = this.loadedPacks.get(packId);
    if (!pack) return false;

    if (!pack.activation.deactivationCondition) return false;

    return this.conditionEvaluator.evaluate(pack.activation.deactivationCondition, state);
  }

  /**
   * 自动检查并应用卡包激活/停用条件
   * @param state 运行时状态
   * @returns 变更的卡包列表
   */
  autoCheckPackConditions(state: RuntimeState): { activated: string[]; deactivated: string[] } {
    const activated: string[] = [];
    const deactivated: string[] = [];

    // 检查所有已加载的卡包
    for (const pack of this.loadedPacks.values()) {
      const isActive = state.activePacks.some(p => p.packId === pack.packId && p.isActive);

      // 检查停用条件
      if (isActive && pack.activation.deactivationCondition) {
        if (this.checkDeactivationCondition(pack.packId, state)) {
          const result = this.deactivatePack(pack.packId, state);
          if (result.success) {
            deactivated.push(pack.packId);
          }
        }
      }

      // 检查激活条件
      if (!isActive && pack.activation.autoActivate && pack.activation.activationCondition) {
        if (this.checkActivationCondition(pack.packId, state)) {
          const result = this.activatePack(pack.packId, state);
          if (result.success) {
            activated.push(pack.packId);
          }
        }
      }
    }

    return { activated, deactivated };
  }
}
