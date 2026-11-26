interface Issue {
  severity: 'HIGH' | 'MEDIUM' | 'LOW'
  type: string
  description: string
  affectedEntity: string
  suggestedAction: string
}

interface Props {
  issue: Issue
}

const SEVERITY_STYLES: Record<string, { borderColor: string; badgeBg: string; badgeColor: string }> = {
  HIGH:   { borderColor: '#DC2626', badgeBg: '#FEE2E2', badgeColor: '#DC2626' },
  MEDIUM: { borderColor: '#D97706', badgeBg: '#FEF3C7', badgeColor: '#D97706' },
  LOW:    { borderColor: '#9CA3AF', badgeBg: '#F3F4F6', badgeColor: '#6B7280' },
}

export default function AiIssueCard({ issue }: Props) {
  const style = SEVERITY_STYLES[issue.severity] ?? SEVERITY_STYLES.LOW
  return (
    <div style={{
      background: 'var(--color-surface)', border: '1px solid var(--color-border)',
      borderLeft: `4px solid ${style.borderColor}`, borderRadius: 'var(--radius-md)',
      padding: 16,
    }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
        <span style={{ background: style.badgeBg, color: style.badgeColor, fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>
          {issue.severity}
        </span>
        <span style={{ background: '#F3F4F6', color: 'var(--color-muted)', fontSize: 11, fontWeight: 500, padding: '2px 8px', borderRadius: 20 }}>
          {issue.type?.replace(/_/g, ' ')}
        </span>
        {issue.affectedEntity && issue.affectedEntity !== 'system' && (
          <span style={{ fontSize: 11, color: 'var(--color-muted)' }}>{issue.affectedEntity}</span>
        )}
      </div>
      <p style={{ fontSize: 'var(--font-sm)', color: 'var(--color-text)', marginBottom: 6, lineHeight: 1.4 }}>
        {issue.description}
      </p>
      {issue.suggestedAction && (
        <p style={{ fontSize: 12, color: '#059669', background: '#F0FDF4', padding: '6px 10px', borderRadius: 'var(--radius-md)', margin: 0 }}>
          Suggested: {issue.suggestedAction}
        </p>
      )}
    </div>
  )
}
