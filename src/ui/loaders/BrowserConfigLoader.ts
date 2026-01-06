/**
 * 浏览器配置加载器
 * 从 HTTP 或本地路径加载游戏配置和事件包
 */

import { GameConfig, EventPack } from '../../types/index.js';
import { ConfigLoader } from '../../application/index.js';

/**
 * 浏览器配置加载器类
 */
export class BrowserConfigLoader implements ConfigLoader {
  private baseUrl: string;

  /**
   * @param baseUrl 配置文件的基础 URL（默认为当前路径）
   */
  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl;
  }

  /**
   * 加载游戏配置
   * @param path 配置文件路径（相对于 baseUrl）
   * @returns 游戏配置对象
   */
  async loadGameConfig(path: string): Promise<GameConfig> {
    const url = this.resolveUrl(path);

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const config: GameConfig = await response.json();
      return config;
    } catch (error) {
      throw new Error(`Failed to load game config from ${url}: ${error}`);
    }
  }

  /**
   * 加载事件包
   * @param packPath 事件包文件路径（相对于 baseUrl）
   * @returns 事件包对象
   */
  async loadEventPack(packPath: string): Promise<EventPack> {
    const url = this.resolveUrl(packPath);

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const pack: EventPack = await response.json();

      // 如果事件包中有单独的事件文件引用，需要加载它们
      // 这里假设 pack.json 中已包含所有事件数据
      // 如果需要支持分离的事件文件，可以在这里添加额外的加载逻辑

      return pack;
    } catch (error) {
      throw new Error(`Failed to load event pack from ${url}: ${error}`);
    }
  }

  /**
   * 批量加载多个事件包
   * @param packPaths 事件包路径数组
   * @returns 事件包数组
   */
  async loadEventPacks(packPaths: string[]): Promise<EventPack[]> {
    const promises = packPaths.map(path => this.loadEventPack(path));
    return await Promise.all(promises);
  }

  /**
   * 解析完整 URL
   * @param path 相对路径
   * @returns 完整 URL
   */
  private resolveUrl(path: string): string {
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }

    if (this.baseUrl) {
      return `${this.baseUrl}/${path}`.replace(/\/+/g, '/').replace(':/', '://');
    }

    return path;
  }

  /**
   * 设置基础 URL
   * @param baseUrl 新的基础 URL
   */
  setBaseUrl(baseUrl: string): void {
    this.baseUrl = baseUrl;
  }

  /**
   * 获取基础 URL
   * @returns 当前基础 URL
   */
  getBaseUrl(): string {
    return this.baseUrl;
  }
}
