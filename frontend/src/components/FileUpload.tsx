import React, { useRef } from 'react'

interface Props {
  onFile: (file: File) => void
  accept?: string
  maxSizeMB?: number
  error?: string
  currentFileName?: string
}

export function FileUpload({ onFile, accept = '.pdf', maxSizeMB = 5, error, currentFileName }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) validate(file)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) validate(file)
  }

  const validate = (file: File) => {
    if (accept === '.pdf' && file.type !== 'application/pdf') {
      alert('Please select a PDF file.')
      return
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      alert(`File must be under ${maxSizeMB}MB.`)
      return
    }
    onFile(file)
  }

  return (
    <div>
      <div
        onClick={() => inputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        style={{
          border: `2px dashed ${error ? 'var(--color-danger)' : 'var(--color-border)'}`,
          borderRadius: 'var(--radius-md)',
          padding: '24px 16px',
          textAlign: 'center',
          cursor: 'pointer',
          color: 'var(--color-muted)',
          fontSize: 'var(--font-sm)',
        }}
      >
        <input ref={inputRef} type="file" accept={accept} onChange={handleChange} style={{ display: 'none' }} />
        {currentFileName
          ? <p>{currentFileName} — click to replace</p>
          : <p>Drag & drop or click to select file{accept === '.pdf' ? ' (PDF)' : ''}, max {maxSizeMB}MB</p>}
      </div>
      {error && <p style={{ color: 'var(--color-danger)', fontSize: 'var(--font-sm)', marginTop: 4 }}>{error}</p>}
    </div>
  )
}
