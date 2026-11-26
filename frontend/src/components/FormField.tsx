import React from 'react'

interface Props {
  label: string
  error?: string
  children: React.ReactNode
  required?: boolean
}

export function FormField({ label, error, required, children }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label style={{ fontSize: 'var(--font-sm)', fontWeight: 500, color: 'var(--color-text)' }}>
        {label}{required && <span style={{ color: 'var(--color-danger)', marginLeft: 2 }}>*</span>}
      </label>
      {children}
      {error && (
        <span style={{ fontSize: 'var(--font-sm)', color: 'var(--color-danger)' }} role="alert">
          {error}
        </span>
      )}
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  padding: '10px 14px',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-md)',
  fontSize: 'var(--font-base)',
  outline: 'none',
  width: '100%',
  background: 'var(--color-surface)',
  color: 'var(--color-text)',
}

export const inputStyles = inputStyle
