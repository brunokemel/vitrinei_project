export type CategoryRecord = {
  id: string
  name: string
  slug: string
  displayOrder: number
  isActive: boolean
}

export type ProductRecord = {
  id: string
  name: string
  slug: string
  description?: string | null
  priceCents: number
  promotionalPriceCents?: number | null
  categoryId: string | null
  category?: CategoryRecord | null
  imagePath: string | null
  availabilityStatus: string
  isFeatured: boolean
  isActive: boolean
  displayOrder: number
}

export type StoreRecord = {
  id: string
  name: string
  slug: string
  description?: string | null
  whatsappNumber: string
  primaryColor?: string | null
  secondaryColor?: string | null
  subscription?: unknown
}

export type Product = ProductRecord
export type SessionUser = { id: string; email: string; name: string }
export type CartLine = { product: Product; quantity: number; storeSlug: string }

export type CreateStorePayload = Pick<StoreRecord, 'name' | 'slug' | 'whatsappNumber'> & {
  description?: string
}
export type UpdateStorePayload = Partial<Pick<StoreRecord, 'name' | 'slug' | 'description' | 'whatsappNumber' | 'primaryColor' | 'secondaryColor'>>
export type CreateCategoryPayload = Pick<CategoryRecord, 'name' | 'slug' | 'displayOrder'>
export type UpdateCategoryPayload = Partial<Pick<CategoryRecord, 'name' | 'slug' | 'displayOrder' | 'isActive'>>
export type CreateProductPayload = Pick<ProductRecord, 'name' | 'slug' | 'priceCents' | 'categoryId' | 'imagePath' | 'availabilityStatus' | 'isFeatured' | 'isActive' | 'displayOrder'> & {
  description?: string
  promotionalPriceCents?: number
}
export type UpdateProductPayload = Partial<Omit<CreateProductPayload, 'promotionalPriceCents'>> & { promotionalPriceCents?: number | null }

// O documento descreve as métricas agregadas, mas ainda não especifica seus nomes de campo.
export type MetricsResponse = unknown
