/**
 * 游戏主布局组件
 * 提供三栏布局：状态面板 + 事件面板 + 控制面板
 * 使用 CSS Grid 布局，避免与 Ant Design Layout 的 flexbox 冲突
 */

import { useGameStore } from '../stores/gameStore'
import StatusPanel from './StatusPanel'
import EventPanel from './EventPanel'
import ControlPanel from './ControlPanel'

export default function GameLayout() {
  const { currentBackground, runtimeState, formatTime } = useGameStore()

  if (!currentBackground || !runtimeState) {
    return null
  }

  return (
    <div className="game-layout">
      {/* 游戏头部 */}
      <div className="game-header">
        <h1>{currentBackground.name}</h1>
        <p>{formatTime(runtimeState.currentTime)}</p>
      </div>

      {/* 左侧：状态面板 */}
      <div className="status-panel-container">
        <StatusPanel />
      </div>

      {/* 中间：事件面板 */}
      <div className="event-panel-container">
        <EventPanel />
      </div>

      {/* 右侧：控制面板 */}
      <div className="control-panel-container">
        <ControlPanel />
      </div>
    </div>
  )
}
