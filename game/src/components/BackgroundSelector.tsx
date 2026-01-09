/**
 * 背景选择器组件
 * 用于选择游戏背景和事件包
 */

import { useState } from 'react'
import {
  Card,
  Row,
  Col,
  Typography,
  Button,
  Checkbox,
  Space,
  Tag,
  Modal,
  Form,
  Input,
  Slider,
  Divider,
} from 'antd'
import { PlayCircleOutlined, UserOutlined } from '@ant-design/icons'
import { useGameStore, CharacterConfig } from '../stores/gameStore'
import { useUIStore } from '../stores/uiStore'
import type { BackgroundDefinition } from '@game-types/index'

const { Title, Paragraph, Text } = Typography

export default function BackgroundSelector() {
  const { gameConfig, initGame, loading } = useGameStore()
  const { showError, showSuccess } = useUIStore()

  const [selectedBackground, setSelectedBackground] = useState<BackgroundDefinition | null>(null)
  const [selectedPacks, setSelectedPacks] = useState<string[]>([])
  const [characterModalOpen, setCharacterModalOpen] = useState(false)
  const [form] = Form.useForm()

  if (!gameConfig) {
    return null
  }

  // 选择背景
  const handleSelectBackground = (bg: BackgroundDefinition) => {
    setSelectedBackground(bg)
    // 默认选中所有可用卡包
    setSelectedPacks(bg.availablePacks)
  }

  // 切换卡包选择
  const handleTogglePack = (packId: string, checked: boolean) => {
    if (checked) {
      setSelectedPacks([...selectedPacks, packId])
    } else {
      setSelectedPacks(selectedPacks.filter((id) => id !== packId))
    }
  }

  // 开始游戏（打开角色创建对话框）
  const handleStartGame = () => {
    if (!selectedBackground) {
      showError('请先选择一个背景')
      return
    }

    if (selectedPacks.length === 0) {
      showError('请至少选择一个事件包')
      return
    }

    // 设置表单默认值
    form.setFieldsValue({
      name: '',
      ...getDefaultAttributes(selectedBackground),
    })

    setCharacterModalOpen(true)
  }

  // 确认创建角色并开始游戏
  const handleConfirmCharacter = async () => {
    try {
      const values = await form.validateFields()

      const characterConfig: CharacterConfig = {
        name: values.name || undefined,
        attributes: {},
        tags: {},
      }

      // 收集属性值
      selectedBackground?.entitySchema.attributes.forEach((attr) => {
        if (values[`attr_${attr.id}`] !== undefined) {
          characterConfig.attributes![attr.id] = values[`attr_${attr.id}`]
        }
      })

      // 收集标签值
      selectedBackground?.entitySchema.tags.forEach((tag) => {
        if (values[`tag_${tag.id}`] !== undefined) {
          characterConfig.tags![tag.id] = values[`tag_${tag.id}`]
        }
      })

      await initGame(selectedBackground!.backgroundId, characterConfig, selectedPacks)
      showSuccess('游戏开始！')
      setCharacterModalOpen(false)
    } catch (error) {
      if (error instanceof Error) {
        showError(error.message)
      }
    }
  }

  // 快速开始（使用默认配置）
  const handleQuickStart = async () => {
    if (!selectedBackground) {
      showError('请先选择一个背景')
      return
    }

    try {
      await initGame(selectedBackground.backgroundId, undefined, selectedPacks)
      showSuccess('游戏开始！')
    } catch (error) {
      if (error instanceof Error) {
        showError(error.message)
      }
    }
  }

  return (
    <div className="background-selector">
      <div className="background-selector-title">
        <Title>人生模拟器</Title>
        <Paragraph>选择你想要体验的人生</Paragraph>
      </div>

      {/* 背景选择 */}
      <Row gutter={[16, 16]}>
        {gameConfig.backgrounds.map((bg) => (
          <Col key={bg.backgroundId} xs={24} sm={12} lg={8}>
            <Card
              hoverable
              className={`background-card ${
                selectedBackground?.backgroundId === bg.backgroundId ? 'selected' : ''
              }`}
              onClick={() => handleSelectBackground(bg)}
            >
              <Title level={4}>{bg.name}</Title>
              <Paragraph type="secondary">{bg.description}</Paragraph>
              <Space>
                <Tag color="blue">{bg.availablePacks.length} 个事件包</Tag>
                <Tag color="green">{bg.endings.length} 个结局</Tag>
                <Tag color="gold">{bg.achievements.length} 个成就</Tag>
              </Space>
            </Card>
          </Col>
        ))}
      </Row>

      {/* 选中背景后显示详情 */}
      {selectedBackground && (
        <Card style={{ marginTop: 24 }}>
          <Title level={4}>{selectedBackground.name}</Title>
          <Paragraph>{selectedBackground.description}</Paragraph>

          <Divider />

          {/* 事件包选择 */}
          <div style={{ marginBottom: 16 }}>
            <Text strong>选择事件包：</Text>
            <div style={{ marginTop: 8 }}>
              {selectedBackground.availablePacks.map((packId) => (
                <Checkbox
                  key={packId}
                  checked={selectedPacks.includes(packId)}
                  onChange={(e) => handleTogglePack(packId, e.target.checked)}
                  style={{ marginRight: 16, marginBottom: 8 }}
                >
                  {packId}
                </Checkbox>
              ))}
            </div>
          </div>

          <Divider />

          {/* 开始游戏按钮 */}
          <Space>
            <Button
              type="primary"
              size="large"
              icon={<UserOutlined />}
              onClick={handleStartGame}
              loading={loading}
            >
              创建角色
            </Button>
            <Button
              size="large"
              icon={<PlayCircleOutlined />}
              onClick={handleQuickStart}
              loading={loading}
            >
              快速开始
            </Button>
          </Space>
        </Card>
      )}

      {/* 角色创建对话框 */}
      <Modal
        title="创建角色"
        open={characterModalOpen}
        onCancel={() => setCharacterModalOpen(false)}
        onOk={handleConfirmCharacter}
        okText="开始游戏"
        cancelText="取消"
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="角色名称"
          >
            <Input placeholder="输入角色名称（可选）" />
          </Form.Item>

          {selectedBackground && (
            <>
              <Divider>初始属性</Divider>
              {selectedBackground.entitySchema.attributes
                .filter((attr) => attr.displayMode !== 'hidden')
                .map((attr) => (
                  <Form.Item
                    key={attr.id}
                    name={`attr_${attr.id}`}
                    label={attr.name}
                    tooltip={attr.description}
                  >
                    <Slider
                      min={attr.minValue ?? 0}
                      max={attr.maxValue ?? 100}
                      marks={{
                        [attr.minValue ?? 0]: attr.minValue ?? 0,
                        [attr.defaultValue]: `默认 (${attr.defaultValue})`,
                        [attr.maxValue ?? 100]: attr.maxValue ?? 100,
                      }}
                    />
                  </Form.Item>
                ))}
            </>
          )}
        </Form>
      </Modal>
    </div>
  )
}

/**
 * 获取默认属性值
 */
function getDefaultAttributes(bg: BackgroundDefinition): Record<string, number> {
  const defaults: Record<string, number> = {}
  bg.entitySchema.attributes.forEach((attr) => {
    defaults[`attr_${attr.id}`] = attr.defaultValue
  })
  return defaults
}
