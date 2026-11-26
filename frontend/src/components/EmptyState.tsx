interface Props {
  message: string
  detail?: string
}

export function EmptyState({ message, detail }: Props) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '48px 24px', color: 'var(--color-muted)', textAlign: 'center',
    }}>
      <p style={{ fontSize: 'var(--font-lg)', marginBottom: 8 }}>{message}</p>
      {detail && <p style={{ fontSize: 'var(--font-sm)' }}>{detail}</p>}
    </div>
  )
}
