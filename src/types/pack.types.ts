/**
 * 事件卡包类型定义
 * 定义卡包的结构和管理接口
 */

import { Metadata } from './common.types';
import { Condition } from './condition.types';
import { EventDefinition } from './event.types';
import { EndingDefinition, AchievementDefinition } from './game.types';

/**
 * 卡包依赖配置
 */
export interface PackDependencies {
  requiredPacks: string[];
  conflictPacks: string[];
  optionalPacks: string[];
}

/**
 * 卡包激活配置
 */
export interface PackActivation {
  autoActivate: boolean;
  activationCondition?: Condition | null;
  deactivationCondition?: Condition | null;
}

/**
 * 卡包定义
 */
export interface EventPack {
  packId: string;
  metadata: Metadata;

  dependencies: PackDependencies;

  requiredAttributes: string[];
  requiredTags: string[];

  activation: PackActivation;

  events: EventDefinition[];
  endings: EndingDefinition[];
  achievements: AchievementDefinition[];
}

/**
 * 卡包激活结果
 */
export interface ActivateResult {
  success: boolean;
  reason?: string;
  packId?: string;
}

/**
 * 激活的卡包信息
 */
export interface ActivePack {
  packId: string;
  activatedAt: number;
  isActive: boolean;
}

/**
 * 卡包验证结果
 */
export interface PackValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  missingDependencies?: string[];
  conflicts?: string[];
}

/**
 * 卡包元数据（用于列表展示）
 */
export interface PackMetadata {
  packId: string;
  name: string;
  description: string;
  version: string;
  author: string;
  tags: string[];
  thumbnail: string | null;
  eventCount: number;
  dependencies: PackDependencies;
  isInstalled: boolean;
  isActive: boolean;
}
