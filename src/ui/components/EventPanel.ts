/**
 * 事件面板组件
 * 显示当前事件和选项
 */

import { GameFacade, EventExecutionResult } from '../../application/index.js';
import { EventDefinition, EventChoice } from '../../types/index.js';

export class EventPanel {
  private container: HTMLElement;
  private game: GameFacade;
  private currentEvent: EventDefinition | null = null;
  private onEventExecuted?: (result: EventExecutionResult) => void;

  constructor(
    container: HTMLElement,
    game: GameFacade,
    onEventExecuted?: (result: EventExecutionResult) => void
  ) {
    this.container = container;
    this.game = game;
    this.onEventExecuted = onEventExecuted;
  }

  /**
   * 渲染事件面板
   */
  render(): void {
    if (this.currentEvent) {
      this.renderEvent(this.currentEvent);
    } else {
      this.renderNoEvent();
    }
  }

  /**
   * 显示事件
   */
  showEvent(event: EventDefinition): void {
    this.currentEvent = event;

    // 如果事件没有选项，自动执行defaultOutcome
    const choices = this.game.getEventChoices(event.eventId);
    if (choices.length === 0) {
      // 延迟执行，给UI一点时间渲染
      setTimeout(() => {
        this.executeDefaultOutcome();
      }, 500);
    }

    this.render();
  }

  /**
   * 执行默认结果（用于无选项事件）
   */
  private executeDefaultOutcome(): void {
    if (!this.currentEvent) return;

    try {
      // 执行事件（不传choiceId，让后端处理defaultOutcome）
      const result = this.game.executeEvent(this.currentEvent.eventId);

      // 通知事件已执行
      if (this.onEventExecuted) {
        this.onEventExecuted(result);
      }

      // 清除当前事件
      this.clearEvent();
    } catch (error) {
      console.error('Failed to execute default outcome:', error);
      // 静默失败，继续推进
      this.clearEvent();
      if (this.onEventExecuted) {
        this.onEventExecuted({
          eventId: this.currentEvent.eventId,
          eventName: this.currentEvent.eventName,
          packId: this.currentEvent.packId,
          effects: 0,
          checkEnding: false,
          endSimulation: false,
        });
      }
    }
  }

  /**
   * 清除当前事件
   */
  clearEvent(): void {
    this.currentEvent = null;
    this.render();
  }

  /**
   * 渲染事件内容
   */
  private renderEvent(event: EventDefinition): void {
    const choices = this.game.getEventChoices(event.eventId);

    this.container.innerHTML = `
      <div class="event-panel">
        <div class="event-header">
          <h2 class="event-title">${event.eventName}</h2>
          <span class="event-category">${this.getCategoryLabel(event.category)}</span>
        </div>

        <div class="event-content">
          <div class="event-description">
            ${this.renderDescription(event)}
          </div>

          ${event.content.media?.image ? `
            <div class="event-media">
              <img src="${event.content.media.image}" alt="${event.eventName}" />
            </div>
          ` : ''}
        </div>

        <div class="event-choices">
          ${this.renderChoices(choices)}
        </div>
      </div>
    `;

    // 绑定选项点击事件
    this.bindChoiceEvents(choices);
  }

  /**
   * 渲染事件描述
   */
  private renderDescription(event: EventDefinition): string {
    // 简单文本，暂不处理动态文本
    return `<p>${event.content.description}</p>`;
  }

  /**
   * 渲染选项列表
   */
  private renderChoices(choices: EventChoice[]): string {
    if (choices.length === 0) {
      return '<p class="no-choices">没有可用的选项</p>';
    }

    return choices
      .map(choice => {
        const enabled = this.game.isChoiceEnabled(choice);
        const disabledClass = enabled ? '' : 'disabled';
        const disabledAttr = enabled ? '' : 'disabled';

        return `
          <button
            class="choice-button ${disabledClass}"
            data-choice-id="${choice.choiceId}"
            ${disabledAttr}
          >
            <span class="choice-text">${choice.text}</span>
            ${!enabled && choice.enabled?.disabledText ? `
              <span class="choice-disabled-text">${choice.enabled.disabledText}</span>
            ` : ''}
          </button>
        `;
      })
      .join('');
  }

  /**
   * 渲染无事件状态
   */
  private renderNoEvent(): void {
    this.container.innerHTML = `
      <div class="event-panel event-panel-empty">
        <div class="empty-state">
          <p>当前没有可触发的事件</p>
          <p class="empty-hint">点击"下一步"推进时间以触发新事件</p>
        </div>
      </div>
    `;
  }

  /**
   * 绑定选项点击事件
   */
  private bindChoiceEvents(choices: EventChoice[]): void {
    choices.forEach(choice => {
      const button = this.container.querySelector(
        `[data-choice-id="${choice.choiceId}"]`
      ) as HTMLButtonElement;

      if (button && !button.disabled) {
        button.addEventListener('click', () => {
          this.handleChoiceClick(choice.choiceId);
        });
      }
    });
  }

  /**
   * 处理选项点击
   */
  private handleChoiceClick(choiceId: string): void {
    if (!this.currentEvent) return;

    try {
      const result = this.game.executeEvent(this.currentEvent.eventId, choiceId);

      // 通知事件已执行
      if (this.onEventExecuted) {
        this.onEventExecuted(result);
      }

      // 清除当前事件
      this.clearEvent();
    } catch (error) {
      console.error('Failed to execute event:', error);
      alert(`执行事件失败: ${error}`);
    }
  }

  /**
   * 获取分类标签
   */
  private getCategoryLabel(category: string): string {
    const labels: Record<string, string> = {
      main: '主线',
      side: '支线',
      random: '随机',
      milestone: '里程碑',
    };
    return labels[category] || category;
  }

  /**
   * 获取当前事件
   */
  getCurrentEvent(): EventDefinition | null {
    return this.currentEvent;
  }
}
