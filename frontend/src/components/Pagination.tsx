import React from 'react'

interface Props {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, totalPages, onPageChange }: Props) {
  if (totalPages <= 1) return null
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', padding: '16px 0' }}>
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page === 0}
        style={btnStyle(page === 0)}
      >
        ← Prev
      </button>
      <span style={{ fontSize: 'var(--font-sm)', color: 'var(--color-muted)' }}>
        Page {page + 1} of {totalPages}
      </span>
      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page === totalPages - 1}
        style={btnStyle(page === totalPages - 1)}
      >
        Next →
      </button>
    </div>
  )
}

function btnStyle(disabled: boolean): React.CSSProperties {
  return {
    padding: '8px 16px',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-md)',
    background: 'var(--color-surface)',
    color: disabled ? 'var(--color-muted)' : 'var(--color-text)',
    cursor: disabled ? 'default' : 'pointer',
    fontSize: 'var(--font-sm)',
  }
}
