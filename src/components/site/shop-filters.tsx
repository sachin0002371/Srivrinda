'use client'

import { useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { toast } from '@/hooks/use-toast'
import { SIZES } from '@/lib/constants'

export interface ShopCategory {
  id: string
  name: string
  slug: string
  productCount: number
}

const PRICE_RANGES: { label: string; min: string; max: string }[] = [
  { label: 'All', min: '', max: '' },
  { label: 'Under ₹25,000', min: '', max: '25000' },
  { label: '₹25,000 – ₹50,000', min: '25000', max: '50000' },
  { label: '₹50,000 – ₹75,000', min: '50000', max: '75000' },
  { label: 'Above ₹75,000', min: '75000', max: '' },
]

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'best-selling', label: 'Best Selling' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
]

// ------------------------------------------------------------------ hook

interface ShopFilterApi {
  category: string | null
  min: string | null
  max: string | null
  size: string | null
  minInput: string
  maxInput: string
  setMinInput: (v: string) => void
  setMaxInput: (v: string) => void
  selectCategory: (slug: string | null) => void
  toggleSize: (size: string) => void
  selectPriceRange: (range: { min: string; max: string }) => void
  applyPrice: () => void
  clearAll: () => void
  hasFilters: boolean
  activeCount: number
  totalCount: number
}

function useShopFilters(categories: ShopCategory[]): ShopFilterApi {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const category = searchParams.get('category')
  const min = searchParams.get('min')
  const max = searchParams.get('max')
  const size = searchParams.get('size')

  const [minInput, setMinInput] = useState(min ?? '')
  const [maxInput, setMaxInput] = useState(max ?? '')

  const navigate = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(updates)) {
      if (!value) params.delete(key)
      else params.set(key, value)
    }
    // any filter change resets pagination
    params.delete('page')
    const qs = params.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  const selectCategory = (slug: string | null) => navigate({ category: slug })

  const toggleSize = (s: string) => navigate({ size: size === s ? null : s })

  const selectPriceRange = (range: { min: string; max: string }) => {
    setMinInput(range.min)
    setMaxInput(range.max)
    navigate({ min: range.min || null, max: range.max || null })
  }

  const applyPrice = () => {
    const nextMin = minInput.trim()
    const nextMax = maxInput.trim()
    if (nextMin && nextMax && parseInt(nextMin, 10) > parseInt(nextMax, 10)) {
      toast({
        title: 'Adjust the price range',
        description: 'The minimum price cannot be higher than the maximum.',
        variant: 'destructive',
      })
      return
    }
    navigate({ min: nextMin || null, max: nextMax || null })
  }

  const clearAll = () => {
    setMinInput('')
    setMaxInput('')
    const params = new URLSearchParams(searchParams.toString())
    const keptSort = params.get('sort')
    const qs = keptSort ? `?sort=${keptSort}` : ''
    router.push(`${pathname}${qs}`, { scroll: false })
  }

  const hasFilters = Boolean(category || min || max || size)
  const activeCount = [category, min, max, size].filter(Boolean).length
  const totalCount = categories.reduce((sum, c) => sum + c.productCount, 0)

  return {
    category, min, max, size,
    minInput, maxInput, setMinInput, setMaxInput,
    selectCategory, toggleSize, selectPriceRange, applyPrice, clearAll,
    hasFilters, activeCount, totalCount,
  }
}

// ------------------------------------------------------------------ pieces

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-border/70 py-6 first:pt-0 last:border-b-0 last:pb-0">
      <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{title}</h3>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function CategoryRow({
  label, count, active, onClick,
}: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-current={active ? 'true' : undefined}
        className={`flex w-full items-center justify-between gap-3 border-l-2 py-2.5 pl-4 pr-1 text-sm transition-colors ${
          active ? 'border-gold text-gold-dark' : 'border-transparent hover:border-gold/50 hover:text-gold-dark'
        }`}
      >
        <span>{label}</span>
        <span className={`text-xs ${active ? 'text-gold-dark/80' : 'text-muted-foreground'}`}>{count}</span>
      </button>
    </li>
  )
}

function FiltersBody({ categories, api }: { categories: ShopCategory[]; api: ShopFilterApi }) {
  return (
    <div>
      <FilterSection title="Shop by Category">
        <ul>
          <CategoryRow label="All Collections" count={api.totalCount} active={!api.category} onClick={() => api.selectCategory(null)} />
          {categories.map((c) => (
            <CategoryRow
              key={c.id}
              label={c.name}
              count={c.productCount}
              active={api.category === c.slug}
              onClick={() => api.selectCategory(c.slug)}
            />
          ))}
        </ul>
      </FilterSection>

      <FilterSection title="Price">
        <ul className="space-y-1">
          {PRICE_RANGES.map((r) => {
            const active = (api.min ?? '') === r.min && (api.max ?? '') === r.max
            return (
              <li key={r.label}>
                <button
                  type="button"
                  onClick={() => api.selectPriceRange({ min: r.min, max: r.max })}
                  className={`flex w-full items-center justify-between gap-3 py-1.5 text-sm transition-colors ${
                    active ? 'text-gold-dark' : 'text-foreground hover:text-gold-dark'
                  }`}
                >
                  {r.label}
                  {active && <span aria-hidden="true" className="h-1.5 w-1.5 bg-gold" />}
                </button>
              </li>
            )
          })}
        </ul>
        <div className="mt-4 flex items-center gap-2">
          <Input
            type="number"
            min={0}
            inputMode="numeric"
            value={api.minInput}
            onChange={(e) => api.setMinInput(e.target.value)}
            placeholder="Min"
            aria-label="Minimum price"
            className="h-10 rounded-none"
          />
          <span aria-hidden="true" className="text-muted-foreground">—</span>
          <Input
            type="number"
            min={0}
            inputMode="numeric"
            value={api.maxInput}
            onChange={(e) => api.setMaxInput(e.target.value)}
            placeholder="Max"
            aria-label="Maximum price"
            className="h-10 rounded-none"
          />
        </div>
        <button
          type="button"
          onClick={api.applyPrice}
          className="mt-3 w-full border border-ink/25 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors hover:border-gold hover:text-gold-dark"
        >
          Apply
        </button>
      </FilterSection>

      <FilterSection title="Size">
        <div className="flex flex-wrap gap-2">
          {SIZES.map((s) => {
            const active = api.size === s
            return (
              <button
                key={s}
                type="button"
                onClick={() => api.toggleSize(s)}
                aria-pressed={active}
                className={`flex min-h-11 min-w-11 items-center justify-center border px-3.5 py-2 text-xs uppercase tracking-[0.15em] transition-colors ${
                  active ? 'border-ink bg-ink text-white' : 'border-ink/25 hover:border-gold hover:text-gold-dark'
                }`}
              >
                {s}
              </button>
            )
          })}
        </div>
      </FilterSection>

      {api.hasFilters && (
        <button
          type="button"
          onClick={api.clearAll}
          className="mt-6 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-muted-foreground underline underline-offset-4 transition-colors hover:text-gold-dark"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Clear all
        </button>
      )}
    </div>
  )
}

// ------------------------------------------------------------------ exports

export function ShopFilters({ categories }: { categories: ShopCategory[] }) {
  const api = useShopFilters(categories)

  return (
    <>
      {/* Mobile: filters trigger row */}
      <div className="flex items-center justify-between gap-4 lg:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <button
              type="button"
              className="inline-flex h-11 items-center gap-2.5 border border-ink/25 px-6 text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors hover:border-gold hover:text-gold-dark"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Filters
              {api.activeCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center bg-gold px-1 text-[10px] font-semibold leading-none text-white">
                  {api.activeCount}
                </span>
              )}
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[85vw] max-w-sm p-0">
            <SheetHeader className="border-b border-border/70 px-6 py-5">
              <SheetTitle className="font-display text-lg">Filters</SheetTitle>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-6 py-5 scrollbar-thin">
              <FiltersBody categories={categories} api={api} />
            </div>
            <SheetFooter className="border-t border-border/70 p-5">
              <SheetClose asChild>
                <button
                  type="button"
                  className="w-full bg-ink py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
                >
                  Apply
                </button>
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
        {api.hasFilters && (
          <button
            type="button"
            onClick={api.clearAll}
            className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground underline underline-offset-4 transition-colors hover:text-gold-dark"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Desktop: sticky sidebar */}
      <aside className="hidden w-60 shrink-0 self-start lg:sticky lg:top-28 lg:block">
        <FiltersBody categories={categories} api={api} />
      </aside>
    </>
  )
}

export function SortSelect() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const current = searchParams.get('sort') ?? 'newest'

  const onValueChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('sort', value)
    params.delete('page')
    router.push(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-[10px] uppercase tracking-[0.2em] text-muted-foreground sm:inline">Sort</span>
      <Select value={current} onValueChange={onValueChange}>
        <SelectTrigger aria-label="Sort products" className="h-11 w-48 rounded-none text-xs uppercase tracking-[0.15em]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="rounded-none">
          {SORT_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value} className="text-sm">
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
