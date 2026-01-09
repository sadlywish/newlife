/**
 * UI 状态管理
 * 管理消息提示、对话框、主题等 UI 相关状态
 */

import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

/**
 * 消息类型
 */
export type MessageType = 'success' | 'error' | 'info' | 'warning'

/**
 * 消息对象
 */
export interface Message {
  id: string
  type: MessageType
  content: string
  duration?: number
  timestamp: number
}

/**
 * 对话框类型
 */
export type DialogType = 'confirm' | 'characterCreation' | 'saveLoad' | 'settings' | 'achievements' | 'endings'

/**
 * 对话框状态
 */
export interface DialogState {
  type: DialogType
  open: boolean
  data?: any
  onConfirm?: (data?: any) => void
  onCancel?: () => void
}

/**
 * UI Store 状态接口
 */
interface UIState {
  // 初始化状态
  initialized: boolean

  // 消息列表
  messages: Message[]

  // 对话框状态
  dialog: DialogState | null

  // 主题
  theme: 'light' | 'dark'

  // 侧边栏状态
  sidebarCollapsed: boolean

  // 全屏模式
  fullscreen: boolean

  // 音频设置
  soundEnabled: boolean
  musicEnabled: boolean
  volume: number
}

/**
 * UI Store Actions 接口
 */
interface UIActions {
  // 初始化
  setInitialized: (value: boolean) => void

  // 消息管理
  addMessage: (type: MessageType, content: string, duration?: number) => void
  removeMessage: (id: string) => void
  clearMessages: () => void

  // 便捷消息方法
  showSuccess: (content: string) => void
  showError: (content: string) => void
  showInfo: (content: string) => void
  showWarning: (content: string) => void

  // 对话框管理
  openDialog: (type: DialogType, data?: any, onConfirm?: (data?: any) => void, onCancel?: () => void) => void
  closeDialog: () => void
  confirmDialog: (data?: any) => void
  cancelDialog: () => void

  // 便捷对话框方法
  showConfirm: (title: string, message: string, onConfirm: () => void, onCancel?: () => void) => void
  showCharacterCreation: (onConfirm: (config: any) => void) => void
  showSaveLoad: (mode: 'save' | 'load') => void
  showSettings: () => void
  showAchievements: () => void
  showEndings: () => void

  // 主题管理
  setTheme: (theme: 'light' | 'dark') => void
  toggleTheme: () => void

  // 布局管理
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  toggleFullscreen: () => void

  // 音频管理
  setSoundEnabled: (enabled: boolean) => void
  setMusicEnabled: (enabled: boolean) => void
  setVolume: (volume: number) => void
}

/**
 * 生成唯一 ID
 */
const generateId = () => `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

/**
 * UI 状态 Store
 */
export const useUIStore = create<UIState & UIActions>()(
  immer((set, get) => ({
    // 初始状态
    initialized: false,
    messages: [],
    dialog: null,
    theme: 'light',
    sidebarCollapsed: false,
    fullscreen: false,
    soundEnabled: true,
    musicEnabled: true,
    volume: 0.7,

    // ==================== 初始化 ====================

    setInitialized: (value: boolean) => {
      set((state) => {
        state.initialized = value
      })
    },

    // ==================== 消息管理 ====================

    addMessage: (type: MessageType, content: string, duration = 3000) => {
      const id = generateId()
      const message: Message = {
        id,
        type,
        content,
        duration,
        timestamp: Date.now(),
      }

      set((state) => {
        state.messages.push(message)
      })

      // 自动移除消息
      if (duration > 0) {
        setTimeout(() => {
          get().removeMessage(id)
        }, duration)
      }
    },

    removeMessage: (id: string) => {
      set((state) => {
        state.messages = state.messages.filter((m) => m.id !== id)
      })
    },

    clearMessages: () => {
      set((state) => {
        state.messages = []
      })
    },

    // 便捷消息方法
    showSuccess: (content: string) => {
      get().addMessage('success', content)
    },

    showError: (content: string) => {
      get().addMessage('error', content, 5000)
    },

    showInfo: (content: string) => {
      get().addMessage('info', content)
    },

    showWarning: (content: string) => {
      get().addMessage('warning', content, 4000)
    },

    // ==================== 对话框管理 ====================

    openDialog: (type: DialogType, data?: any, onConfirm?: (data?: any) => void, onCancel?: () => void) => {
      set((state) => {
        state.dialog = {
          type,
          open: true,
          data,
          onConfirm,
          onCancel,
        }
      })
    },

    closeDialog: () => {
      set((state) => {
        if (state.dialog) {
          state.dialog.open = false
        }
      })
      // 延迟清除对话框状态，让关闭动画完成
      setTimeout(() => {
        set((state) => {
          state.dialog = null
        })
      }, 300)
    },

    confirmDialog: (data?: any) => {
      const { dialog } = get()
      if (dialog?.onConfirm) {
        dialog.onConfirm(data)
      }
      get().closeDialog()
    },

    cancelDialog: () => {
      const { dialog } = get()
      if (dialog?.onCancel) {
        dialog.onCancel()
      }
      get().closeDialog()
    },

    // 便捷对话框方法
    showConfirm: (title: string, message: string, onConfirm: () => void, onCancel?: () => void) => {
      get().openDialog(
        'confirm',
        { title, message },
        onConfirm,
        onCancel
      )
    },

    showCharacterCreation: (onConfirm: (config: any) => void) => {
      get().openDialog('characterCreation', null, onConfirm)
    },

    showSaveLoad: (mode: 'save' | 'load') => {
      get().openDialog('saveLoad', { mode })
    },

    showSettings: () => {
      get().openDialog('settings')
    },

    showAchievements: () => {
      get().openDialog('achievements')
    },

    showEndings: () => {
      get().openDialog('endings')
    },

    // ==================== 主题管理 ====================

    setTheme: (theme: 'light' | 'dark') => {
      set((state) => {
        state.theme = theme
      })
      // 更新 document class
      document.documentElement.classList.remove('light', 'dark')
      document.documentElement.classList.add(theme)
    },

    toggleTheme: () => {
      const { theme } = get()
      get().setTheme(theme === 'light' ? 'dark' : 'light')
    },

    // ==================== 布局管理 ====================

    toggleSidebar: () => {
      set((state) => {
        state.sidebarCollapsed = !state.sidebarCollapsed
      })
    },

    setSidebarCollapsed: (collapsed: boolean) => {
      set((state) => {
        state.sidebarCollapsed = collapsed
      })
    },

    toggleFullscreen: () => {
      const { fullscreen } = get()
      if (!fullscreen) {
        document.documentElement.requestFullscreen?.()
      } else {
        document.exitFullscreen?.()
      }
      set((state) => {
        state.fullscreen = !state.fullscreen
      })
    },

    // ==================== 音频管理 ====================

    setSoundEnabled: (enabled: boolean) => {
      set((state) => {
        state.soundEnabled = enabled
      })
    },

    setMusicEnabled: (enabled: boolean) => {
      set((state) => {
        state.musicEnabled = enabled
      })
    },

    setVolume: (volume: number) => {
      set((state) => {
        state.volume = Math.max(0, Math.min(1, volume))
      })
    },
  }))
)
