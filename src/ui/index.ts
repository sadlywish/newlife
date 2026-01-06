/**
 * UI 层模块统一导出
 */

// 导出主游戏界面
export { GameUI } from './GameUI';
export type { GameUIConfig } from './GameUI';

// 导出加载器
export { BrowserConfigLoader } from './loaders/BrowserConfigLoader';
export { BrowserSaveStorage } from './loaders/BrowserSaveStorage';

// 导出 UI 组件
export { StatusPanel } from './components/StatusPanel';
export { EventPanel } from './components/EventPanel';
export { ControlPanel } from './components/ControlPanel';
export type { ControlPanelCallbacks } from './components/ControlPanel';

// 重新导出应用层（方便使用）
export {
  GameFacade,
  GameInitializer,
  StateManager,
} from '../application';

export type {
  GameConfig,
  EventDefinition,
  EventPack,
  RuntimeState,
  SaveInfo,
} from '@types';
