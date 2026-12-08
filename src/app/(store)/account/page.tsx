'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { useSession } from '@/components/site/providers'
import { toast } from '@/hooks/use-toast'

function Card({ children }: { children: React.ReactNode }) {
  return <section className="border border-border/70 bg-card p-6 sm:p-8">{children}</section>
}

export default function ProfilePage() {
  const { user, refresh } = useSession()

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [detailsError, setDetailsError] = useState<string | null>(null)
  const [savingDetails, setSavingDetails] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [savingPassword, setSavingPassword] = useState(false)

  useEffect(() => {
    if (user) {
      setName(user.name ?? '')
      setPhone(user.phone ?? '')
    }
  }, [user])

  const saveDetails = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setDetailsError(null)
    setSavingDetails(true)
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() || undefined }),
      })
      const data = await res.json()
      if (!res.ok) {
        setDetailsError(data.error ?? 'Could not save your details.')
        return
      }
      await refresh()
      toast({
        title: 'Profile updated',
        description: 'Your personal details have been saved.',
      })
    } catch {
      setDetailsError('Something went wrong. Please try again.')
    } finally {
      setSavingDetails(false)
    }
  }

  const savePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setPasswordError(null)
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.')
      return
    }
    setSavingPassword(true)
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const data = await res.json()
      if (!res.ok) {
        setPasswordError(data.error ?? 'Could not change your password.')
        return
      }
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      await refresh()
      toast({
        title: 'Password updated',
        description: 'Your new password is active from your next sign in.',
      })
    } catch {
      setPasswordError('Something went wrong. Please try again.')
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="space-y-8">
      <Card>
        <h2 className="font-display text-xl">Personal Details</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Update the name and phone number used for your orders and delivery.
        </p>

        <form onSubmit={saveDetails} className="mt-6 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="profile-name" className="block text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Name
              </label>
              <Input
                id="profile-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="h-11 rounded-none"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="profile-phone" className="block text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Phone
              </label>
              <Input
                id="profile-phone"
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s-]/g, ''))}
                placeholder="+91 98XXXXXX21"
                className="h-11 rounded-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="profile-email" className="block text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Email
            </label>
            <Input
              id="profile-email"
              value={user?.email ?? ''}
              readOnly
              disabled
              className="h-11 rounded-none text-muted-foreground"
            />
            <p className="text-[11px] text-muted-foreground/80">Email cannot be changed.</p>
          </div>

          {detailsError && <p className="text-sm text-destructive">{detailsError}</p>}

          <button
            type="submit"
            disabled={savingDetails}
            className="inline-flex items-center justify-center gap-2 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-60"
          >
            {savingDetails && <Loader2 className="h-4 w-4 animate-spin" />}
            {savingDetails ? 'Saving' : 'Save Details'}
          </button>
        </form>
      </Card>

      <Card>
        <h2 className="font-display text-xl">Change Password</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose a strong password you have not used elsewhere.
        </p>

        <form onSubmit={savePassword} className="mt-6 space-y-5">
          <div className="grid gap-5 sm:grid-cols-3">
            <div className="space-y-2">
              <label htmlFor="password-current" className="block text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Current Password
              </label>
              <Input
                id="password-current"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="h-11 rounded-none"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="password-new" className="block text-xs uppercase tracking-[0.2em] text-muted-foreground">
                New Password
              </label>
              <Input
                id="password-new"
                type="password"
                autoComplete="new-password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="h-11 rounded-none"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="password-confirm" className="block text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Confirm New Password
              </label>
              <Input
                id="password-confirm"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-11 rounded-none"
              />
            </div>
          </div>

          {passwordError && <p className="text-sm text-destructive">{passwordError}</p>}

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center justify-center gap-2 border border-ink/25 px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] transition-colors hover:border-gold hover:text-gold-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
            {savingPassword ? 'Updating' : 'Update Password'}
          </button>
        </form>
      </Card>
    </div>
  )
}
