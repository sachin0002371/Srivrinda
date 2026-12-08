'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, Plus, X } from 'lucide-react'
import { SIZES } from '@/lib/constants'
import { formatINR, type ProductDTO } from '@/lib/types'
import { toast } from '@/hooks/use-toast'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface CategoryOption {
  id: string
  name: string
  slug: string
}

type FieldErrors = Partial<Record<'name' | 'categoryId' | 'price' | 'description', string>>

function suggestedMrp(price: number): number {
  return Math.round((price * 1.4) / 100) * 100
}

export function ProductForm({ initial }: { initial?: ProductDTO }) {
  const router = useRouter()
  const isEdit = !!initial

  const [name, setName] = useState(initial?.name ?? '')
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '')
  const [price, setPrice] = useState(initial ? String(initial.price) : '')
  const [mrp, setMrp] = useState(initial && initial.mrp ? String(initial.mrp) : '')
  const [mrpTouched, setMrpTouched] = useState(isEdit)
  const [stock, setStock] = useState(initial ? String(initial.stock) : '')
  const [sku, setSku] = useState(initial?.sku ?? '')
  const [fabric, setFabric] = useState(initial?.fabric ?? '')
  const [work, setWork] = useState(initial?.work ?? '')
  const [occasion, setOccasion] = useState(initial?.occasion ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [sizes, setSizes] = useState<string[]>(initial?.sizes?.length ? initial.sizes : ['Free Size'])
  const [colorsText, setColorsText] = useState((initial?.colors ?? []).join(', '))
  const [images, setImages] = useState<string[]>(initial?.images ?? [])
  const [isFeatured, setIsFeatured] = useState(initial?.isFeatured ?? false)
  const [isNewArrival, setIsNewArrival] = useState(initial?.isNewArrival ?? false)
  const [isActive, setIsActive] = useState(initial?.isActive ?? true)

  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [uploadMode, setUploadMode] = useState<'r2' | 'local' | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadIndex, setUploadIndex] = useState(0)
  const [uploadTotal, setUploadTotal] = useState(0)
  const [urlInput, setUrlInput] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [saving, setSaving] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch('/api/admin/categories')
      .then((res) => res.json())
      .then((data) => setCategories(data.categories ?? []))
      .catch(() => undefined)
    fetch('/api/upload')
      .then((res) => res.json())
      .then((data) => setUploadMode(data.mode === 'r2' ? 'r2' : 'local'))
      .catch(() => undefined)
  }, [])

  function onPriceChange(value: string) {
    setPrice(value)
    if (!mrpTouched) {
      const n = Number(value)
      if (n > 0) setMrp(String(suggestedMrp(n)))
    }
  }

  function toggleSize(size: string) {
    setSizes((prev) => (prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]))
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  function moveImage(index: number, dir: -1 | 1) {
    const target = index + dir
    setImages((prev) => {
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      const tmp = next[index]
      next[index] = next[target]
      next[target] = tmp
      return next
    })
  }

  async function uploadFiles(files: File[]) {
    const valid = files.filter((f) => f.type.startsWith('image/'))
    if (valid.length === 0) {
      toast({
        title: 'No valid images',
        description: 'Only JPG, PNG, WebP or GIF image files can be uploaded.',
        variant: 'destructive',
      })
      return
    }
    setUploading(true)
    setUploadTotal(valid.length)
    setUploadIndex(0)
    const urls: string[] = []
    let failed = 0
    for (let i = 0; i < valid.length; i++) {
      setUploadIndex(i + 1)
      try {
        const fd = new FormData()
        fd.append('file', valid[i])
        fd.append('folder', 'products')
        const res = await fetch('/api/upload', { method: 'POST', body: fd })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Upload failed')
        urls.push(data.url as string)
      } catch (e) {
        console.error('Image upload failed', e)
        failed++
      }
    }
    setUploading(false)
    if (urls.length) setImages((prev) => [...prev, ...urls])
    if (failed > 0) {
      toast({
        title: 'Some uploads failed',
        description: `${failed} image${failed === 1 ? '' : 's'} could not be uploaded. Please try again.`,
        variant: 'destructive',
      })
    } else {
      toast({ title: `${urls.length} image${urls.length === 1 ? '' : 's'} uploaded` })
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function onDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault()
    if (uploading) return
    const files = Array.from(e.dataTransfer.files ?? [])
    if (files.length) uploadFiles(files)
  }

  function addFromUrl() {
    const url = urlInput.trim()
    if (!url) return
    if (!/^(https?:\/\/|\/)/i.test(url)) {
      toast({
        title: 'Invalid image URL',
        description: 'Enter a full URL (https://…) or an absolute path (/uploads/…).',
        variant: 'destructive',
      })
      return
    }
    setImages((prev) => [...prev, url])
    setUrlInput('')
    toast({ title: 'Image added from URL' })
  }

  function validate(): boolean {
    const errs: FieldErrors = {}
    if (!name.trim()) errs.name = 'Product name is required.'
    if (!categoryId) errs.categoryId = 'Select a category.'
    const priceNum = Number(price)
    if (!price || Number.isNaN(priceNum) || priceNum <= 0) errs.price = 'Enter a valid price greater than zero.'
    if (description.trim().length < 10) errs.description = 'Description must be at least 10 characters.'
    setErrors(errs)
    if (Object.keys(errs).length > 0) {
      toast({
        title: 'Please complete the highlighted fields',
        description: 'Name, category, price and description are required.',
        variant: 'destructive',
      })
      return false
    }
    return true
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)

    const priceNum = Math.round(Number(price))
    const mrpNum = mrp ? Math.round(Number(mrp)) : undefined
    const payload: Record<string, unknown> = {
      name: name.trim(),
      description: description.trim(),
      categoryId,
      price: priceNum,
      ...(mrpNum ? { mrp: Math.max(mrpNum, priceNum) } : {}),
      fabric: fabric.trim() || null,
      work: work.trim() || null,
      occasion: occasion.trim() || null,
      images,
      sizes,
      colors: colorsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      stock: Math.max(0, Math.round(Number(stock) || 0)),
      isFeatured,
      isNewArrival,
      isActive,
    }
    if (!isEdit && sku.trim()) payload.sku = sku.trim()

    try {
      const res = await fetch(isEdit ? `/api/admin/products/${initial!.id}` : '/api/admin/products', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Save failed')
      toast({
        title: isEdit ? 'Product updated' : 'Product created',
        description: data.product?.name ?? name.trim(),
      })
      router.push('/admin/products')
    } catch (err) {
      console.error('Product save failed', err)
      toast({
        title: isEdit ? 'Could not update product' : 'Could not create product',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const fieldError = (key: keyof FieldErrors) =>
    errors[key] ? <p className="mt-1 text-xs text-destructive">{errors[key]}</p> : null

  return (
    <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-[1fr,380px]">
      {/* ---------- left column: core details ---------- */}
      <div className="space-y-6">
        <div className="border border-border/70 bg-card p-6">
          <h2 className="font-display text-lg">Details</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="product-name">Product name</Label>
              <Input
                id="product-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Raajkumari Zardozi Lehenga"
                className="mt-1.5"
                aria-invalid={!!errors.name}
              />
              {fieldError('name')}
            </div>
            <div>
              <Label htmlFor="product-category">Category</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger id="product-category" className="mt-1.5 w-full" aria-invalid={!!errors.categoryId}>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldError('categoryId')}
            </div>
            <div>
              <Label htmlFor="product-sku">SKU</Label>
              <Input
                id="product-sku"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                disabled={isEdit}
                placeholder="Auto-generated if left blank"
                className="mt-1.5 font-mono"
              />
              {isEdit && <p className="mt-1 text-[11px] text-muted-foreground">SKU is fixed after creation.</p>}
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="product-description">Description</Label>
              <Textarea
                id="product-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Fabric story, craftsmanship, drape, styling notes…"
                rows={6}
                className="mt-1.5 resize-y"
                aria-invalid={!!errors.description}
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                {description.trim().length} characters — minimum 10.
              </p>
              {fieldError('description')}
            </div>
            <div>
              <Label htmlFor="product-fabric">Fabric</Label>
              <Input
                id="product-fabric"
                value={fabric}
                onChange={(e) => setFabric(e.target.value)}
                placeholder="e.g. Raw Silk"
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="product-work">Work</Label>
              <Input
                id="product-work"
                value={work}
                onChange={(e) => setWork(e.target.value)}
                placeholder="e.g. Zardozi"
                className="mt-1.5"
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="product-occasion">Occasion</Label>
              <Input
                id="product-occasion"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                placeholder="e.g. Wedding, Sangeet, Reception"
                className="mt-1.5"
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Sizes</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {SIZES.map((size) => {
                  const selected = sizes.includes(size)
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => toggleSize(size)}
                      aria-pressed={selected}
                      className={`min-h-9 border px-4 py-1.5 text-xs font-medium tracking-wide transition-colors ${
                        selected
                          ? 'border-ink bg-ink text-white'
                          : 'border-border/70 bg-card text-muted-foreground hover:border-gold hover:text-gold-dark'
                      }`}
                    >
                      {size}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="product-colors">Colours</Label>
              <Input
                id="product-colors"
                value={colorsText}
                onChange={(e) => setColorsText(e.target.value)}
                placeholder="e.g. Ruby Red, Ivory, Emerald"
                className="mt-1.5"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">Comma-separated list of colour names.</p>
            </div>
          </div>
        </div>
      </div>

      {/* ---------- right column: pricing, images, visibility ---------- */}
      <div className="space-y-6">
        <div className="border border-border/70 bg-card p-6">
          <h2 className="font-display text-lg">Pricing & Stock</h2>
          <div className="mt-5 space-y-5">
            <div>
              <Label htmlFor="product-price">Selling price (₹)</Label>
              <Input
                id="product-price"
                type="number"
                min={1}
                inputMode="numeric"
                value={price}
                onChange={(e) => onPriceChange(e.target.value)}
                placeholder="89500"
                className="mt-1.5"
                aria-invalid={!!errors.price}
              />
              {fieldError('price')}
            </div>
            <div>
              <Label htmlFor="product-mrp">MRP (₹)</Label>
              <Input
                id="product-mrp"
                type="number"
                min={0}
                inputMode="numeric"
                value={mrp}
                onChange={(e) => {
                  setMrp(e.target.value)
                  setMrpTouched(true)
                }}
                placeholder="125000"
                className="mt-1.5"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                Suggested: {formatINR(Number(price) > 0 ? suggestedMrp(Number(price)) : 0)} (price + 40%).
              </p>
            </div>
            <div>
              <Label htmlFor="product-stock">Stock</Label>
              <Input
                id="product-stock"
                type="number"
                min={0}
                inputMode="numeric"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="5"
                className="mt-1.5"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                6 or fewer triggers the low-stock alert.
              </p>
            </div>
          </div>
        </div>

        <div className="border border-border/70 bg-card p-6">
          <h2 className="font-display text-lg">Images</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">First image is the cover.</p>

          {images.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-3">
              {images.map((src, i) => (
                <div key={`${src}-${i}`} className="w-28">
                  <div className="relative aspect-[3/4] overflow-hidden border border-border/70 bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Product image ${i + 1}`} className="h-full w-full object-cover" />
                    {i === 0 && (
                      <span className="absolute left-1 top-1 bg-gold px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">
                        Cover
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => moveImage(i, -1)}
                      disabled={i === 0}
                      aria-label="Move image left"
                      className="flex h-7 w-7 items-center justify-center border border-border/70 text-muted-foreground transition-colors hover:border-gold hover:text-gold-dark disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      aria-label="Remove image"
                      className="flex h-7 w-7 items-center justify-center border border-border/70 text-muted-foreground transition-colors hover:border-destructive hover:text-destructive"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveImage(i, 1)}
                      disabled={i === images.length - 1}
                      aria-label="Move image right"
                      className="flex h-7 w-7 items-center justify-center border border-border/70 text-muted-foreground transition-colors hover:border-gold hover:text-gold-dark disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDrop}
            className="mt-5 flex cursor-pointer flex-col items-center gap-2 border border-dashed border-gold/40 bg-accent/20 p-8 text-center transition-colors hover:border-gold/70"
          >
            {uploading ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-gold-dark" />
                <span className="text-sm font-medium">
                  Uploading {uploadIndex} of {uploadTotal}…
                </span>
              </>
            ) : (
              <>
                <ImagePlus className="h-6 w-6 text-gold-dark" />
                <span className="text-sm font-medium">Click or drag images</span>
              </>
            )}
            <span className="text-[11px] text-muted-foreground">
              {uploadMode === 'r2'
                ? 'Uploading to Cloudflare R2 CDN'
                : uploadMode === 'local'
                  ? 'Uploading to local storage (configure R2_* env vars for CDN)'
                  : 'JPG, PNG, WebP or GIF · up to 10MB each'}
            </span>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const files = Array.from(e.target.files ?? [])
                if (files.length) uploadFiles(files)
              }}
            />
          </label>

          <div className="mt-4 flex gap-2">
            <Input
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://…/image.jpg"
              aria-label="Add image from URL"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addFromUrl()
                }
              }}
            />
            <button
              type="button"
              onClick={addFromUrl}
              disabled={!urlInput.trim()}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 border border-ink/25 px-4 text-xs font-semibold uppercase tracking-[0.2em] transition-colors hover:border-gold hover:text-gold-dark disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </div>

        <div className="border border-border/70 bg-card p-6">
          <h2 className="font-display text-lg">Visibility</h2>
          <div className="mt-5 space-y-4">
            <label className="flex items-center justify-between gap-4">
              <span>
                <span className="block text-sm font-medium">Featured</span>
                <span className="block text-xs text-muted-foreground">Highlight on the storefront homepage.</span>
              </span>
              <Switch checked={isFeatured} onCheckedChange={setIsFeatured} aria-label="Toggle featured" />
            </label>
            <label className="flex items-center justify-between gap-4">
              <span>
                <span className="block text-sm font-medium">New Arrival</span>
                <span className="block text-xs text-muted-foreground">Show in the New Arrivals collection.</span>
              </span>
              <Switch checked={isNewArrival} onCheckedChange={setIsNewArrival} aria-label="Toggle new arrival" />
            </label>
            <label className="flex items-center justify-between gap-4">
              <span>
                <span className="block text-sm font-medium">Visible in store</span>
                <span className="block text-xs text-muted-foreground">Listed and purchasable by customers.</span>
              </span>
              <Switch checked={isActive} onCheckedChange={setIsActive} aria-label="Toggle visible" />
            </label>
          </div>
        </div>
      </div>

      {/* ---------- actions ---------- */}
      <div className="flex items-center gap-4 lg:col-span-2">
        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex items-center gap-2 bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? 'Saving…' : 'Save Product'}
        </button>
        <Link
          href="/admin/products"
          className="inline-flex items-center border border-ink/25 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] transition-colors hover:border-gold hover:text-gold-dark"
        >
          Cancel
        </Link>
      </div>
    </form>
  )
}
