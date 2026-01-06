/**
 * 控制面板组件
 * 提供游戏控制按钮：保存、加载、下一步等
 */

import { GameFacade } from '../../application/index.js';

export interface ControlPanelCallbacks {
  onNextStep?: () => void;
  onSave?: () => void;
  onLoad?: () => void;
  onNewGame?: () => void;
  onPause?: () => void;
  onResume?: () => void;
}

export class ControlPanel {
  private container: HTMLElement;
  private game: GameFacade;
  private callbacks: ControlPanelCallbacks;

  constructor(container: HTMLElement, game: GameFacade, callbacks: ControlPanelCallbacks = {}) {
    this.container = container;
    this.game = game;
    this.callbacks = callbacks;
  }

  /**
   * 渲染控制面板
   */
  render(): void {
    const status = this.game.getStatus();
    const isPlaying = status === 'playing';
    const isEnded = status === 'ended';

    this.container.innerHTML = `
      <div class="control-panel">
        <h3>控制面板</h3>

        ${isEnded ? `
          <div class="game-ended-notice">
            <span class="notice-icon">🏁</span>
            <span class="notice-text">游戏已结束</span>
          </div>
        ` : ''}

        <div class="control-group game-controls">
          <button
            class="control-button btn-next"
            id="btn-next"
            ${isPlaying ? '' : 'disabled'}
          >
            <span class="button-icon">▶️</span>
            <span class="button-label">继续</span>
          </button>

          <button
            class="control-button btn-pause"
            id="btn-pause"
            ${isPlaying ? '' : 'disabled'}
            style="display: none;"
          >
            <span class="button-icon">${isPlaying ? '⏸️' : '▶️'}</span>
            <span class="button-label">${isPlaying ? '暂停' : '继续'}</span>
          </button>
        </div>

        <div class="control-group file-controls">
          <button class="control-button btn-new" id="btn-new">
            <span class="button-icon">🆕</span>
            <span class="button-label">新游戏</span>
          </button>

          <button class="control-button btn-save" id="btn-save" ${isEnded ? 'disabled' : ''}>
            <span class="button-icon">💾</span>
            <span class="button-label">保存游戏</span>
          </button>

          <button class="control-button btn-load" id="btn-load">
            <span class="button-icon">📁</span>
            <span class="button-label">读取存档</span>
          </button>
        </div>
      </div>
    `;

    this.bindEvents();
  }

  /**
   * 绑定按钮事件
   */
  private bindEvents(): void {
    // 下一步按钮
    const btnNext = this.container.querySelector('#btn-next') as HTMLButtonElement;
    if (btnNext) {
      btnNext.addEventListener('click', () => {
        if (this.callbacks.onNextStep) {
          this.callbacks.onNextStep();
        }
      });
    }

    // 暂停/继续按钮
    const btnPause = this.container.querySelector('#btn-pause') as HTMLButtonElement;
    if (btnPause) {
      btnPause.addEventListener('click', () => {
        const status = this.game.getStatus();
        if (status === 'playing' && this.callbacks.onPause) {
          this.callbacks.onPause();
        } else if (status === 'paused' && this.callbacks.onResume) {
          this.callbacks.onResume();
        }
        this.update();
      });
    }

    // 保存按钮
    const btnSave = this.container.querySelector('#btn-save') as HTMLButtonElement;
    if (btnSave) {
      btnSave.addEventListener('click', () => {
        if (this.callbacks.onSave) {
          this.callbacks.onSave();
        }
      });
    }

    // 加载按钮
    const btnLoad = this.container.querySelector('#btn-load') as HTMLButtonElement;
    if (btnLoad) {
      btnLoad.addEventListener('click', () => {
        if (this.callbacks.onLoad) {
          this.callbacks.onLoad();
        }
      });
    }

    // 新游戏按钮
    const btnNew = this.container.querySelector('#btn-new') as HTMLButtonElement;
    if (btnNew) {
      btnNew.addEventListener('click', () => {
        if (confirm('确定要开始新游戏吗？当前进度将丢失（除非已保存）。')) {
          if (this.callbacks.onNewGame) {
            this.callbacks.onNewGame();
          }
        }
      });
    }
  }

  /**
   * 更新显示
   */
  update(): void {
    this.render();
  }

  /**
   * 设置继续按钮的启用/禁用状态
   */
  setNextButtonEnabled(enabled: boolean): void {
    const btnNext = this.container.querySelector('#btn-next') as HTMLButtonElement;
    if (btnNext) {
      btnNext.disabled = !enabled;
    }
  }

  /**
   * 显示保存对话框
   */
  async showSaveDialog(): Promise<string | null> {
    const saveName = prompt('请输入存档名称：', `存档_${new Date().toLocaleString()}`);
    return saveName;
  }

  /**
   * 显示加载对话框
   */
  async showLoadDialog(): Promise<string | null> {
    const saves = await this.game.listSaves();

    if (saves.length === 0) {
      alert('没有可用的存档');
      return null;
    }

    const saveList = saves
      .map((save: any, index: number) => `${index + 1}. ${save.name} (${new Date(save.timestamp).toLocaleString()})`)
      .join('\n');

    const input = prompt(`选择要加载的存档（输入序号）：\n\n${saveList}`);

    if (input) {
      const index = parseInt(input) - 1;
      if (index >= 0 && index < saves.length) {
        return saves[index]!.id;
      }
    }

    return null;
  }
}
