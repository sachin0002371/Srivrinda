'use client'

import { Suspense, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useCart, useSession } from '@/components/site/providers'

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { setUser } = useSession()
  const { refresh } = useCart()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const nextParam = searchParams.get('next') ?? ''
  const safeNext = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : ''

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Invalid email or password.')
        return
      }
      setUser(data.user)
      await refresh()
      router.push(safeNext || (data.user.role === 'ADMIN' ? '/admin' : '/'))
      router.refresh()
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail)
    setPassword(demoPassword)
    setError(null)
  }

  return (
    <div className="w-full max-w-md">
      <div className="border border-border/70 bg-card px-6 py-10 sm:px-10 sm:py-12">
        <div className="flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-black.png" alt="Sri Vrinda" className="h-14 w-auto object-contain" />
        </div>

        <h1 className="mt-8 text-center font-display text-3xl">Welcome back</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Sign in to your Sri Vrinda account
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
          <div className="space-y-2">
            <label htmlFor="login-email" className="block text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Email
            </label>
            <Input
              id="login-email"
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
            <label htmlFor="login-password" className="block text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Password
            </label>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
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

          {error && <p className="text-sm text-destructive">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 bg-ink px-9 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Signing In' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          New here?{' '}
          <Link
            href={safeNext ? `/register?next=${encodeURIComponent(safeNext)}` : '/register'}
            className="font-medium text-ink underline-offset-4 transition-colors hover:text-gold-dark hover:underline"
          >
            Create an account
          </Link>
        </p>

        <div className="mt-8 border-t border-border/70 pt-6">
          <p className="text-center text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            Quick demo access
          </p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => fillDemo('ishika@demo.com', 'Demo@123')}
              className="flex-1 border border-ink/20 px-3 py-3.5 text-xs font-medium uppercase tracking-[0.15em] text-ink transition-colors hover:border-gold hover:text-gold-dark"
            >
              Bride demo
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@srivrinda.com', 'Admin@123')}
              className="flex-1 border border-ink/20 px-3 py-3.5 text-xs font-medium uppercase tracking-[0.15em] text-ink transition-colors hover:border-gold hover:text-gold-dark"
            >
              Admin demo
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-ivory px-4 py-16 sm:py-24">
      <Suspense
        fallback={
          <div className="w-full max-w-md space-y-6">
            <Skeleton className="mx-auto h-14 w-44 rounded-none" />
            <Skeleton className="mx-auto h-8 w-56 rounded-none" />
            <Skeleton className="h-11 w-full rounded-none" />
            <Skeleton className="h-11 w-full rounded-none" />
            <Skeleton className="h-12 w-full rounded-none" />
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  )
}
