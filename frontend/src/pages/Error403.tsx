import { Link } from 'react-router-dom'

export default function Error403() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: 24 }}>
      <h1 style={{ fontSize: 'var(--font-4xl)', color: 'var(--color-muted)', marginBottom: 8 }}>403</h1>
      <h2 style={{ marginBottom: 12 }}>Access Denied</h2>
      <p style={{ color: 'var(--color-muted)', marginBottom: 24 }}>You don't have permission to view this page.</p>
      <Link to="/">Go Home</Link>
    </div>
  )
}
