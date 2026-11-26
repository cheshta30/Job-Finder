import React from 'react'

type Variant = 'primary' | 'ghost' | 'danger' | 'success'
type Size = 'sm' | 'md' | 'lg'

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
}

const styles: Record<string, React.CSSProperties> = {
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    fontWeight: 500,
    border: 'none',
    borderRadius: 'var(--radius-md)',
    cursor: 'pointer',
    transition: 'background 0.15s, opacity 0.15s',
    whiteSpace: 'nowrap',
  },
}

const variantStyles: Record<Variant, React.CSSProperties> = {
  primary: { background: 'var(--color-primary)', color: '#fff' },
  ghost: { background: 'transparent', color: 'var(--color-text)', border: '1px solid var(--color-border)' },
  danger: { background: 'var(--color-danger)', color: '#fff' },
  success: { background: 'var(--color-success)', color: '#fff' },
}

const sizeStyles: Record<Size, React.CSSProperties> = {
  sm: { padding: '6px 12px', fontSize: 'var(--font-sm)' },
  md: { padding: '10px 20px', fontSize: 'var(--font-base)' },
  lg: { padding: '14px 28px', fontSize: 'var(--font-lg)' },
}

export function Button({ variant = 'primary', size = 'md', loading, disabled, children, style, ...rest }: Props) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      style={{
        ...styles.base,
        ...variantStyles[variant],
        ...sizeStyles[size],
        opacity: (disabled || loading) ? 0.6 : 1,
        ...style,
      }}
    >
      {loading && <Spinner size={16} />}
      {children}
    </button>
  )
}

function Spinner({ size = 20 }: { size?: number }) {
  return (
    <span style={{
      display: 'inline-block',
      width: size,
      height: size,
      border: '2px solid rgba(255,255,255,0.3)',
      borderTopColor: '#fff',
      borderRadius: '50%',
      animation: 'spin 0.6s linear infinite',
    }} />
  )
}
