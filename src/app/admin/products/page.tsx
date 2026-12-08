'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ChevronLeft,
  ChevronRight,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { formatINR, type ProductDTO } from '@/lib/types'
import { toast } from '@/hooks/use-toast'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface CategoryOption {
  id: string
  name: string
  slug: string
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'lowstock', label: 'Low stock' },
]

export default function AdminProductsPage() {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [products, setProducts] = useState<ProductDTO[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [categories, setCategories] = useState<CategoryOption[]>([])

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // pick up ?status=lowstock etc. from incoming links
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    const incoming = sp.get('status')
    if (incoming && STATUS_OPTIONS.some((o) => o.value === incoming)) setStatus(incoming)
  }, [])

  // debounce search input → search term
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current)
    }
  }, [searchInput])

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (category !== 'all') params.set('category', category)
      if (status !== 'all') params.set('status', status)
      params.set('page', String(page))
      const res = await fetch(`/api/admin/products?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load products')
      setProducts(data.products ?? [])
      setTotal(data.total ?? 0)
      setTotalPages(data.totalPages ?? 1)
    } catch (e) {
      console.error('Failed to load products', e)
      toast({
        title: 'Could not load products',
        description: e instanceof Error ? e.message : 'Please try again.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [search, category, status, page])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  useEffect(() => {
    fetch('/api/admin/categories')
      .then((res) => res.json())
      .then((data) => setCategories(data.categories ?? []))
      .catch(() => undefined)
  }, [])

  async function toggleActive(product: ProductDTO, next: boolean) {
    // optimistic update
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, isActive: next } : p)))
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: next }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Update failed')
      }
      toast({ title: next ? 'Product visible' : 'Product hidden', description: product.name })
    } catch (e) {
      console.error('Visibility toggle failed', e)
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, isActive: !next } : p)))
      toast({
        title: 'Could not change visibility',
        description: e instanceof Error ? e.message : 'Please try again.',
        variant: 'destructive',
      })
    }
  }

  async function deleteProduct(product: ProductDTO) {
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Delete failed')
      if (data.softDeleted) {
        toast({ title: 'Product archived', description: data.message })
      } else {
        toast({ title: 'Product deleted', description: `${product.name} was removed.` })
      }
      fetchProducts()
    } catch (e) {
      console.error('Delete failed', e)
      toast({
        title: 'Delete failed',
        description: e instanceof Error ? e.message : 'Please try again.',
        variant: 'destructive',
      })
    }
  }

  const start = products.length > 0 ? (page - 1) * 12 + 1 : 0
  const end = start + products.length - 1

  return (
    <div className="space-y-6">
      {/* ---------- header ---------- */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl">Products</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {loading ? 'Loading catalogue…' : `${total} product${total === 1 ? '' : 's'} in your store`}
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </Link>
      </div>

      {/* ---------- filters ---------- */}
      <div className="flex flex-col gap-3 border border-border/70 bg-card p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or SKU…"
            className="pl-9"
            aria-label="Search products"
          />
        </div>
        <Select
          value={category}
          onValueChange={(v) => {
            setCategory(v)
            setPage(1)
          }}
        >
          <SelectTrigger className="w-full sm:w-[180px]" aria-label="Filter by category">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.slug}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v)
            setPage(1)
          }}
        >
          <SelectTrigger className="w-full sm:w-[150px]" aria-label="Filter by status">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* ---------- table ---------- */}
      {loading ? (
        <div className="space-y-3 border border-border/70 bg-card p-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="border border-border/70 bg-card px-6 py-20 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center bg-accent text-gold-dark">
            <Package className="h-6 w-6" />
          </span>
          <p className="mt-4 font-display text-xl">No products found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {search || category !== 'all' || status !== 'all'
              ? 'Try adjusting your search or filters.'
              : 'Add your first product to start building the catalogue.'}
          </p>
          <Link
            href="/admin/products/new"
            className="mt-6 inline-flex items-center gap-2 bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </Link>
        </div>
      ) : (
        <div className="border border-border/70 bg-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/70">
                  <TableHead className="min-w-[260px] text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                    Product
                  </TableHead>
                  <TableHead className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                    Category
                  </TableHead>
                  <TableHead className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                    Price
                  </TableHead>
                  <TableHead className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                    Stock
                  </TableHead>
                  <TableHead className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                    Flags
                  </TableHead>
                  <TableHead className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                    Visible
                  </TableHead>
                  <TableHead className="text-right text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => (
                  <TableRow key={p.id} className="border-border/50 hover:bg-accent/30">
                    <TableCell className="py-3">
                      <div className="flex items-center gap-3">
                        {p.images?.[0] ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={p.images[0]}
                            alt={p.name}
                            className="h-16 w-12 shrink-0 border border-border/70 object-cover"
                          />
                        ) : (
                          <span className="flex h-16 w-12 shrink-0 items-center justify-center border border-border/70 bg-muted text-[10px] text-muted-foreground">
                            —
                          </span>
                        )}
                        <div className="min-w-0 max-w-xs">
                          <Link
                            href={`/admin/products/${p.id}`}
                            className="block truncate text-sm font-medium hover:text-gold-dark"
                          >
                            {p.name}
                          </Link>
                          {p.sku && (
                            <p className="truncate font-mono text-xs text-muted-foreground">{p.sku}</p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.categoryName ?? '—'}
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-medium">{formatINR(p.price)}</p>
                      {p.mrp > p.price && (
                        <p className="text-xs text-muted-foreground line-through">{formatINR(p.mrp)}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      {p.stock <= 0 ? (
                        <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
                          Out
                        </span>
                      ) : p.stock <= 6 ? (
                        <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                          {p.stock} left
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">{p.stock} in stock</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        {p.isFeatured && (
                          <span className="rounded-full border border-gold-soft/60 bg-gold-soft/40 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-gold-dark">
                            Featured
                          </span>
                        )}
                        {p.isNewArrival && (
                          <span className="rounded-full border border-ink/20 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                            New
                          </span>
                        )}
                        {!p.isActive && (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                            Hidden
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={p.isActive}
                        onCheckedChange={(checked) => toggleActive(p, checked)}
                        aria-label={`Toggle visibility for ${p.name}`}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/admin/products/${p.id}`}
                          aria-label={`Edit ${p.name}`}
                          title="Edit product"
                          className="flex h-9 w-9 items-center justify-center text-muted-foreground transition-colors hover:bg-accent hover:text-gold-dark"
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <button
                              type="button"
                              aria-label={`Delete ${p.name}`}
                              title="Delete product"
                              className="flex h-9 w-9 items-center justify-center text-muted-foreground transition-colors hover:bg-rose-50 hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete product?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will remove “{p.name}” from the catalogue. If the product is referenced
                                by existing orders, it will be archived instead of permanently deleted.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteProduct(p)}
                                className="bg-destructive text-white hover:bg-destructive/90"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* ---------- pagination ---------- */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-6 py-4">
            <p className="text-xs text-muted-foreground">
              Showing {start}–{end} of {total}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex h-9 w-9 items-center justify-center border border-border/70 transition-colors hover:border-gold hover:text-gold-dark disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 text-xs text-muted-foreground">
                Page {page} of {Math.max(totalPages, 1)}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="flex h-9 w-9 items-center justify-center border border-border/70 transition-colors hover:border-gold hover:text-gold-dark disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
