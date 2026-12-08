// Sri Vrinda shared constants

export const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Payment Pending',
  CONFIRMED: 'Order Confirmed',
  PROCESSING: 'In Process',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
}

export const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'] as const
export const PAYMENT_METHODS = { RAZORPAY: 'Razorpay (Online)', COD: 'Cash on Delivery' } as const

// Admin permission domains
export const ALL_PERMISSIONS = [
  { key: 'products', label: 'Products', desc: 'Add, edit & upload products' },
  { key: 'orders', label: 'Orders', desc: 'View & manage orders, update status' },
  { key: 'customers', label: 'Customers', desc: 'View customers & their orders' },
  { key: 'coupons', label: 'Coupons', desc: 'Create & manage discount coupons' },
  { key: 'reviews', label: 'Reviews', desc: 'Moderate product reviews' },
  { key: 'team', label: 'Team', desc: 'Manage admin team & permissions' },
  { key: 'settings', label: 'Settings', desc: 'Store settings & configuration' },
] as const
export const PERMISSION_KEYS = ALL_PERMISSIONS.map(p => p.key)
export const FULL_PERMISSION = 'full'

export const USER_ROLES = { CUSTOMER: 'CUSTOMER', ADMIN: 'ADMIN' } as const

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'Free Size'] as const

export const FREE_SHIPPING_ABOVE = 999
export const FLAT_SHIPPING = 149
