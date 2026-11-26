import { create } from 'zustand'

type ToastType = 'success' | 'error' | 'info'

interface Toast {
  id: string
  type: ToastType
  message: string
}

interface ToastState {
  toasts: Toast[]
  success: (msg: string) => void
  error: (msg: string) => void
  info: (msg: string) => void
  dismiss: (id: string) => void
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  success: (message) => add(set, 'success', message),
  error: (message) => add(set, 'error', message),
  info: (message) => add(set, 'info', message),
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

function add(set: any, type: ToastType, message: string) {
  const id = Math.random().toString(36).slice(2)
  set((s: ToastState) => ({ toasts: [...s.toasts.slice(-2), { id, type, message }] }))
  setTimeout(() => useToastStore.getState().dismiss(id), 4000)
}
