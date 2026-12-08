'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import type { ProductDTO } from '@/lib/types'
import { ProductForm } from '@/components/admin/product-form'
import { Skeleton } from '@/components/ui/skeleton'

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>()
  const [product, setProduct] = useState<ProductDTO | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading')

  useEffect(() => {
    if (!id) return
    let alive = true
    fetch(`/api/admin/products/${id}`)
      .then(async (res) => {
        const data = await res.json()
        if (!alive) return
        if (res.ok && data.product) {
          setProduct(data.product)
          setState('ready')
        } else {
          setState('missing')
        }
      })
      .catch((e) => {
        console.error('Failed to load product', e)
        if (alive) setState('missing')
      })
    return () => {
      alive = false
    }
  }, [id])

  if (state === 'loading') {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr,380px]">
          <Skeleton className="h-[560px] w-full" />
          <div className="space-y-6">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-72 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        </div>
      </div>
    )
  }

  if (state === 'missing' || !product) {
    return (
      <div className="mx-auto max-w-md border border-border/70 bg-card p-10 text-center">
        <p className="font-display text-2xl">Product not found</p>
        <p className="mt-2 text-sm text-muted-foreground">
          This product may have been deleted or is no longer available.
        </p>
        <Link
          href="/admin/products"
          className="mt-6 inline-flex items-center bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-gold"
        >
          Back to Products
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl">Edit Product</h1>
          <p className="mt-1 truncate text-sm text-muted-foreground">{product.name}</p>
        </div>
        <p className="font-mono text-xs text-muted-foreground">{product.sku}</p>
      </div>
      <ProductForm initial={product} />
    </div>
  )
}
