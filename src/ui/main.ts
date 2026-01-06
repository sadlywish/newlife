/**
 * UI 层入口文件
 * 初始化并启动游戏界面
 */

import { GameUI } from './GameUI';

// 等待 DOM 加载完成
document.addEventListener('DOMContentLoaded', async () => {
  try {
    // 创建游戏 UI
    const gameUI = new GameUI({
      gameConfigPath: '../src/configs/game.json',
      packPaths: [
        '../src/event-packs/core/pack.json',
        '../src/event-packs/modern-life/pack.json',
      ],
      baseUrl: '',
      storageKey: 'newlife_save_',
    });

    // 初始化游戏
    await gameUI.initialize();

    // 隐藏加载遮罩
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.classList.add('hidden');
    }

    // 将游戏实例挂载到 window 对象（便于调试）
    (window as any).game = gameUI.getGame();
    (window as any).gameUI = gameUI;

    console.log('Game UI initialized successfully');
  } catch (error) {
    console.error('Failed to initialize game UI:', error);

    // 显示错误信息
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.innerHTML = `
        <div style="text-align: center; color: #f5222d;">
          <h2>加载失败</h2>
          <p>${error}</p>
          <button onclick="location.reload()" style="margin-top: 1rem; padding: 0.75rem 1.5rem; font-size: 1rem; cursor: pointer;">
            重新加载
          </button>
        </div>
      `;
    }
  }
});
