import React from 'react'

type Status =
  | 'SUBMITTED' | 'SHORTLISTED' | 'INTERVIEW' | 'OFFERED' | 'REJECTED' | 'WITHDRAWN' | 'CANCELLED'
  | 'ACTIVE' | 'CLOSED' | 'PENDING' | 'SUSPENDED' | 'REJECTED_USER'

const colorMap: Record<string, { bg: string; color: string; label: string }> = {
  SUBMITTED:    { bg: 'var(--color-info-light)',    color: 'var(--color-info)',    label: 'Submitted' },
  SHORTLISTED:  { bg: 'var(--color-purple-light)',  color: 'var(--color-purple)',  label: 'Shortlisted' },
  INTERVIEW:    { bg: 'var(--color-warning-light)', color: 'var(--color-warning)', label: 'Interview' },
  OFFERED:      { bg: 'var(--color-success-light)', color: 'var(--color-success)', label: 'Offered' },
  REJECTED:     { bg: 'var(--color-danger-light)',  color: 'var(--color-danger)',  label: 'Rejected' },
  WITHDRAWN:    { bg: '#F3F4F6', color: 'var(--color-muted)', label: 'Withdrawn' },
  CANCELLED:    { bg: '#F3F4F6', color: 'var(--color-muted)', label: 'Cancelled' },
  ACTIVE:       { bg: 'var(--color-success-light)', color: 'var(--color-success)', label: 'Active' },
  CLOSED:       { bg: '#F3F4F6', color: 'var(--color-muted)', label: 'Closed' },
  PENDING:      { bg: 'var(--color-warning-light)', color: 'var(--color-warning)', label: 'Pending Approval' },
  SUSPENDED:    { bg: 'var(--color-danger-light)',  color: 'var(--color-danger)',  label: 'Suspended' },
}

interface Props {
  status: string
  style?: React.CSSProperties
}

export function StatusBadge({ status, style }: Props) {
  const cfg = colorMap[status] ?? { bg: '#F3F4F6', color: 'var(--color-muted)', label: status }
  return (
    <span style={{
      display: 'inline-block',
      background: cfg.bg,
      color: cfg.color,
      borderRadius: 'var(--radius-full)',
      fontSize: 12,
      fontWeight: 500,
      padding: '3px 10px',
      ...style,
    }}>
      {cfg.label}
    </span>
  )
}
