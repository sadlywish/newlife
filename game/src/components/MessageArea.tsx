/**
 * 消息提示区域组件
 * 显示成功、错误、警告、信息等消息
 */

import { useEffect } from 'react'
import { message } from 'antd'
import { useUIStore } from '../stores/uiStore'

export default function MessageArea() {
  const { messages, removeMessage } = useUIStore()
  const [messageApi, contextHolder] = message.useMessage()

  // 监听消息变化
  useEffect(() => {
    messages.forEach((msg) => {
      // 检查消息是否已经显示过
      const key = msg.id

      const config = {
        key,
        content: msg.content,
        duration: (msg.duration || 3000) / 1000,
        onClose: () => removeMessage(msg.id),
      }

      switch (msg.type) {
        case 'success':
          messageApi.success(config)
          break
        case 'error':
          messageApi.error(config)
          break
        case 'warning':
          messageApi.warning(config)
          break
        case 'info':
        default:
          messageApi.info(config)
          break
      }
    })
  }, [messages, messageApi, removeMessage])

  return <>{contextHolder}</>
}
