/**
 * UI 层模块统一导出
 */

// 导出主游戏界面
export { GameUI } from './GameUI.js';
export type { GameUIConfig } from './GameUI.js';

// 导出加载器
export { BrowserConfigLoader } from './loaders/BrowserConfigLoader.js';
export { BrowserSaveStorage } from './loaders/BrowserSaveStorage.js';

// 导出 UI 组件
export { StatusPanel } from './components/StatusPanel.js';
export { EventPanel } from './components/EventPanel.js';
export { ControlPanel } from './components/ControlPanel.js';
export type { ControlPanelCallbacks } from './components/ControlPanel.js';

// 重新导出应用层（方便使用）
export {
  GameFacade,
  GameInitializer,
  StateManager,
} from '../application/index.js';

export type {
  GameConfig,
  EventDefinition,
  EventPack,
  RuntimeState,
  SaveInfo,
} from '../types/index.js';
