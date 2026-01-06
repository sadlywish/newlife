/**
 * 浏览器存储实现
 * 使用 localStorage 存储游戏存档
 */

import { SaveStorage } from '../../application/index.js';

/**
 * 浏览器存储类
 */
export class BrowserSaveStorage implements SaveStorage {
  private storageKey: string;

  /**
   * @param storageKey localStorage 的键前缀（默认为 'newlife_save_'）
   */
  constructor(storageKey: string = 'newlife_save_') {
    this.storageKey = storageKey;
  }

  /**
   * 保存游戏数据
   * @param id 存档 ID
   * @param data 存档数据（JSON 字符串）
   */
  async save(id: string, data: string): Promise<void> {
    try {
      const key = this.getStorageKey(id);
      localStorage.setItem(key, data);

      // 更新存档索引
      await this.updateSaveIndex(id);
    } catch (error) {
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        throw new Error('Storage quota exceeded. Please delete some old saves.');
      }
      throw new Error(`Failed to save game: ${error}`);
    }
  }

  /**
   * 加载游戏数据
   * @param id 存档 ID
   * @returns 存档数据（JSON 字符串），如果不存在返回 null
   */
  async load(id: string): Promise<string | null> {
    try {
      const key = this.getStorageKey(id);
      return localStorage.getItem(key);
    } catch (error) {
      throw new Error(`Failed to load game: ${error}`);
    }
  }

  /**
   * 删除存档
   * @param id 存档 ID
   */
  async delete(id: string): Promise<void> {
    try {
      const key = this.getStorageKey(id);
      localStorage.removeItem(key);

      // 更新存档索引
      await this.removeSaveFromIndex(id);
    } catch (error) {
      throw new Error(`Failed to delete game: ${error}`);
    }
  }

  /**
   * 列出所有存档 ID
   * @returns 存档 ID 数组
   */
  async list(): Promise<string[]> {
    try {
      const indexKey = this.getIndexKey();
      const indexData = localStorage.getItem(indexKey);

      if (!indexData) {
        return [];
      }

      const index: string[] = JSON.parse(indexData);
      return index;
    } catch (error) {
      console.error('Failed to load save index:', error);
      // 如果索引损坏，尝试从 localStorage 重建
      return this.rebuildIndex();
    }
  }

  /**
   * 清空所有存档
   */
  async clearAll(): Promise<void> {
    const saves = await this.list();
    for (const id of saves) {
      await this.delete(id);
    }
  }

  /**
   * 获取存储键
   * @param id 存档 ID
   * @returns localStorage 键
   */
  private getStorageKey(id: string): string {
    return `${this.storageKey}${id}`;
  }

  /**
   * 获取索引键
   * @returns 索引的 localStorage 键
   */
  private getIndexKey(): string {
    return `${this.storageKey}index`;
  }

  /**
   * 更新存档索引（添加新存档）
   * @param id 存档 ID
   */
  private async updateSaveIndex(id: string): Promise<void> {
    const saves = await this.list();

    if (!saves.includes(id)) {
      saves.push(id);
      const indexKey = this.getIndexKey();
      localStorage.setItem(indexKey, JSON.stringify(saves));
    }
  }

  /**
   * 从索引中移除存档
   * @param id 存档 ID
   */
  private async removeSaveFromIndex(id: string): Promise<void> {
    const saves = await this.list();
    const filtered = saves.filter(saveId => saveId !== id);

    const indexKey = this.getIndexKey();
    localStorage.setItem(indexKey, JSON.stringify(filtered));
  }

  /**
   * 重建存档索引（从 localStorage 扫描）
   * @returns 存档 ID 数组
   */
  private rebuildIndex(): string[] {
    const saves: string[] = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.storageKey) && !key.endsWith('index')) {
        const id = key.substring(this.storageKey.length);
        saves.push(id);
      }
    }

    // 保存重建的索引
    const indexKey = this.getIndexKey();
    localStorage.setItem(indexKey, JSON.stringify(saves));

    return saves;
  }

  /**
   * 获取存储使用情况（估算）
   * @returns 使用的字节数
   */
  getStorageSize(): number {
    let size = 0;

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.storageKey)) {
        const value = localStorage.getItem(key);
        if (value) {
          size += key.length + value.length;
        }
      }
    }

    return size;
  }

  /**
   * 格式化存储大小
   * @returns 格式化的字符串（如 "1.2 MB"）
   */
  getStorageSizeFormatted(): string {
    const size = this.getStorageSize();
    const kb = size / 1024;
    const mb = kb / 1024;

    if (mb >= 1) {
      return `${mb.toFixed(2)} MB`;
    } else if (kb >= 1) {
      return `${kb.toFixed(2)} KB`;
    } else {
      return `${size} bytes`;
    }
  }
}
