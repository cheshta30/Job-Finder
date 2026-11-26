interface AiEvaluation {
  overallScore: number
  skillsMatch: number
  experienceMatch: number
  communicationScore: number
  recommendation: string
  summary: string
  strengths: string[]
  gaps: string[]
  evaluatedAt: string
  cached: boolean
}

interface Props {
  eval_: AiEvaluation
  onReEvaluate?: () => void
  reEvaluating?: boolean
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  const color = value >= 75 ? '#16A34A' : value >= 50 ? '#D97706' : '#DC2626'
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
        <span style={{ color: 'var(--color-muted)' }}>{label}</span>
        <span style={{ fontWeight: 600, color }}>{value}</span>
      </div>
      <div style={{ background: '#F3F4F6', borderRadius: 4, height: 6, overflow: 'hidden' }}>
        <div style={{ width: `${value}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 0.5s ease' }} />
      </div>
    </div>
  )
}

const REC_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  STRONG_HIRE: { bg: '#DCFCE7', color: '#16A34A', label: 'Strong Hire' },
  HIRE:        { bg: '#D1FAE5', color: '#059669', label: 'Hire' },
  MAYBE:       { bg: '#FEF3C7', color: '#D97706', label: 'Maybe' },
  NO_HIRE:     { bg: '#FEE2E2', color: '#DC2626', label: 'No Hire' },
}

export default function AiScoreCard({ eval_, onReEvaluate, reEvaluating }: Props) {
  const score = eval_.overallScore
  const scoreColor = score >= 75 ? '#16A34A' : score >= 50 ? '#D97706' : '#DC2626'
  const rec = REC_STYLES[eval_.recommendation] ?? { bg: '#F3F4F6', color: '#6B7280', label: eval_.recommendation }

  return (
    <div style={{
      background: '#FAFAFA', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)',
      padding: 20, marginTop: 12,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 'var(--font-sm)', color: 'var(--color-muted)', marginBottom: 4 }}>AI Evaluation Score</div>
          <div style={{ fontSize: 48, fontWeight: 800, color: scoreColor, lineHeight: 1 }}>{score}</div>
          <div style={{ fontSize: 12, color: 'var(--color-muted)' }}>/100</div>
        </div>
        <div>
          <span style={{ background: rec.bg, color: rec.color, padding: '4px 12px', borderRadius: 20, fontSize: 'var(--font-sm)', fontWeight: 600 }}>
            {rec.label}
          </span>
          {eval_.cached && (
            <div style={{ fontSize: 11, color: 'var(--color-muted)', marginTop: 6, textAlign: 'right' }}>
              Cached · {new Date(eval_.evaluatedAt).toLocaleDateString()}
            </div>
          )}
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <ScoreBar label="Skills Match" value={eval_.skillsMatch} />
        <ScoreBar label="Experience Match" value={eval_.experienceMatch} />
        <ScoreBar label="Communication Score" value={eval_.communicationScore} />
      </div>

      <p style={{ fontSize: 'var(--font-sm)', color: 'var(--color-text)', lineHeight: 1.5, marginBottom: 14 }}>
        {eval_.summary}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
        {eval_.strengths?.length > 0 && (
          <div>
            <p style={{ fontSize: 12, fontWeight: 600, color: '#16A34A', marginBottom: 6 }}>Strengths</p>
            <ul style={{ margin: 0, paddingLeft: 16 }}>
              {eval_.strengths.map((s, i) => (
                <li key={i} style={{ fontSize: 12, color: 'var(--color-text)', marginBottom: 3 }}>{s}</li>
              ))}
            </ul>
          </div>
        )}
        {eval_.gaps?.length > 0 && (
          <div>
            <p style={{ fontSize: 12, fontWeight: 600, color: '#DC2626', marginBottom: 6 }}>Gaps</p>
            <ul style={{ margin: 0, paddingLeft: 16 }}>
              {eval_.gaps.map((g, i) => (
                <li key={i} style={{ fontSize: 12, color: 'var(--color-text)', marginBottom: 3 }}>{g}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {onReEvaluate && (
        <button
          onClick={onReEvaluate}
          disabled={reEvaluating}
          style={{
            background: 'none', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)',
            padding: '6px 14px', fontSize: 12, cursor: 'pointer', color: 'var(--color-muted)',
          }}
        >
          {reEvaluating ? 'Re-evaluating...' : 'Re-evaluate'}
        </button>
      )}
    </div>
  )
}
