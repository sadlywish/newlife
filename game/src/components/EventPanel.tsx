/**
 * 事件面板组件
 * 显示当前事件内容和选项
 */

import { Button, Typography, Card, Empty, Space, Tag, Alert } from 'antd'
import { useGameStore } from '../stores/gameStore'
import type { EffectResult } from '@game-types/index'

const { Title, Paragraph, Text } = Typography

export default function EventPanel() {
  const {
    currentEvent,
    selectedChoiceResult,
    gameStatus,
    runtimeState,
    currentBackground,
    getEventChoices,
    isChoiceEnabled,
    executeChoice,
    continueAfterEvent,
  } = useGameStore()

  // 构建属性/标签名称映射
  const attributeNames = new Map<string, string>()
  const tagNames = new Map<string, string>()

  if (currentBackground) {
    currentBackground.entitySchema.attributes.forEach(attr => {
      attributeNames.set(attr.id, attr.name)
    })
    currentBackground.entitySchema.tags.forEach(tag => {
      tagNames.set(tag.id, tag.name)
    })
  }


  /**
   * 格式化单个效果结果为友好的描述
   */
  const formatEffectResult = (effect: EffectResult): { text: string; isPositive: boolean } => {
    // 如果效果有自定义消息，优先使用
    if (effect.message) {
      return { text: effect.message, isPositive: effect.success }
    }

    const parts: string[] = []
    let isPositive = effect.success

    // 处理属性变化
    if (effect.changes?.attributes) {
      for (const [attrId, change] of Object.entries(effect.changes.attributes)) {
        const attrName = attributeNames.get(attrId) || attrId
        const sign = change >= 0 ? '+' : ''
        parts.push(`${attrName} ${sign}${change}`)
        // 如果是负面变化（健康下降、压力增加等），标记为非正面
        if (change < 0 && ['health', 'happiness', 'wealth', 'intelligence', 'charisma', 'strength'].includes(attrId)) {
          isPositive = false
        } else if (change > 0 && ['stress', 'trauma'].includes(attrId)) {
          isPositive = false
        }
      }
    }

    // 处理标签变化
    if (effect.changes?.tags) {
      for (const [tagId, value] of Object.entries(effect.changes.tags)) {
        const tagName = tagNames.get(tagId) || tagId
        if (typeof value === 'string') {
          parts.push(`${tagName}: ${value}`)
        } else if (Array.isArray(value)) {
          parts.push(`${tagName}: ${value.join(', ')}`)
        }
      }
    }

    // 处理资源变化
    if (effect.changes?.resources) {
      for (const [resourceId, value] of Object.entries(effect.changes.resources)) {
        parts.push(`${resourceId}: ${JSON.stringify(value)}`)
      }
    }

    // 根据效果类型生成描述
    if (parts.length === 0) {
      switch (effect.effectType) {
        case 'modifyAttribute':
          return { text: '属性已更新', isPositive }
        case 'modifyTag':
          return { text: '标签已更新', isPositive }
        case 'unlock':
          return { text: '解锁内容', isPositive: true }
        case 'timeJump':
          return { text: '时间跳跃', isPositive: true }
        case 'activatePack':
          return { text: '激活事件包', isPositive: true }
        case 'deactivatePack':
          return { text: '停用事件包', isPositive: true }
        case 'conditional':
          // 条件效果：不显示技术细节，返回 null 表示跳过
          return { text: '', isPositive: true }
        case 'random':
          // 随机效果：不显示技术细节
          return { text: '', isPositive: true }
        default:
          return { text: `效果: ${effect.effectType}`, isPositive }
      }
    }

    return { text: parts.join(', '), isPositive }
  }

  // 游戏已结束
  if (gameStatus === 'ended') {
    return (
      <div className="panel event-panel">
        <div className="event-content" style={{ textAlign: 'center', paddingTop: 48 }}>
          <Title level={3}>游戏结束</Title>
          {runtimeState?.metadata.deathReason ? (
            <Alert
              type="error"
              message="死亡"
              description={runtimeState.metadata.deathReason}
              style={{ marginBottom: 24 }}
            />
          ) : (
            <Paragraph>你的人生旅程已经结束。</Paragraph>
          )}
          <Paragraph type="secondary">
            你可以查看成就和结局，或开始新的游戏。
          </Paragraph>
        </div>
      </div>
    )
  }

  // 没有当前事件
  if (!currentEvent) {
    return (
      <div className="panel event-panel">
        <div className="event-content">
          <Empty
            description="暂无事件"
            style={{ marginTop: 48 }}
          >
            <Paragraph type="secondary">
              点击"推进时间"按钮来继续你的人生旅程
            </Paragraph>
          </Empty>
        </div>
      </div>
    )
  }

  // 已选择选项，显示结果
  if (selectedChoiceResult) {
    return (
      <div className="panel event-panel">
        <div className="event-content">
          <Title level={4} className="event-title">
            {currentEvent.content.title}
          </Title>

          <Card className="choice-result-card">
            <Paragraph style={{ color: 'var(--text-secondary)', margin: 0 }}>
              <Text strong style={{ color: 'var(--text-primary)' }}>你的选择: </Text>
              {selectedChoiceResult.choiceText || '继续'}
            </Paragraph>
          </Card>

          {/* 效果结果 */}
          {selectedChoiceResult.effectResults.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>效果</Text>
              <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selectedChoiceResult.effectResults.map((effect, index) => {
                  const formatted = formatEffectResult(effect)
                  // 跳过空文本的效果（如条件效果、随机效果的包装器）
                  if (!formatted.text) {
                    return null
                  }
                  const isPositive = formatted.isPositive

                  return (
                    <Tag
                      key={index}
                      color={isPositive ? 'green' : 'red'}
                      style={{ margin: 0, fontSize: 12 }}
                    >
                      {formatted.text}
                    </Tag>
                  )
                })}
              </div>
            </div>
          )}

          <Button
            type="primary"
            size="large"
            block
            onClick={() => {
              continueAfterEvent()
            }}
          >
            继续
          </Button>
        </div>
      </div>
    )
  }

  // 显示事件内容和选项
  const choices = getEventChoices(currentEvent.eventId)

  const handleChoiceClick = (choiceId: string) => {
    executeChoice(choiceId)
  }

  const handleDefaultChoice = () => {
    executeChoice()
  }

  return (
    <div className="panel event-panel">
      <div className="event-content">
        {/* 事件类别标签 */}
        <Space style={{ marginBottom: 8 }}>
          <Tag color={getCategoryColor(currentEvent.category)}>
            {getCategoryLabel(currentEvent.category)}
          </Tag>
          {currentEvent.priority > 5 && <Tag color="gold">重要</Tag>}
        </Space>

        {/* 事件标题 */}
        <Title level={4} className="event-title">
          {currentEvent.content.title}
        </Title>

        {/* 事件描述 */}
        <Paragraph className="event-description">
          {currentEvent.content.description}
        </Paragraph>

        {/* 事件选项 */}
        <div className="event-choices">
          {choices.length > 0 ? (
            choices.map((choice) => {
              const enabled = isChoiceEnabled(choice)
              return (
                <Button
                  key={choice.choiceId}
                  className="choice-button"
                  size="large"
                  block
                  disabled={!enabled}
                  onClick={() => handleChoiceClick(choice.choiceId)}
                >
                  <div style={{ textAlign: 'left' }}>
                    <div>{choice.text}</div>
                    {choice.description && (
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {choice.description}
                      </Text>
                    )}
                  </div>
                </Button>
              )
            })
          ) : (
            // 没有选项时显示继续按钮
            <Button
              type="primary"
              size="large"
              block
              onClick={handleDefaultChoice}
            >
              继续
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * 获取事件类别颜色
 */
function getCategoryColor(category: string): string {
  switch (category) {
    case 'main':
      return 'blue'
    case 'side':
      return 'green'
    case 'random':
      return 'orange'
    case 'milestone':
      return 'purple'
    default:
      return 'default'
  }
}

/**
 * 获取事件类别标签
 */
function getCategoryLabel(category: string): string {
  switch (category) {
    case 'main':
      return '主线'
    case 'side':
      return '支线'
    case 'random':
      return '随机'
    case 'milestone':
      return '里程碑'
    default:
      return category
  }
}
