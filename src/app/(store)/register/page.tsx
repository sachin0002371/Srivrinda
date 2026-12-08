'use client'

import { Suspense, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useCart, useSession } from '@/components/site/providers'
import { toast } from '@/hooks/use-toast'

function RegisterForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { setUser } = useSession()
  const { refresh } = useCart()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const nextParam = searchParams.get('next') ?? ''
  const safeNext = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : ''

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          ...(phone.trim() ? { phone: phone.trim() } : {}),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Could not create your account.')
        return
      }
      setUser(data.user)
      await refresh()
      toast({
        title: 'Welcome to Sri Vrinda',
        description: data.user.name
          ? `Your account is ready, ${data.user.name}. Happy shopping.`
          : 'Your account is ready. Happy shopping.',
      })
      router.push(safeNext || '/')
      router.refresh()
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="border border-border/70 bg-card px-6 py-10 sm:px-10 sm:py-12">
        <div className="flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-black.png" alt="Sri Vrinda" className="h-14 w-auto object-contain" />
        </div>

        <h1 className="mt-8 text-center font-display text-3xl">Create your account</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Begin your Sri Vrinda journey — save favourites, track orders and more
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
          <div className="space-y-2">
            <label htmlFor="register-name" className="block text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Full Name
            </label>
            <Input
              id="register-name"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="h-11 rounded-none"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="register-email" className="block text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Email
            </label>
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 rounded-none"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="register-phone" className="flex items-baseline justify-between">
              <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Phone</span>
              <span className="text-[11px] text-muted-foreground/70">Optional</span>
            </label>
            <Input
              id="register-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s-]/g, ''))}
              placeholder="+91 98XXXXXX21"
              className="h-11 rounded-none"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="register-password" className="block text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Password
            </label>
            <div className="relative">
              <Input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="h-11 rounded-none pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-muted-foreground transition-colors hover:text-ink"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="register-confirm" className="block text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Confirm Password
            </label>
            <Input
              id="register-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter your password"
              className="h-11 rounded-none"
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Creating Account' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link
            href={safeNext ? `/login?next=${encodeURIComponent(safeNext)}` : '/login'}
            className="font-medium text-ink underline-offset-4 transition-colors hover:text-gold-dark hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-ivory px-4 py-16 sm:py-24">
      <Suspense
        fallback={
          <div className="w-full max-w-md space-y-6">
            <Skeleton className="mx-auto h-14 w-44 rounded-none" />
            <Skeleton className="mx-auto h-8 w-56 rounded-none" />
            <Skeleton className="h-11 w-full rounded-none" />
            <Skeleton className="h-11 w-full rounded-none" />
            <Skeleton className="h-11 w-full rounded-none" />
            <Skeleton className="h-12 w-full rounded-none" />
          </div>
        }
      >
        <RegisterForm />
      </Suspense>
    </div>
  )
}
