import { useEffect, useState } from 'react'
import { profileApi } from '../../api'
import { Button } from '../../components/Button'
import { FormField, inputStyles } from '../../components/FormField'
import { FileUpload } from '../../components/FileUpload'
import { Spinner } from '../../components/Spinner'
import { useToastStore } from '../../store/toastStore'

export default function ApplicantProfile() {
  const toast = useToastStore()
  const [profile, setProfile] = useState<any>(null)
  const [form, setForm] = useState({ headline: '', summary: '', phone: '', location: '' })
  const [skills, setSkills] = useState<string[]>([])
  const [skillInput, setSkillInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [cvFile, setCvFile] = useState<File | null>(null)
  const [uploadingCv, setUploadingCv] = useState(false)

  useEffect(() => {
    profileApi.getApplicant().then(r => {
      const p = r.data
      setProfile(p)
      setForm({ headline: p.headline ?? '', summary: p.summary ?? '', phone: p.phone ?? '', location: p.location ?? '' })
      setSkills(Array.isArray(p.skills) ? p.skills : [])
    })
  }, [])

  const addSkill = (val: string) => {
    const trimmed = val.replace(',', '').trim()
    if (trimmed && !skills.includes(trimmed)) setSkills(s => [...s, trimmed])
    setSkillInput('')
  }

  const save = async () => {
    setSaving(true)
    try {
      await profileApi.updateApplicant({ ...form, skills })
      toast.success('Profile updated successfully.')
    } catch { toast.error('Failed to save profile.') }
    finally { setSaving(false) }
  }

  const uploadCv = async () => {
    if (!cvFile) return
    setUploadingCv(true)
    try {
      await profileApi.uploadCv(cvFile)
      toast.success('CV uploaded successfully.')
      setCvFile(null)
    } catch { toast.error('Failed to upload CV.') }
    finally { setUploadingCv(false) }
  }

  if (!profile) return <Spinner />

  return (
    <div style={{ maxWidth: 640 }}>
      <h1 style={{ marginBottom: 32 }}>My Profile</h1>

      <section style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: 28, marginBottom: 24 }}>
        <h2 style={{ fontSize: 'var(--font-lg)', marginBottom: 20 }}>Profile Info</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <FormField label="Headline">
            <input value={form.headline} onChange={e => setForm(f => ({ ...f, headline: e.target.value }))} style={inputStyles} placeholder="e.g. Senior Java Developer" />
          </FormField>
          <FormField label="Summary">
            <textarea value={form.summary} onChange={e => setForm(f => ({ ...f, summary: e.target.value }))} rows={4} style={{ ...inputStyles, resize: 'vertical' }} />
          </FormField>
          <FormField label="Skills">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: 8, border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', minHeight: 42 }}>
              {skills.map(s => (
                <span key={s} style={{ background: 'var(--color-primary-light)', color: 'var(--color-primary)', padding: '3px 10px', borderRadius: 'var(--radius-full)', fontSize: 'var(--font-sm)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  {s}
                  <button onClick={() => setSkills(sk => sk.filter(x => x !== s))} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'inherit', lineHeight: 1 }}>×</button>
                </span>
              ))}
              <input
                value={skillInput}
                onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addSkill(skillInput) } }}
                placeholder="Type skill, press Enter"
                style={{ border: 'none', outline: 'none', fontSize: 'var(--font-sm)', flex: 1, minWidth: 120 }}
              />
            </div>
          </FormField>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <FormField label="Phone">
              <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} style={inputStyles} />
            </FormField>
            <FormField label="Location">
              <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} style={inputStyles} />
            </FormField>
          </div>
          <Button onClick={save} loading={saving}>Save Profile</Button>
        </div>
      </section>

      <section style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: 28 }}>
        <h2 style={{ fontSize: 'var(--font-lg)', marginBottom: 16 }}>CV</h2>
        {profile.hasCv && <p style={{ color: 'var(--color-muted)', fontSize: 'var(--font-sm)', marginBottom: 12 }}>Current CV: on file</p>}
        <FileUpload onFile={setCvFile} currentFileName={cvFile?.name} />
        {cvFile && (
          <Button onClick={uploadCv} loading={uploadingCv} style={{ marginTop: 12 }}>Upload CV</Button>
        )}
      </section>
    </div>
  )
}
