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

      this.showMessage(
        `时间推进到 ${this.game.formatTime()}，触发了 ${result.delayedEffectsTriggered} 个延迟效果`,
        'info'
      );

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
    this.showMessage(
      `事件 "${result.eventName}" 已执行，应用了 ${result.effects} 个效果`,
      'info'
    );

    // 更新界面
    this.updateUI();

    // 检查并显示下一个事件
    this.checkAndShowEvents();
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
      // 显示第一个事件
      const event = selectedEvents[0]!;
      this.eventPanel.showEvent(event);

      if (forcedEvent) {
        this.showMessage(`触发强制事件: ${event.eventName}`, 'info');
      }
    } else {
      // 没有事件时，自动推进时间直到有事件为止
      this.eventPanel.clearEvent();

      // 延迟一点，然后自动推进时间
      setTimeout(() => {
        this.autoAdvanceUntilEvent();
      }, 1000);
    }
  }

  /**
   * 自动推进时间直到找到事件
   */
  private autoAdvanceUntilEvent(): void {
    try {
      // 最多尝试推进10次，防止无限循环
      for (let i = 0; i < 10; i++) {
        // 检查游戏状态
        const status = this.game.getStatus();
        if (status === 'ended') {
          // 游戏已结束，检查并显示结局
          const endings = this.game.checkEndings();
          if (endings.length > 0) {
            const names = endings.map((e) => e.name).join(', ');
            this.showMessage(`🎬 ${names}`, 'success');
          } else {
            this.showMessage('游戏已结束', 'info');
          }
          return;
        }

        // 推进时间
        this.game.advanceTime({ amount: 1 });

        // 检查成就
        this.game.checkAchievements();

        // 更新界面
        this.updateUI();

        // 再次检查游戏状态（可能因为死亡导致游戏结束）
        const newStatus = this.game.getStatus();
        if (newStatus === 'ended') {
          // 游戏刚刚结束，检查并显示结局
          const endings = this.game.checkEndings();
          if (endings.length > 0) {
            const names = endings.map((e) => e.name).join(', ');
            this.showMessage(`🎬 ${names}`, 'success');
          } else {
            this.showMessage('游戏已结束', 'info');
          }
          return;
        }

        // 检查是否有事件
        const { selectedEvents } = this.game.getAvailableEvents();
        if (selectedEvents.length > 0) {
          // 找到事件，显示它
          this.checkAndShowEvents();
          return;
        }
      }

      // 如果10次后还是没有事件，检查是否因为死亡或其他原因
      const status = this.game.getStatus();
      if (status === 'ended') {
        const endings = this.game.checkEndings();
        if (endings.length > 0) {
          const names = endings.map((e) => e.name).join(', ');
          this.showMessage(`🎬 ${names}`, 'success');
        } else {
          this.showMessage('游戏已结束', 'info');
        }
      } else {
        this.showMessage('未找到可触发的事件，已自动推进时间', 'warning');
        // 继续尝试推进
        setTimeout(() => {
          this.autoAdvanceUntilEvent();
        }, 1500);
      }
    } catch (error) {
      console.error('Error in auto advance:', error);
      this.showMessage(`推进时间出错: ${error}`, 'error');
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
