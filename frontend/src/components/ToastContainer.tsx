import { useToastStore } from '../store/toastStore'

const colorMap = {
  success: 'var(--color-success)',
  error: 'var(--color-danger)',
  info: 'var(--color-info)',
}

export function ToastContainer() {
  const { toasts, dismiss } = useToastStore()
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 2000,
      display: 'flex', flexDirection: 'column', gap: 8,
    }}>
      {toasts.map((t) => (
        <div
          key={t.id}
          onClick={() => dismiss(t.id)}
          style={{
            background: 'var(--color-surface)',
            borderLeft: `4px solid ${colorMap[t.type]}`,
            padding: '12px 20px',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-md)',
            cursor: 'pointer',
            minWidth: 280,
            maxWidth: 400,
            fontSize: 'var(--font-sm)',
            color: 'var(--color-text)',
          }}
        >
          {t.message}
        </div>
      ))}
    </div>
  )
}
