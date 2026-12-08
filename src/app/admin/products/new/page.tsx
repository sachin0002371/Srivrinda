import { ProductForm } from '@/components/admin/product-form'

export default function AddProductPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl">Add Product</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create a new piece for the Sri Vrinda catalogue.
        </p>
      </div>
      <ProductForm />
    </div>
  )
}
