/**
 * 游戏主界面
 * 协调所有 UI 组件并管理游戏流程
 */

import { GameFacade, GameInitializer } from '../application/index.js';
import { BrowserConfigLoader } from './loaders/BrowserConfigLoader.js';
import { BrowserSaveStorage } from './loaders/BrowserSaveStorage.js';
import { StatusPanel } from './components/StatusPanel.js';
import { EventPanel } from './components/EventPanel.js';
import { ControlPanel, ControlPanelCallbacks } from './components/ControlPanel.js';

/**
 * 游戏 UI 配置
 */
export interface GameUIConfig {
  gameConfigPath: string;
  packPaths: string[];
  baseUrl?: string;
  storageKey?: string;
}

/**
 * 游戏 UI 类
 */
export class GameUI {
  private game!: GameFacade;
  private statusPanel!: StatusPanel;
  private eventPanel!: EventPanel;
  private controlPanel!: ControlPanel;

  private statusContainer!: HTMLElement;
  private eventContainer!: HTMLElement;
  private controlContainer!: HTMLElement;
  private messageContainer!: HTMLElement;

  private config: GameUIConfig;
  private isInitialized: boolean = false;

  constructor(config: GameUIConfig) {
    this.config = config;
  }

  /**
   * 初始化游戏 UI
   */
  async initialize(): Promise<void> {
    try {
      // 显示加载提示
      this.showMessage('正在加载游戏...', 'info');

      // 创建配置加载器
      const loader = new BrowserConfigLoader(this.config.baseUrl);

      // 创建游戏初始化器
      const initializer = new GameInitializer(loader);

      // 初始化游戏
      const initResult = await initializer.initialize({
        gameConfigPath: this.config.gameConfigPath,
        packPaths: this.config.packPaths,
        autoActivateDefaultPacks: true,
      });

      // 创建游戏门面
      this.game = new GameFacade();
      this.game.initializeFromResult(initResult);

      // 配置存储
      const storage = new BrowserSaveStorage(this.config.storageKey);
      this.game.configureStorage(storage);

      // 获取容器元素
      this.statusContainer = document.getElementById('status-panel') as HTMLElement;
      this.eventContainer = document.getElementById('event-panel') as HTMLElement;
      this.controlContainer = document.getElementById('control-panel') as HTMLElement;
      this.messageContainer = document.getElementById('message-area') as HTMLElement;

      if (!this.statusContainer || !this.eventContainer || !this.controlContainer) {
        throw new Error('Required DOM elements not found');
      }

      // 创建 UI 组件
      this.statusPanel = new StatusPanel(this.statusContainer, this.game);
      this.eventPanel = new EventPanel(this.eventContainer, this.game, (result) => {
        this.onEventExecuted(result);
      });

      const callbacks: ControlPanelCallbacks = {
        onNextStep: () => this.handleNextStep(),
        onSave: () => this.handleSave(),
        onLoad: () => this.handleLoad(),
        onNewGame: () => this.handleNewGame(),
        onPause: () => this.handlePause(),
        onResume: () => this.handleResume(),
      };
      this.controlPanel = new ControlPanel(this.controlContainer, this.game, callbacks);

      // 渲染初始界面
      this.updateUI();

      this.isInitialized = true;
      this.showMessage('游戏加载完成！', 'success');

      // 检查并显示初始事件
      this.checkAndShowEvents();
    } catch (error) {
      console.error('Failed to initialize game:', error);
      this.showMessage(`初始化失败: ${error}`, 'error');
      throw error;
    }
  }

  /**
   * 处理下一步
   */
  private handleNextStep(): void {
    try {
      // 推进时间
      const result = this.game.advanceTime({ amount: 1 });

      // 只在有延迟效果触发时显示
      if (result.delayedEffectsTriggered > 0) {
        this.showMessage(
          `时间推进到 ${this.game.formatTime()}，触发了 ${result.delayedEffectsTriggered} 个延迟效果`,
          'info'
        );
      }

      // 检查成就
      const achievements = this.game.checkAchievements();
      if (achievements.length > 0) {
        const names = achievements.map((a: any) => a.name).join(', ');
        this.showMessage(`🏆 解锁成就: ${names}`, 'success');
      }

      // 检查结局
      const endings = this.game.checkEndings();
      if (endings.length > 0) {
        const names = endings.map((e: any) => e.name).join(', ');
        this.showMessage(`🎬 触发结局: ${names}`, 'success');
      }

      // 更新界面
      this.updateUI();

      // 检查并显示新事件
      this.checkAndShowEvents();
    } catch (error) {
      console.error('Error in next step:', error);
      this.showMessage(`推进时间失败: ${error}`, 'error');
    }
  }

  /**
   * 处理保存
   */
  private async handleSave(): Promise<void> {
    try {
      const saveName = await this.controlPanel.showSaveDialog();
      if (saveName) {
        await this.game.saveGame(saveName);
        this.showMessage(`游戏已保存: ${saveName}`, 'success');
      }
    } catch (error) {
      console.error('Error saving game:', error);
      this.showMessage(`保存失败: ${error}`, 'error');
    }
  }

  /**
   * 处理加载
   */
  private async handleLoad(): Promise<void> {
    try {
      const saveId = await this.controlPanel.showLoadDialog();
      if (saveId) {
        await this.game.loadGame(saveId);
        this.showMessage('游戏已加载', 'success');
        this.updateUI();
        this.checkAndShowEvents();
      }
    } catch (error) {
      console.error('Error loading game:', error);
      this.showMessage(`加载失败: ${error}`, 'error');
    }
  }

  /**
   * 处理新游戏
   */
  private handleNewGame(): void {
    try {
      this.game.startNewGame();
      this.eventPanel.clearEvent();
      this.showMessage('开始新游戏', 'info');
      this.updateUI();
      this.checkAndShowEvents();
    } catch (error) {
      console.error('Error starting new game:', error);
      this.showMessage(`开始新游戏失败: ${error}`, 'error');
    }
  }

  /**
   * 处理暂停
   */
  private handlePause(): void {
    this.game.pauseGame();
    this.showMessage('游戏已暂停', 'info');
  }

  /**
   * 处理恢复
   */
  private handleResume(): void {
    this.game.resumeGame();
    this.showMessage('游戏已恢复', 'info');
  }

  /**
   * 事件执行后的回调
   */
  private onEventExecuted(result: any): void {
    // 显示选择结果
    if (result.choiceText) {
      this.showMessage(`你选择了: ${result.choiceText}`, 'info');
    }

    // 详细显示每个效果变化
    if (result.effectResults && result.effectResults.length > 0) {
      result.effectResults.forEach((effectResult: any) => {
        if (effectResult.success && effectResult.changes) {
          // 显示属性变化
          if (effectResult.changes.attributes) {
            for (const [attr, value] of Object.entries(effectResult.changes.attributes)) {
              const numValue = value as number;
              const sign = numValue >= 0 ? '+' : '';
              const attrName = this.getAttributeName(attr);
              this.showMessage(`${attrName} ${sign}${numValue}`, numValue >= 0 ? 'success' : 'warning');
            }
          }

          // 显示标签变化
          if (effectResult.changes.tags) {
            for (const [tag, value] of Object.entries(effectResult.changes.tags)) {
              const tagName = this.getTagName(tag);
              if (Array.isArray(value)) {
                const labels = value.map(v => this.getTagValueLabel(tag, v));
                this.showMessage(`${tagName}: ${labels.join(', ')}`, 'info');
              } else {
                const valueLabel = this.getTagValueLabel(tag, value as string);
                this.showMessage(`${tagName}: ${valueLabel}`, 'info');
              }
            }
          }
        }
      });
    }

    // 更新界面
    this.updateUI();

    // 清除当前事件，允许显示下一个事件
    this.eventPanel.clearEvent();

    // 启用继续按钮
    this.controlPanel.setNextButtonEnabled(true);

    // 检查并显示下一个事件
    this.checkAndShowEvents();
  }

  /**
   * 获取属性显示名称
   */
  private getAttributeName(attrId: string): string {
    // 简单映射，后续可以从配置读取
    const nameMap: Record<string, string> = {
      health: '健康',
      happiness: '快乐',
      intelligence: '智力',
      strength: '力量',
      charisma: '魅力',
      wealth: '财富',
      stress: '压力',
      reputation: '声望',
      luck: '幸运',
      age: '年龄',
    };
    return nameMap[attrId] || attrId;
  }

  /**
   * 获取标签显示名称
   */
  private getTagName(tagId: string): string {
    const nameMap: Record<string, string> = {
      life_stage: '人生阶段',
      gender: '性别',
      education: '学历',
      occupation: '职业',
      marital_status: '婚姻状态',
      traits: '性格特质',
      skills: '技能',
      achievements: '成就',
      relationships: '关系',
      health_conditions: '健康状况',
    };
    return nameMap[tagId] || tagId;
  }

  /**
   * 获取标签值的显示名称
   */
  private getTagValueLabel(tagId: string, value: string): string {
    const valueMaps: Record<string, Record<string, string>> = {
      life_stage: {
        infant: '婴儿期',
        child: '儿童期',
        teenager: '青少年期',
        young_adult: '青年期',
        adult: '成年期',
        middle_aged: '中年期',
        elderly: '老年期',
      },
      gender: {
        male: '男',
        female: '女',
      },
      education: {
        none: '未受教育',
        elementary: '小学',
        middle_school: '初中',
        high_school: '高中',
        bachelor: '本科',
        master: '硕士',
        phd: '博士',
      },
      occupation: {
        unemployed: '无业',
        student: '学生',
        worker: '工人',
        office_worker: '白领',
        manager: '管理层',
        entrepreneur: '企业家',
        freelancer: '自由职业者',
        retired: '退休',
      },
      marital_status: {
        single: '单身',
        dating: '恋爱中',
        engaged: '已订婚',
        married: '已婚',
        divorced: '离异',
        widowed: '丧偶',
      },
      health_conditions: {
        healthy: '健康',
        cold: '感冒',
        injured: '受伤',
        chronic_disease: '慢性病',
        disabled: '残疾',
        terminal_illness: '绝症',
      },
    };

    return valueMaps[tagId]?.[value] || value;
  }

  /**
   * 检查并显示事件
   */
  private checkAndShowEvents(): void {
    // 检查游戏是否已结束
    const status = this.game.getStatus();
    if (status === 'ended') {
      const state = this.game.getState();
      const deathReason = state.metadata.deathReason;
      if (deathReason) {
        this.showMessage(`💀 ${deathReason}`, 'error');
      }
      return;
    }

    // 如果已经有事件在显示，不要覆盖
    if (this.eventPanel.getCurrentEvent()) {
      return;
    }

    const { selectedEvents, forcedEvent } = this.game.getAvailableEvents();

    if (selectedEvents.length > 0) {
      const event = selectedEvents[0]!;
      const choices = this.game.getEventChoices(event.eventId);

      if (choices.length === 0) {
        // 无选项事件：执行并显示，但不自动推进到下一个事件
        try {
          const result = this.game.executeEvent(event.eventId);
          this.showMessage(event.eventName, 'info');

          // 显示效果变化
          if (result.effectResults && result.effectResults.length > 0) {
            result.effectResults.forEach((effectResult: any) => {
              if (effectResult.success && effectResult.changes) {
                // 显示属性变化
                if (effectResult.changes.attributes) {
                  for (const [attr, value] of Object.entries(effectResult.changes.attributes)) {
                    const numValue = value as number;
                    const sign = numValue >= 0 ? '+' : '';
                    const attrName = this.getAttributeName(attr);
                    this.showMessage(`${attrName} ${sign}${numValue}`, numValue >= 0 ? 'success' : 'warning');
                  }
                }

                // 显示标签变化
                if (effectResult.changes.tags) {
                  for (const [tag, value] of Object.entries(effectResult.changes.tags)) {
                    const tagName = this.getTagName(tag);
                    if (Array.isArray(value)) {
                      const labels = value.map(v => this.getTagValueLabel(tag, v));
                      this.showMessage(`${tagName}: ${labels.join(', ')}`, 'info');
                    } else {
                      const valueLabel = this.getTagValueLabel(tag, value as string);
                      this.showMessage(`${tagName}: ${valueLabel}`, 'info');
                    }
                  }
                }
              }
            });
          }

          this.updateUI();

          // 清除事件面板，避免显示空白
          this.eventPanel.clearEvent();

          // 不再递归调用 checkAndShowEvents()，等待用户点击"继续"按钮
        } catch (error) {
          console.error('Error executing event:', error);
          this.showMessage(`执行事件失败: ${error}`, 'error');
        }
      } else {
        // 有选项的事件：显示给用户选择
        this.eventPanel.showEvent(event);

        // 禁用继续按钮，等待用户选择
        this.controlPanel.setNextButtonEnabled(false);

        if (forcedEvent) {
          this.showMessage(`触发强制事件: ${event.eventName}`, 'info');
        }
      }
    } else {
      // 没有事件时，清空事件面板
      this.eventPanel.clearEvent();
    }
  }

  /**
   * 更新所有 UI 组件
   */
  private updateUI(): void {
    this.statusPanel.update();
    this.controlPanel.update();
  }

  /**
   * 显示消息
   */
  private showMessage(message: string, type: 'info' | 'success' | 'error' | 'warning'): void {
    if (!this.messageContainer) return;

    const messageElement = document.createElement('div');
    messageElement.className = `message message-${type}`;
    messageElement.textContent = message;

    this.messageContainer.appendChild(messageElement);

    // 自动消失
    setTimeout(() => {
      messageElement.classList.add('message-fade-out');
      setTimeout(() => {
        messageElement.remove();
      }, 300);
    }, 3000);

    // 限制消息数量
    const messages = this.messageContainer.querySelectorAll('.message');
    if (messages.length > 5) {
      messages[0]?.remove();
    }
  }

  /**
   * 获取游戏实例
   */
  getGame(): GameFacade {
    return this.game;
  }

  /**
   * 检查是否已初始化
   */
  isReady(): boolean {
    return this.isInitialized;
  }
}
