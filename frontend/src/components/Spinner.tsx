interface Props {
  message?: string
}

export function Spinner({ message }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: 40 }}>
      <div style={{
        width: 36, height: 36,
        border: '3px solid var(--color-border)',
        borderTopColor: 'var(--color-primary)',
        borderRadius: '50%',
        animation: 'spin 0.6s linear infinite',
      }} />
      {message && <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)' }}>{message}</p>}
    </div>
  )
}
