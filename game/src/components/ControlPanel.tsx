/**
 * 控制面板组件
 * 提供游戏控制按钮：保存/加载、查看成就/结局、新游戏
 * 时间推进是自动的（处理完事件后自动推进）
 */

import { Button, Divider, Typography, Space, Modal, List, Popconfirm } from 'antd'
import { useState } from 'react'
import { useGameStore } from '../stores/gameStore'
import { useUIStore } from '../stores/uiStore'
import type { SaveInfo } from '@game-types/index'

const { Title, Text } = Typography

export default function ControlPanel() {
  const {
    gameStatus,
    saveGame,
    loadGame,
    listSaves,
    deleteSave,
    newGame,
    formatTime,
  } = useGameStore()

  const { showSuccess, showError, showInfo } = useUIStore()

  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [loadModalOpen, setLoadModalOpen] = useState(false)
  const [achievementsModalOpen, setAchievementsModalOpen] = useState(false)
  const [endingsModalOpen, setEndingsModalOpen] = useState(false)
  const [saves, setSaves] = useState<SaveInfo[]>([])
  const [loading, setLoading] = useState(false)

  // 打开保存对话框
  const handleOpenSave = async () => {
    setLoading(true)
    try {
      const saveList = await listSaves()
      setSaves(saveList)
      setSaveModalOpen(true)
    } catch (error) {
      showError('获取存档列表失败')
    }
    setLoading(false)
  }

  // 保存游戏
  const handleSave = async (saveId?: string) => {
    setLoading(true)
    try {
      const id = await saveGame(saveId)
      showSuccess(`游戏已保存: ${id}`)
      setSaveModalOpen(false)
    } catch (error) {
      showError('保存失败')
    }
    setLoading(false)
  }

  // 打开加载对话框
  const handleOpenLoad = async () => {
    setLoading(true)
    try {
      const saveList = await listSaves()
      setSaves(saveList)
      setLoadModalOpen(true)
    } catch (error) {
      showError('获取存档列表失败')
    }
    setLoading(false)
  }

  // 加载游戏
  const handleLoad = async (saveId: string) => {
    setLoading(true)
    try {
      await loadGame(saveId)
      showSuccess('游戏已加载')
      setLoadModalOpen(false)
    } catch (error) {
      showError('加载失败')
    }
    setLoading(false)
  }

  // 删除存档
  const handleDeleteSave = async (saveId: string) => {
    try {
      await deleteSave(saveId)
      setSaves(saves.filter((s) => s.id !== saveId))
      showSuccess('存档已删除')
    } catch (error) {
      showError('删除失败')
    }
  }

  // 新游戏
  const handleNewGame = () => {
    newGame()
    showInfo('返回到背景选择')
  }

  const isEnded = gameStatus === 'ended'

  return (
    <div className="panel control-panel">
      <Title level={4} className="panel-title">控制</Title>

      {/* 存档控制 */}
      <Space direction="vertical" style={{ width: '100%' }} size={8}>
        <Button block onClick={handleOpenSave} disabled={isEnded}>
          保存
        </Button>
        <Button block onClick={handleOpenLoad}>
          读取
        </Button>
      </Space>

      <Divider style={{ margin: '12px 0' }} />

      {/* 查看信息 */}
      <Space direction="vertical" style={{ width: '100%' }} size={8}>
        <Button block onClick={() => setAchievementsModalOpen(true)}>
          成就
        </Button>
        <Button block onClick={() => setEndingsModalOpen(true)}>
          结局
        </Button>
      </Space>

      <Divider style={{ margin: '12px 0' }} />

      {/* 新游戏 */}
      <Popconfirm
        title="开始新游戏？"
        description="未保存的进度将丢失"
        onConfirm={handleNewGame}
        okText="确定"
        cancelText="取消"
      >
        <Button block danger>
          重新开始
        </Button>
      </Popconfirm>

      {/* 保存对话框 */}
      <Modal
        title="保存游戏"
        open={saveModalOpen}
        onCancel={() => setSaveModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setSaveModalOpen(false)}>
            取消
          </Button>,
          <Button
            key="new"
            type="primary"
            loading={loading}
            onClick={() => handleSave()}
          >
            创建新存档
          </Button>,
        ]}
      >
        <List
          dataSource={saves}
          loading={loading}
          locale={{ emptyText: '暂无存档' }}
          renderItem={(save) => (
            <List.Item
              actions={[
                <Button
                  key="overwrite"
                  size="small"
                  onClick={() => handleSave(save.id)}
                >
                  覆盖
                </Button>,
              ]}
            >
              <List.Item.Meta
                title={save.name}
                description={
                  <Space direction="vertical" size={0}>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {new Date(save.timestamp).toLocaleString()}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      游戏时间: {formatTime(save.currentTime)}
                    </Text>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      </Modal>

      {/* 加载对话框 */}
      <Modal
        title="加载游戏"
        open={loadModalOpen}
        onCancel={() => setLoadModalOpen(false)}
        footer={null}
      >
        <List
          dataSource={saves}
          loading={loading}
          locale={{ emptyText: '暂无存档' }}
          renderItem={(save) => (
            <List.Item
              actions={[
                <Button
                  key="load"
                  type="primary"
                  size="small"
                  onClick={() => handleLoad(save.id)}
                >
                  加载
                </Button>,
                <Popconfirm
                  key="delete"
                  title="确定删除此存档？"
                  onConfirm={() => handleDeleteSave(save.id)}
                  okText="确定"
                  cancelText="取消"
                >
                  <Button size="small" danger>
                    删除
                  </Button>
                </Popconfirm>,
              ]}
            >
              <List.Item.Meta
                title={save.name}
                description={
                  <Space direction="vertical" size={0}>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {new Date(save.timestamp).toLocaleString()}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      游戏时间: {formatTime(save.currentTime)}
                    </Text>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      </Modal>

      {/* 成就对话框 */}
      <Modal
        title="已解锁成就"
        open={achievementsModalOpen}
        onCancel={() => setAchievementsModalOpen(false)}
        footer={null}
      >
        <AchievementsList />
      </Modal>

      {/* 结局对话框 */}
      <Modal
        title="已触发结局"
        open={endingsModalOpen}
        onCancel={() => setEndingsModalOpen(false)}
        footer={null}
      >
        <EndingsList />
      </Modal>
    </div>
  )
}

/**
 * 成就列表组件
 */
function AchievementsList() {
  const { getUnlockedAchievements, currentBackground } = useGameStore()

  const unlocked = getUnlockedAchievements()
  const total = currentBackground?.achievements.length || 0

  return (
    <div>
      <Text type="secondary" style={{ marginBottom: 12, display: 'block', fontSize: 12 }}>
        已解锁 {unlocked.length} / {total}
      </Text>
      <List
        dataSource={unlocked}
        locale={{ emptyText: '暂无解锁成就' }}
        size="small"
        renderItem={(ach) => (
          <List.Item extra={<Text type="secondary" style={{ fontSize: 12 }}>+{ach.points}</Text>}>
            <List.Item.Meta
              title={<span style={{ fontSize: 14 }}>{ach.name}</span>}
              description={<span style={{ fontSize: 12 }}>{ach.description}</span>}
            />
          </List.Item>
        )}
      />
    </div>
  )
}

/**
 * 结局列表组件
 */
function EndingsList() {
  const { getTriggeredEndings, currentBackground } = useGameStore()

  const triggered = getTriggeredEndings()
  const total = currentBackground?.endings.length || 0

  return (
    <div>
      <Text type="secondary" style={{ marginBottom: 12, display: 'block', fontSize: 12 }}>
        已触发 {triggered.length} / {total}
      </Text>
      <List
        dataSource={triggered}
        locale={{ emptyText: '暂无触发结局' }}
        size="small"
        renderItem={(ending) => (
          <List.Item>
            <List.Item.Meta
              title={<span style={{ fontSize: 14 }}>{ending.name}</span>}
              description={<span style={{ fontSize: 12 }}>{ending.description}</span>}
            />
          </List.Item>
        )}
      />
    </div>
  )
}
