/**
 * 状态面板组件
 * 显示角色属性、标签和统计信息
 */

import { Progress, Tag, Typography, Divider, Tooltip } from 'antd'
import { useGameStore } from '../stores/gameStore'

const { Title, Text } = Typography

export default function StatusPanel() {
  const { currentBackground, runtimeState, getSession } = useGameStore()

  if (!currentBackground || !runtimeState) {
    return null
  }

  const session = getSession()
  const { entitySchema } = currentBackground

  // 获取属性值和定义
  const getAttributeDisplay = () => {
    return entitySchema.attributes.map((attrDef) => {
      const value = runtimeState.entity.attributes.get(attrDef.id) ?? attrDef.defaultValue
      const percent =
        attrDef.maxValue !== null
          ? Math.round((value / attrDef.maxValue) * 100)
          : null

      // 根据警告阈值确定颜色
      let color = '#1890ff'
      if (attrDef.warningThreshold !== undefined && value <= attrDef.warningThreshold) {
        color = '#ff4d4f'
      } else if (percent !== null && percent < 30) {
        color = '#faad14'
      }

      return {
        ...attrDef,
        value,
        percent,
        color,
      }
    })
  }

  // 获取标签值和定义
  const getTagsDisplay = () => {
    return entitySchema.tags.map((tagDef) => {
      const value = runtimeState.entity.tags.get(tagDef.id)
      let displayValue = value

      // 如果有 valueLabels，转换显示值
      if (tagDef.valueLabels && typeof value === 'string') {
        displayValue = tagDef.valueLabels[value] || value
      }

      return {
        ...tagDef,
        value,
        displayValue,
      }
    })
  }

  const attributes = getAttributeDisplay()
  const tags = getTagsDisplay()

  // 按类别分组标签
  const tagsByCategory = tags.reduce((acc, tag) => {
    const category = tag.category || '其他'
    if (!acc[category]) {
      acc[category] = []
    }
    acc[category].push(tag)
    return acc
  }, {} as Record<string, typeof tags>)

  return (
    <div className="panel status-panel">
      <Title level={4} className="panel-title">角色状态</Title>

      {/* 属性部分 */}
      <div className="status-section">
        <div className="status-section-title">属性</div>
        {attributes
          .filter((attr) => attr.displayMode !== 'hidden')
          .map((attr) => (
            <div key={attr.id} style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <Tooltip title={attr.description}>
                  <Text>{attr.name}</Text>
                </Tooltip>
                <Text strong>
                  {attr.displayMode === 'number'
                    ? attr.value
                    : attr.percent !== null
                    ? `${attr.value}/${attr.maxValue}`
                    : attr.value}
                </Text>
              </div>
              {attr.displayMode === 'bar' && attr.percent !== null && (
                <Progress
                  percent={attr.percent}
                  showInfo={false}
                  strokeColor={attr.color}
                  size="small"
                />
              )}
            </div>
          ))}
      </div>

      <Divider style={{ margin: '12px 0' }} />

      {/* 标签部分 */}
      <div className="status-section">
        <div className="status-section-title">标签</div>
        {Object.entries(tagsByCategory).map(([category, categoryTags]) => (
          <div key={category} style={{ marginBottom: 12 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {category}
            </Text>
            <div style={{ marginTop: 4 }}>
              {categoryTags.map((tag) => {
                if (!tag.value) return null

                if (Array.isArray(tag.value)) {
                  // 多值标签
                  return tag.value.map((v, i) => (
                    <Tag key={`${tag.id}-${i}`} color="blue">
                      {tag.valueLabels?.[v] || v}
                    </Tag>
                  ))
                } else {
                  // 单值标签
                  return (
                    <Tag key={tag.id} color="blue">
                      {tag.name}: {tag.displayValue}
                    </Tag>
                  )
                }
              })}
            </div>
          </div>
        ))}
      </div>

      <Divider style={{ margin: '12px 0' }} />

      {/* 统计信息 */}
      <div className="status-section">
        <div className="status-section-title">统计</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Text type="secondary">
            已触发事件: {session?.eventsTriggered || 0}
          </Text>
          <Text type="secondary">
            已解锁成就: {session?.achievementsUnlocked || 0}
          </Text>
          <Text type="secondary">
            游戏时长: {formatPlayTime(session?.playTime || 0)}
          </Text>
        </div>
      </div>

      {/* 死亡状态显示 */}
      {runtimeState.metadata.deathReason && (
        <>
          <Divider style={{ margin: '12px 0' }} />
          <div className="status-section">
            <Tag color="red" style={{ padding: '4px 8px' }}>
              {runtimeState.metadata.deathReason}
            </Tag>
          </div>
        </>
      )}
    </div>
  )
}

/**
 * 格式化游戏时长
 */
function formatPlayTime(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)

  if (hours > 0) {
    return `${hours}小时${minutes % 60}分钟`
  } else if (minutes > 0) {
    return `${minutes}分钟`
  } else {
    return `${seconds}秒`
  }
}
