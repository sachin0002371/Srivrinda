'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Pencil, Plus, Trash2 } from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/use-toast'

interface CategoryDTO {
  id: string
  name: string
  slug: string
  tagline: string | null
  description: string | null
  image: string | null
  featured: boolean
  sortOrder: number
  productCount: number
}

const CARD = 'border border-border/70 bg-card'
const LABEL = 'text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground'
const PRIMARY_BTN =
  'inline-flex min-h-11 items-center justify-center bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-50'
const SECONDARY_BTN =
  'inline-flex min-h-11 items-center justify-center border border-border/70 bg-card px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-ink transition-colors hover:border-gold hover:text-gold-dark disabled:cursor-not-allowed disabled:opacity-50'

interface FormState {
  name: string
  tagline: string
  description: string
  image: string
  sortOrder: string
  featured: boolean
}

const EMPTY_FORM: FormState = { name: '', tagline: '', description: '', image: '', sortOrder: '99', featured: true }

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Create / edit dialog
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<CategoryDTO | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<CategoryDTO | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/categories')
      const data = (await res.json()) as { categories: CategoryDTO[]; error?: string }
      if (!res.ok) throw new Error(data.error || 'Failed to load categories')
      setCategories(data.categories)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load categories')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setDialogOpen(true)
  }

  const openEdit = (cat: CategoryDTO) => {
    setEditing(cat)
    setForm({
      name: cat.name,
      tagline: cat.tagline ?? '',
      description: cat.description ?? '',
      image: cat.image ?? '',
      sortOrder: String(cat.sortOrder),
      featured: cat.featured,
    })
    setFormError(null)
    setDialogOpen(true)
  }

  const submitForm = async () => {
    if (!form.name.trim()) {
      setFormError('Category name is required.')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        name: form.name.trim(),
        tagline: form.tagline.trim() || null,
        description: form.description.trim() || null,
        image: form.image.trim() || null,
        sortOrder: Number(form.sortOrder) || 99,
        featured: form.featured,
      }
      const res = await fetch(
        editing ? `/api/admin/categories/${editing.id}` : '/api/admin/categories',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      )
      const data = (await res.json()) as { category?: CategoryDTO; error?: string }
      if (!res.ok) throw new Error(data.error || 'Something went wrong')
      toast({
        title: editing ? 'Category updated' : 'Category created',
        description: `${payload.name} saved successfully.`,
      })
      setDialogOpen(false)
      await load()
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  const toggleFeatured = async (cat: CategoryDTO, next: boolean) => {
    // Optimistic update
    setCategories((prev) => prev.map((c) => (c.id === cat.id ? { ...c, featured: next } : c)))
    try {
      const res = await fetch(`/api/admin/categories/${cat.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featured: next }),
      })
      const data = (await res.json()) as { category?: CategoryDTO; error?: string }
      if (!res.ok) throw new Error(data.error || 'Failed to update category')
    } catch (e) {
      // Revert on failure
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? { ...c, featured: cat.featured } : c)))
      toast({
        title: 'Update failed',
        description: e instanceof Error ? e.message : 'Something went wrong',
        variant: 'destructive',
      })
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/categories/${deleteTarget.id}`, { method: 'DELETE' })
      const data = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok) throw new Error(data.error || 'Failed to delete category')
      toast({ title: 'Category deleted', description: `${deleteTarget.name} removed.` })
      setDeleteTarget(null)
      await load()
    } catch (e) {
      toast({
        title: 'Cannot delete category',
        description: e instanceof Error ? e.message : 'Something went wrong',
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <header className="mb-6 border-b border-border/70 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl">Categories</h1>
            <p className="mt-1 text-sm text-muted-foreground">Collections that organise your boutique</p>
          </div>
          <button type="button" onClick={openCreate} className={PRIMARY_BTN}>
            <Plus className="mr-2 h-4 w-4" /> Add New
          </button>
        </div>
      </header>

      {/* Body */}
      {error ? (
        <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-destructive/40 bg-card/60 px-6 py-16 text-center">
          <AlertCircle className="h-8 w-8 text-destructive" />
          <p className="font-display text-lg">{error}</p>
          <button type="button" onClick={() => void load()} className={SECONDARY_BTN}>
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={`sk-${i}`} className={CARD}>
              <Skeleton className="aspect-[4/3] w-full" />
              <div className="space-y-3 p-5">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-48" />
              </div>
            </div>
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <Plus className="h-8 w-8 text-gold-soft" />
          <p className="font-display text-lg">No categories yet</p>
          <p className="text-sm text-muted-foreground">Create your first collection to organise products.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((cat) => (
            <article key={cat.id} className={CARD}>
              <div className="relative aspect-[4/3] overflow-hidden bg-accent/40">
                {cat.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cat.image} alt={cat.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    No image
                  </div>
                )}
                <span className="absolute top-3 right-3 inline-flex min-h-6 items-center rounded-full border border-border/70 bg-ivory/95 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                  #{cat.sortOrder}
                </span>
              </div>
              <div className="space-y-3 p-5">
                <div>
                  <h3 className="font-display text-lg">{cat.name}</h3>
                  <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">
                    {cat.productCount} {cat.productCount === 1 ? 'ensemble' : 'ensembles'}
                  </p>
                </div>
                {cat.tagline && <p className="text-sm text-muted-foreground">{cat.tagline}</p>}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
                  <div className="flex items-center gap-2.5">
                    <Switch
                      checked={cat.featured}
                      onCheckedChange={(checked) => void toggleFeatured(cat, checked)}
                      aria-label={`Toggle featured for ${cat.name}`}
                    />
                    <span className={LABEL}>Featured</span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-11 w-11"
                      onClick={() => openEdit(cat)}
                      aria-label={`Edit ${cat.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-11 w-11 border-destructive/30 text-destructive hover:border-destructive hover:bg-destructive hover:text-white"
                      onClick={() => setDeleteTarget(cat)}
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => setDialogOpen(open)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">{editing ? `Edit ${editing.name}` : 'New Category'}</DialogTitle>
            <DialogDescription>
              {editing ? 'Update the collection details.' : 'Create a collection for your products.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="cat-name" className={LABEL}>
                Name
              </Label>
              <Input
                id="cat-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Silk Sarees"
                className="h-11"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cat-tagline" className={LABEL}>
                Tagline
              </Label>
              <Input
                id="cat-tagline"
                value={form.tagline}
                onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
                placeholder="Short line shown on the category card"
                className="h-11"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cat-description" className={LABEL}>
                Description
              </Label>
              <Textarea
                id="cat-description"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Longer description for the category page"
                className="min-h-20"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cat-image" className={LABEL}>
                Image URL
              </Label>
              <Input
                id="cat-image"
                value={form.image}
                onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                placeholder="https://…"
                className="h-11"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cat-sort" className={LABEL}>
                Sort Order
              </Label>
              <Input
                id="cat-sort"
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
                placeholder="99"
                className="h-11"
              />
            </div>
            <div className="flex items-center gap-2.5">
              <Switch
                id="cat-featured"
                checked={form.featured}
                onCheckedChange={(checked) => setForm((f) => ({ ...f, featured: checked }))}
              />
              <Label htmlFor="cat-featured" className={LABEL}>
                Featured
              </Label>
            </div>
            {formError && <p className="text-sm text-destructive">{formError}</p>}
          </div>
          <DialogFooter className="mt-2">
            <button type="button" onClick={() => setDialogOpen(false)} className={SECONDARY_BTN}>
              Cancel
            </button>
            <button type="button" onClick={() => void submitForm()} disabled={submitting} className={PRIMARY_BTN}>
              {submitting ? 'Saving…' : editing ? 'Save Changes' : 'Create Category'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete dialog */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">Delete category?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes “{deleteTarget?.name}”. Categories with products cannot be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="h-11 bg-destructive text-white hover:bg-destructive/90"
              onClick={() => void confirmDelete()}
              disabled={deleting}
            >
              {deleting ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
