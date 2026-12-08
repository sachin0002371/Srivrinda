'use client'

import { useCallback, useEffect, useState } from 'react'
import { format } from 'date-fns'
import { KeyRound, UserPlus, ShieldCheck, Trash2 } from 'lucide-react'
import { ALL_PERMISSIONS } from '@/lib/constants'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

interface TeamMember {
  id: string
  name: string
  email: string
  phone: string | null
  permissions: string[]
  isFull: boolean
  activityCount: number
  createdAt: string
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return (
    parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'A'
  )
}

function permLabel(key: string): string {
  return ALL_PERMISSIONS.find((p) => p.key === key)?.label ?? key
}

function PermissionCheckboxes({
  selected,
  full,
  onToggle,
}: {
  selected: string[]
  full: boolean
  onToggle: (key: string) => void
}) {
  return (
    <ul className="space-y-1">
      {ALL_PERMISSIONS.map((p) => {
        const checked = full || selected.includes(p.key)
        return (
          <li key={p.key}>
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-md border border-border/60 bg-card p-3 transition-colors ${
                full ? 'cursor-not-allowed opacity-60' : 'hover:border-gold/50'
              }`}
            >
              <Checkbox
                checked={checked}
                disabled={full}
                onCheckedChange={() => onToggle(p.key)}
                className="mt-0.5"
                aria-label={p.label}
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{p.label}</span>
                <span className="block text-xs text-muted-foreground">{p.desc}</span>
              </span>
            </label>
          </li>
        )
      })}
    </ul>
  )
}

export default function AdminTeamPage() {
  const [members, setMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [forbidden, setForbidden] = useState(false)
  const [selfId, setSelfId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/team')
      if (res.status === 403) {
        setForbidden(true)
        return
      }
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load team')
      setMembers(data.members ?? [])
      setForbidden(false)
    } catch (e) {
      console.error('Failed to load team', e)
      toast({
        title: 'Could not load team',
        description: e instanceof Error ? e.message : 'Please try again.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => setSelfId(data.user?.id ?? null))
      .catch(() => undefined)
  }, [load])

  // ----- change permissions dialog -----
  const [permOpen, setPermOpen] = useState(false)
  const [permTarget, setPermTarget] = useState<TeamMember | null>(null)
  const [permFull, setPermFull] = useState(false)
  const [permPerms, setPermPerms] = useState<string[]>([])
  const [permSaving, setPermSaving] = useState(false)

  function openPermDialog(member: TeamMember) {
    setPermTarget(member)
    setPermFull(member.isFull)
    setPermPerms(member.permissions.filter((p) => p !== 'full'))
    setPermOpen(true)
  }

  async function savePermissions() {
    if (!permTarget) return
    if (!permFull && permPerms.length === 0) {
      toast({
        title: 'Select at least one permission',
        description: 'Grant full access or pick individual permissions for this member.',
        variant: 'destructive',
      })
      return
    }
    setPermSaving(true)
    try {
      const res = await fetch(`/api/admin/team/${permTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permissions: permPerms, fullAccess: permFull }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Update failed')
      toast({
        title: 'Permissions updated',
        description: `${permTarget.name} now has ${permFull ? 'full access' : permPerms.map(permLabel).join(', ')}.`,
      })
      setPermOpen(false)
      load()
    } catch (e) {
      console.error('Permission update failed', e)
      toast({
        title: 'Could not update permissions',
        description: e instanceof Error ? e.message : 'Please try again.',
        variant: 'destructive',
      })
    } finally {
      setPermSaving(false)
    }
  }

  // ----- add member dialog -----
  const [addOpen, setAddOpen] = useState(false)
  const [addForm, setAddForm] = useState({ name: '', email: '', password: '', phone: '' })
  const [addFull, setAddFull] = useState(false)
  const [addPerms, setAddPerms] = useState<string[]>([])
  const [addError, setAddError] = useState<string | null>(null)
  const [addSaving, setAddSaving] = useState(false)

  function resetAddForm() {
    setAddForm({ name: '', email: '', password: '', phone: '' })
    setAddFull(false)
    setAddPerms([])
    setAddError(null)
  }

  async function addMember() {
    const { name, email, password, phone } = addForm
    if (!name.trim()) {
      setAddError('Name is required.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setAddError('Enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setAddError('Password must be at least 6 characters.')
      return
    }
    if (!addFull && addPerms.length === 0) {
      setAddError('Select at least one permission for this member.')
      return
    }
    setAddSaving(true)
    setAddError(null)
    try {
      const res = await fetch('/api/admin/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim() || undefined,
          permissions: addPerms,
          fullAccess: addFull,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not add member')
      toast({ title: 'Team member added', description: `${name.trim()} can now sign in to the admin.` })
      setAddOpen(false)
      resetAddForm()
      load()
    } catch (e) {
      console.error('Add member failed', e)
      setAddError(e instanceof Error ? e.message : 'Could not add member. Please try again.')
    } finally {
      setAddSaving(false)
    }
  }

  // ----- remove member -----
  async function removeMember(member: TeamMember) {
    try {
      const res = await fetch(`/api/admin/team/${member.id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Remove failed')
      toast({ title: 'Member removed', description: `${member.name} no longer has admin access.` })
      load()
    } catch (e) {
      console.error('Remove member failed', e)
      toast({
        title: 'Could not remove member',
        description: e instanceof Error ? e.message : 'Please try again.',
        variant: 'destructive',
      })
    }
  }

  if (loading && members.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-end justify-between">
          <div className="space-y-2">
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-36" />
        </div>
        <Skeleton className="h-20 w-full" />
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-40 w-full" />
        ))}
      </div>
    )
  }

  if (forbidden) {
    return (
      <div className="mx-auto max-w-md border border-border/70 bg-card p-10 text-center">
        <p className="font-display text-2xl">Access denied</p>
        <p className="mt-2 text-sm text-muted-foreground">
          You need the Team permission to manage members. Ask a full-access admin for access.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* ---------- header ---------- */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl">Team &amp; Permissions</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage who can do what.</p>
        </div>
        <Button
          onClick={() => {
            resetAddForm()
            setAddOpen(true)
          }}
          className="bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
        >
          <UserPlus className="h-4 w-4" />
          Add Member
        </Button>
      </div>

      {/* ---------- how permissions work ---------- */}
      <div className="border border-gold/30 bg-gold/5 p-5">
        <p className="flex items-center gap-2 text-sm font-medium text-gold-dark">
          <ShieldCheck className="h-4 w-4" />
          How permissions work
        </p>
        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
          Full access — everything incl. settings &amp; team. Products only — can upload &amp; edit products.
          Orders — can manage order flow. Each member sees only the sections they have permission for.
        </p>
      </div>

      {/* ---------- members ---------- */}
      {members.length === 0 ? (
        <div className="border border-border/70 bg-card px-6 py-20 text-center">
          <p className="font-display text-xl">No team members yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Invite your first admin team member to share the workload.</p>
        </div>
      ) : (
        <ul className="grid gap-6 lg:grid-cols-2">
          {members.map((m) => {
            const isSelf = selfId === m.id
            return (
              <li key={m.id} className="border border-border/70 bg-card p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center bg-accent font-display text-lg text-gold-dark">
                      {initialsOf(m.name || m.email)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{m.name || 'Unnamed'}</p>
                      <p className="truncate text-sm text-muted-foreground">{m.email}</p>
                      {m.phone && <p className="text-xs text-muted-foreground">{m.phone}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openPermDialog(m)}
                      className="h-9 gap-1.5"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Permissions
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button
                          type="button"
                          disabled={isSelf}
                          title={isSelf ? 'You cannot remove your own account.' : 'Remove member'}
                          aria-label={isSelf ? 'You cannot remove your own account' : `Remove ${m.name}`}
                          className="flex h-9 w-9 items-center justify-center border border-border/70 text-muted-foreground transition-colors hover:border-destructive hover:text-destructive disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border/70 disabled:hover:text-muted-foreground"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remove team member?</AlertDialogTitle>
                          <AlertDialogDescription>
                            {m.name} will immediately lose admin access to the Sri Vrinda dashboard. This
                            cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => removeMember(m)}
                            className="bg-destructive text-white hover:bg-destructive/90"
                          >
                            Remove
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {m.isFull ? (
                    <span className="rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-[11px] font-medium text-gold-dark">
                      Full Access
                    </span>
                  ) : m.permissions.length > 0 ? (
                    m.permissions
                      .filter((p) => p !== 'full')
                      .map((p) => (
                        <span
                          key={p}
                          className="rounded-full border border-border bg-card px-3 py-1 text-[11px] text-muted-foreground"
                        >
                          {permLabel(p)}
                        </span>
                      ))
                  ) : (
                    <span className="rounded-full border border-border bg-muted px-3 py-1 text-[11px] text-muted-foreground">
                      No permissions
                    </span>
                  )}
                </div>

                <p className="mt-4 text-xs text-muted-foreground">
                  {m.activityCount} action{m.activityCount === 1 ? '' : 's'} · joined{' '}
                  {format(new Date(m.createdAt), 'MMM yyyy')}
                  {isSelf ? ' · you' : ''}
                </p>
              </li>
            )
          })}
        </ul>
      )}

      {/* ---------- change permissions dialog ---------- */}
      <Dialog open={permOpen} onOpenChange={setPermOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">
              Permissions{permTarget ? ` — ${permTarget.name}` : ''}
            </DialogTitle>
            <DialogDescription>
              Choose what this member can access. Changes apply the next time they load a page.
            </DialogDescription>
          </DialogHeader>

          <label className="flex items-center justify-between gap-4 rounded-md border border-gold/30 bg-gold/5 p-3">
            <span>
              <span className="block text-sm font-medium text-gold-dark">Full Access</span>
              <span className="block text-xs text-muted-foreground">
                Everything, including settings &amp; team management.
              </span>
            </span>
            <Switch checked={permFull} onCheckedChange={setPermFull} aria-label="Toggle full access" />
          </label>

          <div className="max-h-[340px] overflow-y-auto pr-1 scrollbar-thin">
            <PermissionCheckboxes
              selected={permPerms}
              full={permFull}
              onToggle={(key) =>
                setPermPerms((prev) =>
                  prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key],
                )
              }
            />
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setPermOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={savePermissions}
              disabled={permSaving}
              className="bg-ink text-white hover:bg-gold"
            >
              {permSaving ? 'Saving…' : 'Save Permissions'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ---------- add member dialog ---------- */}
      <Dialog
        open={addOpen}
        onOpenChange={(open) => {
          setAddOpen(open)
          if (!open) resetAddForm()
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">Add Team Member</DialogTitle>
            <DialogDescription>
              Create an admin account and choose what they can access.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="member-name">Name</Label>
              <Input
                id="member-name"
                value={addForm.name}
                onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Priya Sharma"
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="member-email">Email</Label>
              <Input
                id="member-email"
                type="email"
                value={addForm.email}
                onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="priya@srivrinda.com"
                className="mt-1.5"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="member-password">Password</Label>
                <Input
                  id="member-password"
                  type="password"
                  value={addForm.password}
                  onChange={(e) => setAddForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="Min 6 characters"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="member-phone">Phone (optional)</Label>
                <Input
                  id="member-phone"
                  value={addForm.phone}
                  onChange={(e) => setAddForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+91 98xxxxxx"
                  className="mt-1.5"
                />
              </div>
            </div>

            <label className="flex items-center justify-between gap-4 rounded-md border border-gold/30 bg-gold/5 p-3">
              <span>
                <span className="block text-sm font-medium text-gold-dark">Full Access</span>
                <span className="block text-xs text-muted-foreground">
                  Everything, including settings &amp; team management.
                </span>
              </span>
              <Switch checked={addFull} onCheckedChange={setAddFull} aria-label="Toggle full access" />
            </label>

            <PermissionCheckboxes
              selected={addPerms}
              full={addFull}
              onToggle={(key) =>
                setAddPerms((prev) =>
                  prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key],
                )
              }
            />

            {addError && <p className="text-xs text-destructive">{addError}</p>}
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setAddOpen(false)
                resetAddForm()
              }}
            >
              Cancel
            </Button>
            <Button onClick={addMember} disabled={addSaving} className="bg-ink text-white hover:bg-gold">
              {addSaving ? 'Adding…' : 'Add Member'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  )
}
