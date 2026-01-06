/**
 * 状态面板组件
 * 显示角色属性、标签、时间等状态信息
 */

import { GameFacade } from '../../application/index.js';
import { AttributeDefinition, TagDefinition } from '../../types/index.js';

export class StatusPanel {
  private container: HTMLElement;
  private game: GameFacade;

  constructor(container: HTMLElement, game: GameFacade) {
    this.container = container;
    this.game = game;
  }

  /**
   * 渲染状态面板
   */
  render(): void {
    const config = this.game.getGameConfig();
    const session = this.game.getSession();

    this.container.innerHTML = `
      <div class="status-panel">
        <div class="status-section time-section">
          <h3>时间</h3>
          <div class="time-display">${this.game.formatTime()}</div>
          <div class="status-badge">${session.status}</div>
        </div>

        <div class="status-section attributes-section">
          <h3>属性</h3>
          <div class="attributes-list">
            ${this.renderAttributes(config.entitySchema.attributes)}
          </div>
        </div>

        <div class="status-section tags-section">
          <h3>标签</h3>
          <div class="tags-list">
            ${this.renderTags(config.entitySchema.tags)}
          </div>
        </div>

        <div class="status-section stats-section">
          <h3>统计</h3>
          <div class="stats-list">
            <div class="stat-item">
              <span class="stat-label">触发事件：</span>
              <span class="stat-value">${session.eventsTriggered}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">解锁成就：</span>
              <span class="stat-value">${session.achievementsUnlocked}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">游戏时长：</span>
              <span class="stat-value">${this.formatPlayTime(session.playTime)}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * 渲染属性列表
   */
  private renderAttributes(attributes: AttributeDefinition[]): string {
    return attributes
      .map(attr => {
        const value = this.game.getAttribute(attr.id) ?? attr.defaultValue;
        return this.renderAttribute(attr, value);
      })
      .join('');
  }

  /**
   * 渲染单个属性
   */
  private renderAttribute(attr: AttributeDefinition, value: number): string {
    const percentage = this.calculatePercentage(value, attr.minValue, attr.maxValue);

    switch (attr.displayMode) {
      case 'bar':
        return `
          <div class="attribute-item">
            <div class="attribute-header">
              <span class="attribute-name">${attr.name}</span>
              <span class="attribute-value">${Math.round(value)}</span>
            </div>
            <div class="attribute-bar">
              <div class="attribute-bar-fill" style="width: ${percentage}%"></div>
            </div>
          </div>
        `;
      case 'number':
        return `
          <div class="attribute-item attribute-number">
            <span class="attribute-name">${attr.name}</span>
            <span class="attribute-value">${Math.round(value)}</span>
          </div>
        `;
      case 'hidden':
        return '';
      default:
        return '';
    }
  }

  /**
   * 渲染标签列表
   */
  private renderTags(tags: TagDefinition[]): string {
    return tags
      .map(tagDef => {
        const value = this.game.getTag(tagDef.id);
        if (value === undefined) return '';

        const displayValue = this.getTagDisplayValue(tagDef, value);
        return `
          <div class="tag-item">
            <span class="tag-name">${tagDef.name}：</span>
            <span class="tag-value">${displayValue}</span>
          </div>
        `;
      })
      .filter(html => html !== '')
      .join('');
  }

  /**
   * 获取标签显示值
   */
  private getTagDisplayValue(tagDef: TagDefinition, value: string | string[]): string {
    if (Array.isArray(value)) {
      return value
        .map(v => tagDef.valueLabels?.[v] || v)
        .join(', ');
    } else {
      return tagDef.valueLabels?.[value] || value;
    }
  }

  /**
   * 计算百分比
   */
  private calculatePercentage(value: number, min: number | null, max: number | null): number {
    const minVal = min ?? 0;
    const maxVal = max ?? 100;
    const range = maxVal - minVal;

    if (range === 0) return 100;

    const percentage = ((value - minVal) / range) * 100;
    return Math.max(0, Math.min(100, percentage));
  }

  /**
   * 格式化游戏时长
   */
  private formatPlayTime(ms: number): string {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}小时${minutes % 60}分钟`;
    } else if (minutes > 0) {
      return `${minutes}分钟`;
    } else {
      return `${seconds}秒`;
    }
  }

  /**
   * 更新显示（刷新）
   */
  update(): void {
    this.render();
  }
}
