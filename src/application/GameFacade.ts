/**
 * 游戏门面类
 * 提供统一的高层 API 给展示层使用，封装所有核心引擎的复杂性
 */

import {
  GameConfig,
  RuntimeState,
  EventChoice,
  TimeAdvanceResult,
  SaveInfo,
  EndingDefinition,
  AchievementDefinition,
} from '../types/index.js';
import {
  ConditionEvaluator,
  TimeSystem,
  PackManager,
  EventEngine,
  EventExecutionResult,
  EventSelectionResult,
} from '../core/index.js';
import { StateManager, SaveStorage } from './StateManager.js';
import { GameInitializationResult } from './GameInitializer.js';

/**
 * 游戏状态
 */
export type GameStatus = 'not_started' | 'playing' | 'paused' | 'ended';

/**
 * 游戏会话信息
 */
export interface GameSession {
  status: GameStatus;
  currentTime: number;
  playTime: number;
  eventsTriggered: number;
  achievementsUnlocked: number;
}

/**
 * 时间推进选项
 */
export interface AdvanceTimeOptions {
  amount?: number;
  autoExecuteEvents?: boolean;
}

/**
 * 游戏门面类
 */
export class GameFacade {
  // 核心引擎组件
  private gameConfig!: GameConfig;
  private conditionEvaluator!: ConditionEvaluator;
  private timeSystem!: TimeSystem;
  private packManager!: PackManager;
  private eventEngine!: EventEngine;
  private stateManager!: StateManager;

  // 运行时状态
  private state!: RuntimeState;
  private status: GameStatus = 'not_started';
  private sessionStartTime: number = 0;

  constructor() {}

  /**
   * 初始化游戏（从初始化结果）
   * @param initResult 游戏初始化结果
   */
  initializeFromResult(initResult: GameInitializationResult): void {
    this.gameConfig = initResult.gameConfig;
    this.conditionEvaluator = initResult.conditionEvaluator;
    this.timeSystem = initResult.timeSystem;
    this.packManager = initResult.packManager;
    this.eventEngine = initResult.eventEngine;
    this.stateManager = initResult.stateManager;
    this.state = initResult.initialState;
    this.status = 'playing';
    this.sessionStartTime = Date.now();
  }

  /**
   * 配置存储（用于存档功能）
   * @param storage 存储实现
   */
  configureStorage(storage: SaveStorage): void {
    this.stateManager = new StateManager(this.gameConfig, storage);
  }

  // ==================== 游戏生命周期管理 ====================

  /**
   * 开始新游戏
   */
  startNewGame(): void {
    this.state = this.stateManager.createInitialState();
    this.status = 'playing';
    this.sessionStartTime = Date.now();
  }

  /**
   * 保存游戏
   * @param saveId 存档ID（可选）
   * @returns 存档ID
   */
  async saveGame(saveId?: string): Promise<string> {
    this.updatePlayTime();
    const activePacks = this.packManager.getActivePacks(this.state);
    return await this.stateManager.saveGame(this.state, activePacks, saveId);
  }

  /**
   * 加载游戏
   * @param saveId 存档ID
   */
  async loadGame(saveId: string): Promise<void> {
    const snapshot = await this.stateManager.loadGame(saveId);
    if (!snapshot) {
      throw new Error(`Save ${saveId} not found`);
    }

    this.state = this.stateManager.restoreFromSnapshot(snapshot);
    this.status = 'playing';
    this.sessionStartTime = Date.now();

    // 重新激活卡包
    for (const packId of snapshot.activePacks) {
      const pack = this.packManager.getPack(packId);
      if (pack) {
        this.packManager.activatePack(packId, this.state, true);
      }
    }
  }

  /**
   * 列出所有存档
   * @returns 存档信息列表
   */
  async listSaves(): Promise<SaveInfo[]> {
    return await this.stateManager.listSaves();
  }

  /**
   * 删除存档
   * @param saveId 存档ID
   */
  async deleteSave(saveId: string): Promise<void> {
    await this.stateManager.deleteGame(saveId);
  }

  /**
   * 暂停游戏
   */
  pauseGame(): void {
    if (this.status === 'playing') {
      this.updatePlayTime();
      this.status = 'paused';
    }
  }

  /**
   * 恢复游戏
   */
  resumeGame(): void {
    if (this.status === 'paused') {
      this.status = 'playing';
      this.sessionStartTime = Date.now();
    }
  }

  /**
   * 结束游戏
   */
  endGame(): void {
    this.updatePlayTime();
    this.status = 'ended';
  }

  // ==================== 游戏进程控制 ====================

  /**
   * 推进时间
   * @param options 时间推进选项
   * @returns 时间推进结果
   */
  advanceTime(options: AdvanceTimeOptions = {}): TimeAdvanceResult {
    const amount = options.amount || 1;

    // 推进时间
    const result = this.timeSystem.advanceTime(this.state, amount);

    // 自动检查卡包激活/停用条件
    this.packManager.autoCheckPackConditions(this.state);

    // 检查是否因为死亡而结束游戏
    if (this.state.metadata.deathReason) {
      this.endGame();
    }

    // 检查是否到达游戏结束时间
    if (this.timeSystem.isGameEnded(this.state)) {
      this.endGame();
    }

    // 更新游戏时间
    this.updatePlayTime();

    return result;
  }

  /**
   * 获取当前可用的事件
   * @returns 事件选择结果
   */
  getAvailableEvents(): EventSelectionResult {
    return this.eventEngine.selectEvents(this.state);
  }

  /**
   * 执行事件
   * @param eventId 事件ID
   * @param choiceId 选择的选项ID（可选）
   * @returns 执行结果
   */
  executeEvent(eventId: string, choiceId?: string): EventExecutionResult {
    // 查找事件
    const allEvents = this.packManager.getAllActiveEvents(this.state);
    const event = allEvents.find((e) => e.eventId === eventId);

    if (!event) {
      throw new Error(`Event ${eventId} not found`);
    }

    // 执行事件
    const result = this.eventEngine.executeEvent(event, this.state, choiceId);

    // 检查是否触发结局
    if (result.checkEnding) {
      this.checkEndings();
    }

    // 检查是否结束模拟
    if (result.endSimulation) {
      this.endGame();
    }

    // 更新游戏时间
    this.updatePlayTime();

    return result;
  }

  /**
   * 获取事件的可见选项
   * @param eventId 事件ID
   * @returns 可见的选项列表
   */
  getEventChoices(eventId: string): EventChoice[] {
    const allEvents = this.packManager.getAllActiveEvents(this.state);
    const event = allEvents.find((e) => e.eventId === eventId);

    if (!event) {
      return [];
    }

    return this.eventEngine.getVisibleChoices(event, this.state);
  }

  /**
   * 检查选项是否可用
   * @param choice 事件选项
   * @returns 是否可用
   */
  isChoiceEnabled(choice: EventChoice): boolean {
    return this.eventEngine.isChoiceEnabled(choice, this.state);
  }

  // ==================== 状态查询 ====================

  /**
   * 获取当前游戏状态（只读）
   * @returns 运行时状态的克隆
   */
  getState(): Readonly<RuntimeState> {
    return this.state;
  }

  /**
   * 获取游戏会话信息
   * @returns 会话信息
   */
  getSession(): GameSession {
    this.updatePlayTime();

    return {
      status: this.status,
      currentTime: this.state.currentTime,
      playTime: this.state.metadata.totalPlayTime,
      eventsTriggered: this.state.eventHistory.length,
      achievementsUnlocked: this.state.metadata.achievementsUnlocked,
    };
  }

  /**
   * 获取属性值
   * @param attributeId 属性ID
   * @returns 属性值
   */
  getAttribute(attributeId: string): number | undefined {
    return this.state.entity.attributes.get(attributeId);
  }

  /**
   * 获取标签值
   * @param tagId 标签ID
   * @returns 标签值
   */
  getTag(tagId: string): string | string[] | undefined {
    return this.state.entity.tags.get(tagId);
  }

  /**
   * 获取资源值
   * @param resourceId 资源ID
   * @returns 资源值
   */
  getResource(resourceId: string): any {
    return this.state.entity.resources.get(resourceId);
  }

  /**
   * 格式化时间显示
   * @param time 时间值（可选，默认使用当前时间）
   * @returns 格式化的时间字符串
   */
  formatTime(time?: number): string {
    return this.timeSystem.formatTime(time ?? this.state.currentTime);
  }

  /**
   * 检查是否已解锁
   * @param type 解锁类型
   * @param targetId 目标ID
   * @returns 是否已解锁
   */
  isUnlocked(type: 'event' | 'achievement' | 'ending' | 'pack', targetId: string): boolean {
    switch (type) {
      case 'event':
        return this.state.unlocked.events.has(targetId);
      case 'achievement':
        return this.state.unlocked.achievements.has(targetId);
      case 'ending':
        return this.state.unlocked.endings.has(targetId);
      case 'pack':
        return this.state.unlocked.packs.has(targetId);
      default:
        return false;
    }
  }

  // ==================== 卡包管理 ====================

  /**
   * 激活卡包
   * @param packId 卡包ID
   * @returns 激活结果
   */
  activatePack(packId: string): { success: boolean; reason?: string } {
    return this.packManager.activatePack(packId, this.state);
  }

  /**
   * 停用卡包
   * @param packId 卡包ID
   * @returns 停用结果
   */
  deactivatePack(packId: string): { success: boolean; reason?: string } {
    return this.packManager.deactivatePack(packId, this.state);
  }

  /**
   * 获取已激活的卡包列表
   * @returns 卡包ID数组
   */
  getActivePacks(): string[] {
    return this.packManager.getActivePacks(this.state);
  }

  /**
   * 获取所有已加载的卡包
   * @returns 卡包数组
   */
  getAllPacks(): Array<{ packId: string; name: string; isActive: boolean }> {
    const allPacks = this.packManager.getAllPacks();
    const activePacks = this.getActivePacks();

    return allPacks.map((pack) => ({
      packId: pack.packId,
      name: pack.metadata.name,
      isActive: activePacks.includes(pack.packId),
    }));
  }

  // ==================== 成就和结局 ====================

  /**
   * 检查并触发所有符合条件的成就
   * @returns 新解锁的成就列表
   */
  checkAchievements(): AchievementDefinition[] {
    const unlocked: AchievementDefinition[] = [];

    for (const achievement of this.gameConfig.achievements) {
      // 跳过已解锁的成就
      if (this.state.unlocked.achievements.has(achievement.achievementId)) {
        continue;
      }

      // 检查解锁条件
      if (achievement.condition) {
        const conditionMet = this.conditionEvaluator.evaluate(achievement.condition, this.state);

        if (conditionMet) {
          this.state.unlocked.achievements.add(achievement.achievementId);
          this.state.metadata.achievementsUnlocked += 1;
          unlocked.push(achievement);
        }
      }
    }

    return unlocked;
  }

  /**
   * 检查并触发所有符合条件的结局
   * @returns 触发的结局列表
   */
  checkEndings(): EndingDefinition[] {
    const triggered: EndingDefinition[] = [];
    const isDead = !!this.state.metadata.deathReason;

    for (const ending of this.gameConfig.endings) {
      // 跳过已触发的结局
      if (this.state.unlocked.endings.has(ending.endingId)) {
        continue;
      }

      // 如果结局要求死亡，但玩家未死亡，则跳过
      if (ending.requiresDeath && !isDead) {
        continue;
      }

      // 检查触发条件
      if (ending.condition) {
        const conditionMet = this.conditionEvaluator.evaluate(ending.condition, this.state);

        if (conditionMet) {
          this.state.unlocked.endings.add(ending.endingId);
          triggered.push(ending);

          // 触发结局时结束游戏
          this.endGame();
        }
      }
    }

    return triggered;
  }

  /**
   * 获取已解锁的成就列表
   * @returns 成就定义数组
   */
  getUnlockedAchievements(): AchievementDefinition[] {
    return this.gameConfig.achievements.filter((ach) =>
      this.state.unlocked.achievements.has(ach.achievementId)
    );
  }

  /**
   * 获取已触发的结局列表
   * @returns 结局定义数组
   */
  getTriggeredEndings(): EndingDefinition[] {
    return this.gameConfig.endings.filter((ending) =>
      this.state.unlocked.endings.has(ending.endingId)
    );
  }

  // ==================== 内部辅助方法 ====================

  /**
   * 更新游戏时间
   */
  private updatePlayTime(): void {
    if (this.status === 'playing') {
      const now = Date.now();
      const elapsed = now - this.sessionStartTime;
      this.state.metadata.totalPlayTime += elapsed;
      this.sessionStartTime = now;
    }
  }

  /**
   * 获取游戏配置
   * @returns 游戏配置
   */
  getGameConfig(): Readonly<GameConfig> {
    return this.gameConfig;
  }

  /**
   * 检查游戏是否结束
   * @returns 是否结束
   */
  isGameEnded(): boolean {
    return this.status === 'ended' || this.timeSystem.isGameEnded(this.state);
  }

  /**
   * 获取游戏状态
   * @returns 游戏状态
   */
  getStatus(): GameStatus {
    return this.status;
  }
}
