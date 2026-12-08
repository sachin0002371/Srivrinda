import { db } from '@/lib/db'
import { SiteHeader } from '@/components/site/header'
import { SiteFooter } from '@/components/site/footer'
import { CartDrawer } from '@/components/site/cart-drawer'

export const dynamic = 'force-dynamic'

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  let cats: { id: string; name: string; slug: string }[] = []
  try {
    cats = await db.category.findMany({
      where: { featured: true },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, name: true, slug: true },
    })
  } catch {
    cats = []
  }
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SiteHeader categories={cats} />
      <main className="flex-1">{children}</main>
      <SiteFooter categories={cats.map(c => ({ name: c.name, slug: c.slug }))} />
      <CartDrawer />
    </div>
  )
}
