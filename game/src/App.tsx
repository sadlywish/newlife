import { useEffect } from 'react'
import { Layout, Spin } from 'antd'
import { useGameStore } from './stores/gameStore'
import BackgroundSelector from './components/BackgroundSelector'
import GameLayout from './components/GameLayout'
import MessageArea from './components/MessageArea'
import './App.css'

const { Content } = Layout

export default function App() {
  const { gameStatus, loading, loadGameConfig } = useGameStore()

  useEffect(() => {
    loadGameConfig()
  }, [loadGameConfig])

  if (loading) {
    return (
      <div className="loading-container">
        <Spin size="large" tip="加载中..." />
      </div>
    )
  }

  return (
    <Layout className="app-layout">
      <Content className="app-content">
        {gameStatus === 'not_started' ? (
          <BackgroundSelector />
        ) : (
          <GameLayout />
        )}
      </Content>
      <MessageArea />
    </Layout>
  )
}
