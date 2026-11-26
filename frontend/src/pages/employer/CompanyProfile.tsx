import { useEffect, useState } from 'react'
import { profileApi } from '../../api'
import { Button } from '../../components/Button'
import { FormField, inputStyles } from '../../components/FormField'
import { FileUpload } from '../../components/FileUpload'
import { Spinner } from '../../components/Spinner'
import { useToastStore } from '../../store/toastStore'

export default function CompanyProfile() {
  const toast = useToastStore()
  const [profile, setProfile] = useState<any>(null)
  const [form, setForm] = useState({ companyDescription: '', websiteUrl: '' })
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)

  useEffect(() => {
    profileApi.getEmployer().then(r => {
      setProfile(r.data)
      setForm({ companyDescription: r.data.companyDescription ?? '', websiteUrl: r.data.websiteUrl ?? '' })
    })
  }, [])

  const save = async () => {
    setSaving(true)
    try {
      await profileApi.updateEmployer(form)
      toast.success('Company profile updated.')
    } catch { toast.error('Failed to save.') }
    finally { setSaving(false) }
  }

  const uploadLogo = async () => {
    if (!logoFile) return
    setUploadingLogo(true)
    try {
      await profileApi.uploadLogo(logoFile)
      toast.success('Logo uploaded.')
      setLogoFile(null)
    } catch { toast.error('Failed to upload logo.') }
    finally { setUploadingLogo(false) }
  }

  if (!profile) return <Spinner />

  return (
    <div style={{ maxWidth: 640 }}>
      <h1 style={{ marginBottom: 32 }}>Company Profile</h1>
      <section style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: 28, marginBottom: 24 }}>
        <h2 style={{ fontSize: 'var(--font-lg)', marginBottom: 20 }}>{profile.companyName}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <FormField label="Company Description">
            <textarea value={form.companyDescription} onChange={e => setForm(f => ({ ...f, companyDescription: e.target.value }))} rows={5} style={{ ...inputStyles, resize: 'vertical' }} />
          </FormField>
          <FormField label="Website URL">
            <input value={form.websiteUrl} onChange={e => setForm(f => ({ ...f, websiteUrl: e.target.value }))} type="url" style={inputStyles} placeholder="https://example.com" />
          </FormField>
          <Button onClick={save} loading={saving}>Save Changes</Button>
        </div>
      </section>
      <section style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: 28 }}>
        <h2 style={{ fontSize: 'var(--font-lg)', marginBottom: 16 }}>Company Logo</h2>
        {profile.logoUrl && <img src={profile.logoUrl} alt="logo" style={{ height: 64, marginBottom: 16, borderRadius: 'var(--radius-md)', objectFit: 'contain' }} />}
        <FileUpload onFile={setLogoFile} accept=".jpg,.jpeg,.png,.gif" maxSizeMB={2} currentFileName={logoFile?.name} />
        {logoFile && <Button onClick={uploadLogo} loading={uploadingLogo} style={{ marginTop: 12 }}>Upload Logo</Button>}
      </section>
    </div>
  )
}
