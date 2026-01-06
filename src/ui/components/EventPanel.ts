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
  private selectedChoiceId: string | null = null;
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
    this.selectedChoiceId = null;
    this.render();
  }

  /**
   * 清除当前事件
   */
  clearEvent(): void {
    this.currentEvent = null;
    this.selectedChoiceId = null;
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
      // 无选项事件，不显示任何按钮
      return '';
    }

    // 如果已经选择了选项，显示选择结果
    if (this.selectedChoiceId) {
      const selectedChoice = choices.find(c => c.choiceId === this.selectedChoiceId);
      if (selectedChoice) {
        return `
          <div class="choice-result">
            <div class="choice-result-label">你的选择：</div>
            <div class="choice-result-text">${selectedChoice.text}</div>
          </div>
        `;
      }
    }

    // 显示可选项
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
          <p class="empty-hint">点击右侧"继续"按钮推进时间以触发新事件</p>
        </div>
      </div>
    `;
  }

  /**
   * 绑定选项点击事件
   */
  private bindChoiceEvents(choices: EventChoice[]): void {
    // 绑定选项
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
      // 记录选择
      this.selectedChoiceId = choiceId;

      // 执行事件
      const result = this.game.executeEvent(this.currentEvent.eventId, choiceId);

      // 重新渲染以显示选择结果
      this.render();

      // 通知事件已执行
      if (this.onEventExecuted) {
        this.onEventExecuted(result);
      }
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
