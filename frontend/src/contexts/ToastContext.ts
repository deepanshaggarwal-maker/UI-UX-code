import { createContext } from 'react'

export interface Toast {
  id: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
}

export interface ToastContextType {
  toasts: Toast[]
  showToast: (message: string, type: Toast['type']) => void
  dismissToast: (id: string) => void
}

export const ToastContext = createContext<ToastContextType | undefined>(undefined)
