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
  variants?: ProductVariant[]
  customFields?: ProductCustomField[]
}

export type ProductVariantOption = { id: string; label: string; additionalPriceCents?: number; images?: string[] }
export type ProductVariant = { id: string; name: string; required: boolean; options: ProductVariantOption[] }
export type ProductCustomField = { id: string; label: string; type: 'text' | 'number' | 'select' | 'boolean'; required: boolean; options?: string[] }
export type ProductSelection = { variants: Record<string, string>; customFields: Record<string, string | number | boolean> }

export type StoreRecord = {
  id: string
  name: string
  slug: string
  description?: string | null
  whatsappNumber?: string | null
  city?: string | null
  stateCode?: string | null
  offersDelivery?: boolean | null
  logoPath?: string | null
  coverImagePath?: string | null
  ratingAverage?: number
  ratingCount?: number
  recommendationScore?: number
  recentPageViews?: number
  recentProductViews?: number
  recentCartAdds?: number
  recentWhatsappClicks?: number
  primaryColor?: string | null
  secondaryColor?: string | null
  businessCategory?: BusinessCategory
  storefrontTemplate?: StorefrontTemplate
  storefrontTheme?: StorefrontTheme
  storefrontFont?: StorefrontFont
  storefrontCorners?: StorefrontCorners
  status?: 'active' | 'suspended'
  plan?: string
  subscriptionStatus?: 'trialing' | 'active' | 'pending' | 'past_due' | 'cancelled' | 'expired'
  trialEndsAt?: string | null
  currentPeriodEnd?: string | null
}

export type BusinessCategory = 'fashion' | 'food' | 'beauty' | 'home' | 'jewelry' | 'general'
export type StorefrontTemplate = 'grid' | 'quick-list' | 'editorial'
export type StorefrontTheme = 'light' | 'dark'
export type StorefrontFont = 'modern' | 'elegant' | 'friendly'
export type StorefrontCorners = 'rounded' | 'straight'

export type Product = ProductRecord
export type SessionUser = { id: string; email: string; name: string }
export type CartLine = { product: Product; quantity: number; storeSlug: string; selection?: ProductSelection }

export type CreateStorePayload = Pick<StoreRecord, 'name' | 'slug' | 'whatsappNumber'> & Partial<Pick<StoreRecord, 'city' | 'stateCode' | 'offersDelivery' | 'primaryColor' | 'secondaryColor' | 'businessCategory' | 'storefrontTemplate' | 'storefrontTheme' | 'storefrontFont' | 'storefrontCorners'>> & {
  description?: string
}
export type UpdateStorePayload = Partial<Pick<StoreRecord, 'name' | 'slug' | 'description' | 'whatsappNumber' | 'city' | 'stateCode' | 'offersDelivery' | 'coverImagePath' | 'primaryColor' | 'secondaryColor' | 'businessCategory' | 'storefrontTemplate' | 'storefrontTheme' | 'storefrontFont' | 'storefrontCorners'>>
export type CreateCategoryPayload = Pick<CategoryRecord, 'name' | 'slug' | 'displayOrder'>
export type UpdateCategoryPayload = Partial<Pick<CategoryRecord, 'name' | 'slug' | 'displayOrder' | 'isActive'>>
export type CreateProductPayload = Pick<ProductRecord, 'name' | 'slug' | 'priceCents' | 'categoryId' | 'imagePath' | 'availabilityStatus' | 'isFeatured' | 'isActive' | 'displayOrder'> & {
  description?: string
  promotionalPriceCents?: number
  categoryName?: string | null
  variants?: ProductVariant[]
  customFields?: ProductCustomField[]
}
export type UpdateProductPayload = Partial<Omit<CreateProductPayload, 'promotionalPriceCents'>> & { promotionalPriceCents?: number | null }

export type MetricsRecord = {
  metricDate: string
  pageViews: number
  productViews: number
  cartAdds?: number
  whatsappClicks: number
}
export type MetricsResponse = MetricsRecord[]

export type StoreReviewRecord = { rating: number; comment: string | null; createdAt: string; updatedAt: string }
export type StoreReviewsResponse = {
  summary: { averageRating: number; reviewCount: number }
  items: StoreReviewRecord[]
  limit: number
  offset: number
}
export type DiscoveryProductRecord = {
  id: string; name: string; slug: string; description: string | null; priceCents: number
  promotionalPriceCents: number | null; imagePath: string | null; categoryName: string | null
  categorySlug: string | null; storeName: string; storeSlug: string; city: string | null; stateCode: string | null
  offersDelivery: boolean | null; ratingAverage: number; ratingCount: number
}
export type DiscoveryCategoryRecord = { id: string; name: string; slug: string; storeName: string; storeSlug: string; city: string | null; stateCode: string | null; offersDelivery: boolean | null }
export type DiscoveryResponse = { query: string | null; delivery: 'all' | 'yes' | 'no'; stores: StoreRecord[]; products: DiscoveryProductRecord[]; categories: DiscoveryCategoryRecord[] }
