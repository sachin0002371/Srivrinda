import type { Prisma } from '@prisma/client'

// ---------- shared types (client-safe) ----------
export interface SessionUser {
  id: string
  name: string | null
  email: string
  phone: string | null
  role: 'CUSTOMER' | 'ADMIN'
  permissions: string[]
}

export interface ProductDTO {
  id: string
  name: string
  slug: string
  sku: string
  description: string
  fabric: string | null
  work: string | null
  occasion: string | null
  price: number
  mrp: number
  categoryId: string
  categoryName?: string
  categorySlug?: string
  images: string[]
  sizes: string[]
  colors: string[]
  stock: number
  isFeatured: boolean
  isNewArrival: boolean
  isActive: boolean
  rating: number
  reviewCount: number
  sold: number
  createdAt?: string
}

export interface CartItemDTO {
  id: string
  productId: string
  size: string | null
  qty: number
  product: ProductDTO
}

export interface CartSummary {
  items: CartItemDTO[]
  subtotal: number
  mrpTotal: number
  count: number
  freeShippingAbove: number
  flatShipping: number
}

export interface OrderDTO {
  id: string
  orderNumber: string
  customerName: string
  email: string
  phone: string
  status: string
  paymentStatus: string
  paymentMethod: string
  subtotal: number
  discount: number
  shippingFee: number
  total: number
  couponCode: string | null
  trackingNumber: string | null
  createdAt: string
  items?: OrderItemDTO[]
  events?: OrderEventDTO[]
  razorpayOrderId?: string | null
}

export interface OrderItemDTO {
  id: string
  name: string
  slug: string
  image: string
  size: string | null
  price: number
  qty: number
}

export interface OrderEventDTO {
  id: string
  status: string
  note: string | null
  createdAt: string
}

// ---------- serializers ----------
export function serializeProduct(p: any, category?: any): ProductDTO {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    description: p.description,
    fabric: p.fabric,
    work: p.work,
    occasion: p.occasion,
    price: p.price,
    mrp: p.mrp,
    categoryId: p.categoryId,
    categoryName: category?.name ?? p.category?.name,
    categorySlug: category?.slug ?? p.category?.slug,
    images: safeJson(p.images, []),
    sizes: safeJson(p.sizes, []),
    colors: safeJson(p.colors, []),
    stock: p.stock,
    isFeatured: p.isFeatured,
    isNewArrival: p.isNewArrival,
    isActive: p.isActive,
    rating: p.rating,
    reviewCount: p.reviewCount,
    sold: p.sold,
    createdAt: p.createdAt?.toISOString?.(),
  }
}

export function serializeOrder(o: any, withItems = true, withEvents = false): OrderDTO {
  const dto: OrderDTO = {
    id: o.id,
    orderNumber: o.orderNumber,
    customerName: o.customerName,
    email: o.email,
    phone: o.phone,
    status: o.status,
    paymentStatus: o.paymentStatus,
    paymentMethod: o.paymentMethod,
    subtotal: o.subtotal,
    discount: o.discount,
    shippingFee: o.shippingFee,
    total: o.total,
    couponCode: o.couponCode,
    trackingNumber: o.trackingNumber,
    createdAt: o.createdAt.toISOString(),
    razorpayOrderId: o.razorpayOrderId,
  }
  if (withItems && o.items) dto.items = o.items.map((i: any) => ({
    id: i.id, name: i.name, slug: i.slug, image: i.image, size: i.size, price: i.price, qty: i.qty,
  }))
  if (withEvents && o.events) dto.events = o.events
    .sort((a: any, b: any) => a.createdAt - b.createdAt)
    .map((e: any) => ({ id: e.id, status: e.status, note: e.note, createdAt: e.createdAt.toISOString() }))
  return dto
}

export function safeJson<T>(v: string | null, fallback: T): T {
  if (!v) return fallback
  try { return JSON.parse(v) } catch { return fallback }
}

// ---------- money ----------
export function formatINR(n: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
}

export function discountPercent(mrp: number, price: number): number {
  if (!mrp || mrp <= price) return 0
  return Math.round(((mrp - price) / mrp) * 100)
}

// ---------- query ----------
export type ProductQuery = {
  category?: string
  search?: string
  sort?: string
  min?: number
  max?: number
  size?: string
  page?: number
  perPage?: number
  featured?: boolean
  newArrival?: boolean
  isActive?: boolean
}

export function buildProductWhere(q: ProductQuery): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { isActive: q.isActive ?? true }
  if (q.category) where.category = { slug: q.category }
  if (q.featured) where.isFeatured = true
  if (q.newArrival) where.isNewArrival = true
  if (q.min != null || q.max != null) {
    where.price = {
      ...(q.min != null ? { gte: q.min } : {}),
      ...(q.max != null ? { lte: q.max } : {}),
    }
  }
  if (q.size) where.sizes = { contains: `"${q.size}"` }
  if (q.search) {
    const s = q.search
    where.OR = [
      { name: { contains: s } },
      { description: { contains: s } },
      { fabric: { contains: s } },
      { work: { contains: s } },
      { occasion: { contains: s } },
      { sku: { contains: s } },
    ]
  }
  return where
}

export function buildProductOrderBy(sort?: string): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case 'price-asc': return [{ price: 'asc' }]
    case 'price-desc': return [{ price: 'desc' }]
    case 'rating': return [{ rating: 'desc' }, { reviewCount: 'desc' }]
    case 'best-selling': return [{ sold: 'desc' }]
    case 'newest': return [{ createdAt: 'desc' }]
    default: return [{ createdAt: 'desc' }, { id: 'asc' }]
  }
}
